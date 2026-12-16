import {launch,output} from './browser.mjs'
import {meta,setup} from './setup.mjs'
import assert from 'node:assert/strict'
const save=await output('live')
await launch(async({version,call,invoke,js,errors,outside})=>{
  await setup(invoke)
  const frames=()=>js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
  let mobile
  async function point(q){
    const d=await invoke(q=>{
      const n=q.startsWith('!')?sel(q.slice(1)):el(q)
      const r=n.getBoundingClientRect()
      const x=r.left+r.width/2,y=r.top+r.height/2
      if(!r.width||!n.contains(n.getRootNode().elementFromPoint(x,y)))throw Error(q)
      return {x,y}
    },q)
    if(mobile){
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...d,id:1}]})
      await new Promise(r=>setTimeout(r,55))
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }else for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...d,button:'left',clickCount:1})
    await frames()
  }
  async function shot(name){
    await frames()
    await save(name+'.webp',(await call('Page.captureScreenshot',{format:'webp',quality:95})).data)
  }
  const testRows=[]
  for(const [width,height] of [[1250,730],[390,844],[320,710]]){
    mobile=width!==1250
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:mobile?5:1})
    for(const world of ['ink','neon']){
      const c={engine:'quest',world,pattern:width===320?'sweep':width===390?'switch':'pulse',
        target:width===320?3:width===390?7:5,difficulty:width===320?'normal':width===390?'hard':'easy',
        feel:width===320?'flow':width===390?'weight':'snap',seed:width*4+53,
        tempo:width===320?'relaxed':'think',...(width===390?{look:'paper',challenge:'decision'}:{})}
      const key=world==='ink'?'waterwheel':'station'
      const label=world==='ink'?'水墨':'夜城'
      const before=await invoke((c,label)=>{
        el('#name').textContent=label+' · 背景'
        window.c=Object.freeze(c)
        window.live=true
        window.results=[]
        window.count={created:0,step:0,draw:0}
        window.raw=core=>{
          count.created++
          const s=create(core)
          return {...s,step(...a){count.step++;s.step(...a)},draw(ctx){count.draw++;s.draw(ctx)}}
        }
        window.start=cfg=>ui.mountVisualChoice(el('#pick'),{config:cfg,create:raw,decorate,
          valid:()=>live,onConfirm:choice=>results.push(choice)})
        window.panel=start(c)
        if(!panel)throw Error('Missing preview')
        const m=sel('footer button').getBoundingClientRect()
        return {counts:{...count},bottom:m.bottom,width:m.width,overflow:document.documentElement.scrollWidth-innerWidth,
          pending:panel.pending,captions:Array.from(sel('.pair').querySelectorAll('b'),n=>n.textContent)}
      },c,label)
      assert.equal(before.overflow,0)
      assert.ok(before.bottom<=height)
      assert.equal(before.pending,null)
      assert.deepEqual(before.counts,{created:1,step:37,draw:2})
      await point('!.pair button:last-child')
      const preview=await js('({calls:results.length,key:panel.pending,counts:{...count}})')
      assert.equal(preview.calls,0);assert.equal(preview.key,key);assert.deepEqual(preview.counts,before.counts)
      await shot(width+'-'+world)
      await point('!footer button')
      assert.deepEqual(await js('results'),[{composition:key}])
      const test=await invoke(key=>{
        const next={...c,...results[0]}
        const picked=ui.mountVisualChoice(el('#pick'),{config:next,create,decorate,onConfirm:r=>results.push(r)})
        if(picked.pending!==key)throw Error('Not selected')
        window.panel=picked
        return next
      },key)
      assert.deepEqual(test,{...c,composition:key})
      await point('!.pair button:first-child')
      assert.equal(await js('results.length'),1)
      await point('!footer button')
      assert.deepEqual(await js('results'),[{composition:key},{composition:null}])
      const safety=await invoke(()=>{
        let p=start(c)
        p.destroy()
        p=start(c)
        live=false
        sel('footer button').click()
        const empty=el('#pick').childElementCount===0
        const none=['story','bad','quality','invalid','missing'].every(k=>{
          const config={...c,...(k==='story'?{engine:'story'}:k==='bad'?{world:'alpine'}:k==='invalid'?{seed:0}:{})}
          const bad=ui.mountVisualChoice(el('#pick'),{config,create,decorate,
            onConfirm:k==='missing'?null:r=>results.push(r),quality:k==='quality'?'off':undefined})
          return !bad&&!el('#pick').childElementCount
        })
        return {none,empty,calls:results.length}
      })
      assert.deepEqual(safety,{none:true,empty:true,calls:2})
      const playerState=await invoke(test=>{
        const s=runtime.mountPlayer(el('#game'),decorate(art.withQuestArt(create)),test,player.createGestures,null,player.openingPrompt)
        const snap=s.snapshot(),capture=()=>el('#game canvas').toDataURL('image/png')
        const image=capture();s.destroy()
        window.running=player.mountPlayer(el('#game'),decorate(serialized.withQuestArt(create)),test,player.createGestures,null,player.openingPrompt)
        return {sameFrame:capture()===image,sameState:JSON.stringify(snap)===JSON.stringify(running.snapshot()),mode:snap.mode,goal:snap.goal?.summary}
      },test)
      assert.ok(playerState.sameFrame&&playerState.sameState&&playerState.mode==='ready')
      await point('[data-start]')
      if(mobile)await point('[data-key=action]')
      else{
        const d={key:' ',code:'Space',windowsVirtualKeyCode:32}
        await call('Input.dispatchKeyEvent',{...d,type:'rawKeyDown'})
        await new Promise(r=>setTimeout(r,70))
        await call('Input.dispatchKeyEvent',{...d,type:'keyUp'})
      }
      await new Promise(r=>setTimeout(r,150))
      const phase=await js('running.snapshot().phase')
      assert.equal(phase,'run')
      await shot(width+'-'+world+'-play')
      await js('running.destroy()')
      testRows.push({width,height,config:c,before,preview,delta:{composition:key},safety,playerState,phase})
      console.log(width,world,before.bottom,phase,playerState)
    }
  }
  await save('live.json',{version,meta,errors,outside,testRows})
})
