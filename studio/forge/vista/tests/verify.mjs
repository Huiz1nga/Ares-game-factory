// Additional live effects, scaling and CPU costs. Uses only public snapshots and key presses.
import {launch,worlds,output} from './lab.mjs'
import assert from 'node:assert/strict'
const save=await output('verify',!process.argv.includes('--final'))
function controls(){
  window.create=(engine,world,extra={})=>({engine,world,feel:'flow',pattern:'pulse',seed:127,target:5,difficulty:'easy',...extra})
  window.read=g=>new Uint32Array(g.getImageData(0,0,960,540).data.buffer)
  window.compare=(scene,view,filter)=>{
    const a=make(960,540,true),b=make(960,540,true),s=scene.snapshot()
    scene.draw(a);b.drawImage(a.canvas,0,0)
    view.draw(b,s)
    const p=read(a),q=read(b)
    let diff=0
    for(let j=0;j<p.length;j++){
      if(p[j]===q[j])continue
      const x=j%960,y=Math.floor(j/960)
      if(!filter(x,y))throw Error('protected effect '+[s.tick,x,y])
      diff++
    }
    return diff
  }
}
function effects(){
  // Light a tile in the first row. Check actual star footprints on all their high frames.
  const c=create('logic','ink',{seed:7,target:3}),logic=games.logic(c),view=vistaFor(c)
  const first=logic.snapshot().previews.find(p=>p.activate!=null&&p.activate<9)
  logic.step(1/60,{[first.key]:true})
  const starFrames=[]
  for(let t=0;t<=42;t++){
    const s=logic.snapshot(),a=(s.tick-s.last.tick)/42
    const stars=[]
    for(let j=0;j<12;j++){
      const angle=j*Math.PI/6+a,r=24+a*(36+j%3*12)
      const x=152+s.last.activated*82+Math.cos(angle)*r,y=140+Math.sin(angle)*r-a*28
      if(y<89&&t<42)stars.push([x,y])
    }
    if(stars.length){
      const diff=compare(logic,view,(x,y)=>y<78&&stars.every(([u,v])=>Math.hypot(x+.5-u,y+.5-v)>10.5))
      starFrames.push({tick:s.tick,stars:stars.length,diff})
    }
    logic.step(1/60,{})
  }
  if(!starFrames.some(f=>f.stars>=2))throw Error('No upper effects')
  // Roll a putt into the cup. Compare the entire success frame, including the confetti.
  const g=create('sport','neon'),sport=games.sport(g),golf=vistaFor(g)
  const putt=[]
  for(let i=0;i<300;i++){
    const s=sport.snapshot()
    if(i%8===0||s.phase==='result'){
      const stop=s.phase==='result'
      const diff=compare(sport,golf,(_,y)=>!stop&&y<94)
      if(stop&&!s.last?.ok)throw Error('Cup not reached')
      putt.push({tick:s.tick,phase:s.phase,score:s.score,diff})
      if(i>190&&s.phase==='aim')break
    }
    const d=s.aimTarget-s.aim-s.velocity*(1/s.brake-1/120)
    sport.step(1/60,{left:d<-.04,right:d>.04,action:s.power<(s.green[0]+s.green[1])/2})
  }
  if(!putt.some(s=>s.phase==='result'&&s.score===1))throw Error('No cup effect')
  return {first,starFrames,putt}
}
function checks(engine,worlds){
  const cases=[]
  for(const world of worlds)for(const [target,feel,difficulty,look] of [[3,'snap','easy','paper'],[5,'flow','normal','pixel'],[7,'weight','hard','tech']]){
    const c=create(engine,world,{feel,difficulty,target,seed:target*853})
    const view=vistaFor(c),game=games[engine](c)
    if(engine==='collect'){
      game.step(1/60,{action:true})
      for(let i=0;i<20;i++)game.step(1/60,{})
      const limit=game.snapshot().rows===2?68:54
      const diff=compare(game,view,(_,y)=>y<limit)
      if(!diff)throw Error('Missing window')
    }
    // Paint with a warm cache after a reset and compare against a fresh instance.
    const wrapped=decorate(core=>{
      const source=games[engine](core),v=vistaFor(core)
      return {...source,draw(g){source.draw(g);v.draw(g,source.snapshot())}}
    })
    const a=wrapped({...c,look}),b=decorate(games[engine])({...c,look})
    const before=make(960,540,true),after=make(960,540,true)
    a.draw(after);b.draw(before)
    const p=read(before),q=read(after)
    if(!p.some((v,i)=>v!==q[i]))throw Error('Invisible after finish')
    for(let i=0;i<85;i++){
      const input={action:i===7,right:i%15===0,up:i>37&&i<51}
      a.step(1/60,input);b.step(1/60,input)
      if(i===19||i===76){a.draw(after);b.draw(before)}
    }
    if(JSON.stringify(a.snapshot())!==JSON.stringify(b.snapshot()))throw Error('Game changed')
    a.reset();b.reset();a.draw(after);b.draw(before)
    if(JSON.stringify(a.snapshot())!==JSON.stringify(b.snapshot()))throw Error('Reset changed')
    const reset=read(after)
    const raw=read(before)
    let driftBase=0,driftDecorated=0
    for(let i=0;i<raw.length;i++){
      if(raw[i]!==p[i])driftBase++
      if(reset[i]!==q[i])driftDecorated++
    }
    // Compare a warm adapter against a fresh one over identical input pixels.
    view.draw(before,game.snapshot())
    game.reset()
    const one=make(960,540,true),two=make(960,540,true)
    game.draw(before)
    const frozen=before.getImageData(0,0,960,540)
    one.putImageData(frozen,0,0);two.putImageData(frozen,0,0)
    view.draw(one,game.snapshot());vistaFor(c).draw(two,game.snapshot())
    const left=read(one),right=read(two)
    let affected=0,maxDelta=0
    for(let i=0;i<left.length;i++)if(left[i]!==right[i]){
      affected++
      for(const shift of [0,8,16,24])maxDelta=Math.max(maxDelta,Math.abs(((left[i]>>>shift)&255)-((right[i]>>>shift)&255)))
    }
    // Exact when repeating the cached draw. For two independently rasterized
    // offscreen layers, log every discrepancy including 1/255 rounding.
    two.putImageData(frozen,0,0)
    view.draw(two,game.snapshot())
    const repeated=read(two)
    if(!left.every((p,i)=>p===repeated[i]))throw Error('Same layer unstable')
    if(maxDelta>2)throw Error('Cold vs warm layer mismatch '+maxDelta)
    cases.push({engine,world,difficulty,target,feel,look,driftBase,driftDecorated,affected,maxDelta})
  }
  return cases
}
function costs(engine,worlds){
  // Synchronous software-raster context. Time draw+public snapshot, not compositor or display.
  const rows=[]
  const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)]
  for(const world of worlds){
    const c=create(engine,world)
    const game=games[engine](c),g=make(960,540,true)
    game.draw(g)
    const warm=vistaFor(c)
    const batch=(n,fn)=>{
      const start=performance.now()
      for(let i=0;i<n;i++)fn()
      g.getImageData(0,0,1,1)
      return (performance.now()-start)/n
    }
    const cold=[],hot=[],base=[]
    warm.draw(g,game.snapshot())
    const stamp=()=>warm.draw(g,game.snapshot())
    batch(24,stamp)
    for(let r=0;r<7;r++){
      cold.push(batch(3,()=>vistaFor(c).draw(g,game.snapshot())))
      hot.push(batch(110,stamp))
      base.push(batch(5,()=>game.draw(g)))
    }
    rows.push({engine,world,msFirst:median(cold),msWarm:median(hot),msBase:median(base),cold,hot,base})
  }
  return rows
}
function phone(){
  document.head.innerHTML='<meta name="viewport" content="width=device-width,initial-scale=1">'
  Object.assign(document.body.style,{margin:'0',display:'grid',justifyContent:'center',gap:'10px',paddingTop:'10px',background:'#171926'})
  for(const [e,w] of [['logic','ink'],['tactics','alpine'],['sport','dusk'],['collect','neon']]){
    const c=create(e,w),scene=games[e](c),ctx=make()
    scene.draw(ctx);vistaFor(c).draw(ctx,scene.snapshot())
    Object.assign(ctx.canvas.style,{width:'352px',height:'198px',display:'block',touchAction:'none'})
    document.body.append(ctx.canvas)
  }
  window.taps=0
  document.addEventListener('pointerdown',e=>{if(e.target.tagName==='CANVAS'&&e.pointerType==='touch')taps++})
  return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,canvasWidth:document.querySelector('canvas').getBoundingClientRect().width}
}
await launch(async({version,sources,invoke,call,js,errors,outside})=>{
  await invoke(controls)
  const report={version,sources,errors,outside,effects:await invoke(effects),checks:[],costs:[]}
  for(const e of ['tactics','logic','collect','sport']){
    report.checks.push(...await invoke(checks,e,worlds))
    report.costs.push(...await invoke(costs,e,worlds))
  }
  await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
  await call('Emulation.setTouchEmulationEnabled',{enabled:true})
  report.mobile=await invoke(phone)
  for(const y of [103,316,527,721]){
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:194,y}]})
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  report.mobile.taps=await js('window.taps')
  assert.equal(report.mobile.taps,4)
  assert.equal(report.mobile.canvasWidth,352)
  report.mobile.image=await save('mobile.png',(await call('Page.captureScreenshot',{format:'png'})).data)
  await save('verify.json',report)
  console.log(version,report.checks.length,'decorated pairs',report.effects.starFrames.length,'star frames',report.mobile)
  console.table(report.costs.map(({engine,world,msFirst,msWarm,msBase})=>({engine,world,msFirst,msWarm,msBase})))
})
