// Render with identical public input to real canvases. This script alone reads output pixels.
import {launch,worlds,patterns,output} from './lab.mjs'
import assert from 'node:assert/strict'
const save=await output('checks-'+Date.now())
const supported=['logic','collect','stealth','sport','quest','duel']
function check(engine,patterns,worlds){
  const rows=[],timings=[]
  const failures=[]
  const check=(ok,msg)=>{if(!ok)failures.push(engine+' '+msg)}
  const W=960,H=540
  function create(read=false){
    const e=document.createElement('canvas')
    e.width=W;e.height=H
    return e.getContext('2d',{willReadFrequently:read})
  }
  const a=create(),b=create(),g=create(),foregroundOnly=create(true)
  const pixels=c=>new Uint32Array(c.getImageData(0,0,W,H).data.buffer)
  const wipe=c=>c.clearRect(0,0,W,H)
  function compare(c,d){
    const A=pixels(c),B=pixels(d)
    let different=0,visible=0
    for(let i=0;i<A.length;i++){
      if(A[i]!==B[i])different++
      if(A[i]!==0)visible++
    }
    return {different,visible}
  }
  // Suppress only the leading background blits. Everything that follows,
  // including antialiased text, weather, particles and animated pieces, must
  // be byte identical when rendered over transparency through both paths.
  function foreground(ctx,render,n){
    const log=[]
    wipe(ctx)
    const view=new Proxy(ctx,{
      get(obj,k){
        if(k==='drawImage')return (source,...p)=>log.push([source.width,source.height,...p])
        const v=obj[k]
        if(typeof v!=='function')return v
        if(['fillText','strokeText','fill','stroke','fillRect'].includes(k))
          return (...p)=>{
            // The quest scene clears the entire frame; duel clears its status
            // strip. Suppress only these two known initial fills in the alpha test.
            if(!log.length&&k==='fillRect'&&p.join(',')===(engine==='quest'?'0,0,960,540':
              engine==='duel'?'0,461,960,79':'-'))return
            if(log.length!==n)throw Error('late paint '+k+JSON.stringify(log))
            return v.apply(obj,p)
          }
        return v.bind(obj)
      },
      set(obj,k,v){obj[k]=v;return true}
    })
    render(view)
    const scroll=engine==='quest'
    check(log.length===n,'blits '+JSON.stringify(log))
    for(const [i,[w,h,x,y]] of log.entries())check(w===(scroll?1540:W)&&
      (i===0?h===(scroll?415:engine==='duel'?472:H):h>0&&h<log[0][1]&&x===log[0][2])&&
      (scroll?x<=0&&x>=-580:x===0)&&y===0,'unexpected cache')
  }
  // Independently describe the occupied surfaces in the original bitmap.
  function protectedPixels(mask,pattern,world){
    const A=pixels(a),B=pixels(b)
    let sampled=0,changed=0,overdraw=0,maxChannel=0
    for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
      let keep=false
      const u=Math.min(x,959-x)
      if(engine==='logic'){
        keep=y>=89&&y<480&&u>=94&&(u>=116||y>=111&&y<458||(u-116)**2+(y<250?111-y:y-458)**2<=22**2)
        if(u>=80&&u<94)for(let j=0;j<5;j++)keep||=y>=111+j*73&&y<156+j*73
      }
      if(engine==='collect'){
        keep=y>=109&&y<503&&u>=Math.max(41,97-(y-109)*.168)
        if(y<122)keep=y>=109&&u>=111-Math.sqrt((y-109)*20)
        if(y>=431)keep=true
        if(y>=332&&y<348&&u<60||y>=348&&y<394&&u<49)keep=true
        if(y>=225&&y<333&&u<108){
          for(let j=0;j<12;j++){
            const a=.7+.16*j,p=Math.cos(a),q=Math.sin(a)
            const l=u-30-54*p,v=y-346+81*q
            if(((l*p-v*q)/42)**2+((l*q+v*p)/8)**2<1)keep=true
          }
        }
      }
      if(engine==='stealth')keep=y>=115
      if(engine==='sport')keep=y>=(pattern==='pulse'?145:pattern==='switch'?113:131)
      if(engine==='quest')keep=y>=351
      if(engine==='duel')keep=y>=(world==='ink'?204:238)
      if(keep){
        sampled++
        if(mask[i]>>>24)overdraw++
        if(A[i]!==B[i]){
          changed++
          for(let k=0;k<32;k+=8)maxChannel=Math.max(maxChannel,Math.abs(((A[i]>>>k)&255)-((B[i]>>>k)&255)))
        }
      }
    }
    return {sampled,changed,overdraw,maxChannel}
  }
  function paintMs(fn){
    const start=performance.now()
    for(let i=0;i<6;i++)fn()
    // Include a canvas flush at each batch boundary, outside the product code.
    g.getImageData(0,0,1,1)
    return (performance.now()-start)/6
  }
  function bench(cfg){
    const scene=games[engine](cfg),layer=worldLayer(cfg,scene)
    const plain=()=>scene.draw(g),candidate=()=>layer.draw(g)
    // Charge the stock scene's own initial bitmap creation and GPU drain to
    // that scene, before timing this layer's separate first paint.
    const t0=performance.now()
    plain();g.getImageData(0,0,1,1)
    const originalCold=performance.now()-t0
    const start=performance.now()
    candidate();g.getImageData(0,0,1,1)
    const cold=performance.now()-start
    const raw=[],added=[]
    paintMs(plain);paintMs(candidate)
    for(let j=0;j<7;j++){
      if(j%2){added.push(paintMs(candidate));raw.push(paintMs(plain))}
      else{raw.push(paintMs(plain));added.push(paintMs(candidate))}
    }
    const median=t=>[...t].sort((a,b)=>a-b)[3]
    return {originalCold,cold,raw,added,medianRaw:median(raw),medianCandidate:median(added),delta:median(added)-median(raw)}
  }
  for(const [j,world] of worlds.entries())for(const [index,pattern] of patterns.entries()){
    const cfg={engine,world,pattern,seed:2804,difficulty:'normal',target:5,feel:'flow'}
    const scene=games[engine](cfg),control=games[engine](cfg),layer=worldLayer(cfg,scene)
    const demo=makeDemo(cfg)
    const old=worldLayer(cfg),mask=create()
    old.draw(mask);const overlay=pixels(mask)
    const steps=[0,32,demo.frames+7]
    const row={config:cfg,stages:[]}
    let last=0
    for(const n of steps){
      while(last<n){
        const keys=last<demo.frames?demo.keys(last):{action:last<demo.frames+4}
        scene.step(1/60,keys);control.step(1/60,keys);last++
      }
      const before=JSON.stringify(scene.snapshot())
      // Keep this one transparent surface on the CPU path even while the
      // composite buffers use accelerated offscreen images.
      foreground(foregroundOnly,v=>control.draw(v),1)
      const plain=pixels(foregroundOnly)
      foreground(foregroundOnly,v=>layer.draw(v,scene.snapshot(),n/60),2)
      const trial=pixels(foregroundOnly)
      const fg={different:0,visible:0}
      for(let i=0;i<plain.length;i++){
        if(plain[i]!==trial[i])fg.different++
        if(plain[i]!==0)fg.visible++
      }
      check(fg.different===0&&fg.visible>100,'foreground '+world+pattern+n+' '+JSON.stringify(fg))
      wipe(a);wipe(b)
      control.draw(a)
      scene.draw(b)
      const repeat=protectedPixels(overlay,pattern,world)
      wipe(b)
      check(layer.draw(b,scene.snapshot(),n/60),'missing background')
      const region=protectedPixels(overlay,pattern,world)
      // Audit the actual transparent source mask separately from the two
      // composited GPU draws. Keep every rasterization delta for review.
      check(region.overdraw===0,'cutout '+world+pattern+n+' '+JSON.stringify(region))
      check(before===JSON.stringify(scene.snapshot())&&before===JSON.stringify(control.snapshot()),'snapshot')
      const diff=compare(a,b)
      check(diff.different>0,'no art')
      const prior=pixels(a)
      old.draw(a,control.snapshot(),n/60)
      const after=pixels(a)
      let covered=0
      for(let i=0;i<prior.length;i++)if((prior[i]>>>24)===255&&prior[i]!==after[i])covered++
      check(!covered,'late use covered original '+covered)
      row.stages.push({tick:n,fg,region,repeat,result:demo.metric(scene.snapshot())})
    }
    scene.reset();control.reset()
    check(JSON.stringify(scene.snapshot())===JSON.stringify(control.snapshot()),'reset')
    // Keep non-identity transforms and the caller's compositing state intact.
    g.save();g.translate(4,7);g.scale(.5,.5)
    const previous=String(g.getTransform())
    layer.draw(g)
    check(String(g.getTransform())===previous&&g.globalCompositeOperation==='source-over','context leak')
    g.restore()
    rows.push(row)
    if(index===0)timings.push({world,...bench(cfg)})
  }
  return {rows,timings,failures}
}
await launch(async({version,invoke,errors,outside,sources})=>{
  const results={}
  for(const engine of supported){
    const data=results[engine]=await invoke(check,engine,patterns,worlds)
    assert.equal(data.rows.length,12)
    console.log(engine,data.failures.length,data.failures.slice(0,2),'extra ms',data.timings.map(t=>t.delta.toFixed(3)).join(' '))
  }
  await save('checks.json',{version,cpu:process.argv.includes('--cpu'),results,sources,errors,outside})
  assert.deepEqual(Object.values(results).flatMap(v=>v.failures),[])
})
