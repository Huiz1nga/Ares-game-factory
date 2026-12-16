// Local preview in the unmodified player with a single optional status node.
// No edits to player styles or runtime. The host sets the portrait constraint.
import {launch,output} from './lab.mjs'
import {modes,base,patterns} from './settings.mjs'
import assert from 'node:assert/strict'
const save=await output('phone-'+Date.now())
function layout(){
  const meta=document.createElement('meta')
  meta.name='viewport';meta.content='width=device-width,initial-scale=1';document.head.append(meta)
  document.body.style='margin:0;background:#10191f;color:white'
  document.body.innerHTML='<main style="margin:auto;max-width:828px;padding:12px;box-sizing:border-box"></main>'
}
function mount(cfg,narrow){
  window.cleanup?.()
  const host=document.querySelector('main')
  const p=mountPlayer(host,trial(games[cfg.engine]),cfg)
  const hint=host.querySelector('.zchud')
  const strip=document.createElement('div')
  let frame=0,writes=0
  const tape=[]
  if(narrow){
    strip.style.cssText='font:600 14px/30px "Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;text-align:center;background:#173330;color:#bffce5;white-space:nowrap;border-radius:8px;margin-top:3px;min-height:30px;pointer-events:none'
    strip.setAttribute('aria-live','off')
    hint.after(strip)
  }
  function show(){
    const s=p.snapshot(),line=compactStatus(cfg,s)
    if(narrow&&strip.textContent!==line){
      strip.textContent=line
      tape.push({value:line,tick:s.tick??Math.round(s.time*60)})
      writes++
    }
  }
  function loop(){show();frame=requestAnimationFrame(loop)}
  host.querySelector('[data-start]').click()
  loop()
  const box=el=>el.getBoundingClientRect()
  window.inspect=()=>{
    show()
    const state=p.snapshot()
    const btn=host.querySelector('[data-key=right]'),r=box(btn)
    const pad=host.querySelector('[data-key=action]')
    return {mode:state.mode,pick:state.selected,score:state.score,ink:strip.textContent,expected:compactStatus(cfg,state),
      hint:host.querySelector('[data-hint]').textContent,overflow:strip.scrollWidth-strip.clientWidth,
      shift:document.body.scrollWidth-innerWidth,top:box(strip).top,end:box(strip).bottom,
      canvas:box(host.querySelector('canvas')).bottom,padTop:box(pad).top,padBottom:box(pad).bottom,
      writes,tape,button:[r.x+r.width/2,r.y+r.height/2]}
  }
  window.cleanup=()=>{p.destroy();cancelAnimationFrame(frame)}
}
await launch(async({call,invoke,js,version,errors,outside,sources})=>{
 const views=[],photos=[]
 const frames=()=>js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
 await invoke(layout)
 for(const [width,height] of [[320,640],[390,844],[1024,600]]){
   const narrow=width<500
   await call('Emulation.setDeviceMetricsOverride',{mobile:narrow,width,height,deviceScaleFactor:1})
   await call('Emulation.setTouchEmulationEnabled',{enabled:narrow,maxTouchPoints:1})
   for(const engine of ['dispatch','deduce','survive'])for(const pattern of patterns){
     const cfg={...base.find(c=>c.engine===engine),pattern,...modes.night}
     await invoke(mount,cfg,narrow)
     await frames()
     const first=await js('inspect()')
     if(narrow){
       const [x,y]=first.button
       await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
       if(engine==='survive'){
         await js('new Promise(r=>{const end=performance.now()+7000;function f(){if(window.inspect().score||performance.now()>=end)return r(true);setTimeout(f,40)}f()})')
       }else await new Promise(r=>setTimeout(r,65))
       await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     }
     await frames()
     const final=await js('inspect()')
     views.push({width,height,engine,pattern,first,final})
     if(narrow||pattern==='pulse'){
       const name='phone-'+width+'-'+engine+'-'+pattern+'.png'
       photos.push({name,sha256:await save(name,(await call('Page.captureScreenshot',{format:'png'})).data)})
     }
     console.log(width,engine,pattern,first.ink,'→',final.ink,'writes',final.writes,'overflow',final.overflow)
     if(narrow){
       for(const v of [first,final]){
         assert.equal(v.mode,'playing')
         assert.ok(v.ink&&v.ink===v.expected)
         assert.ok(v.overflow<=0&&v.shift<=0&&v.top>=v.canvas&&v.end<=v.padTop&&v.padBottom<=height)
       }
       assert.ok(engine==='survive'?final.score>0:final.pick!==first.pick)
     }else assert.equal(final.ink,'')
   }
 }
 await js('cleanup()')
 await save('phone.json',{version,views,photos,sources,errors,outside})
})
