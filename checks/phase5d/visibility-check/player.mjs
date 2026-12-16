// Real-time inputs in an isolated host. No step replacement, private state
// access, service changes or injected scene data. Separate from frozen views.
import {launch,output} from './lab.mjs'
import {rows,selected,modes} from './spec.mjs'
import assert from 'node:assert/strict'
const save=await output('player-'+Date.now())
function prepare(){
  const view=document.createElement('meta')
  view.name='viewport';view.content='width=device-width,initial-scale=1'
  document.head.append(view)
  document.body.style='margin:0;background:#10191f;color:#fbf6e8'
  document.body.innerHTML='<main style="box-sizing:border-box;margin:auto;max-width:828px;padding:12px"></main>'
}
function openScene(cfg,wide){
  window.player?.destroy()
  const host=document.querySelector('main')
  window.player=mountPlayer(host,decorate(games[cfg.engine]),cfg)
  if(wide)host.querySelector('.zcplay').classList.add('zcmobile')
  host.querySelector('[data-start]').click()
}
function inspect(){
  const rect=q=>document.querySelector(q).getBoundingClientRect()
  const canvas=rect('canvas')
  const state=player.snapshot()
  const buttons=[...document.querySelectorAll('[data-key],[data-pause],[data-reset],[data-audio],[data-full]')].flatMap(b=>{
    const r=b.getBoundingClientRect()
    if(!r.height)return []
    const x=r.x+r.width/2,y=r.y+r.height/2
    const overlap=Math.max(0,Math.min(canvas.right,r.right)-Math.max(canvas.x,r.x))*
      Math.max(0,Math.min(canvas.bottom,r.bottom)-Math.max(canvas.y,r.y))
    return [{key:b.dataset.key||b.textContent,x,y,overlap,hit:b.contains(document.elementFromPoint(x,y)),
      fits:b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1,
      inside:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}]
  })
  return {canvas:[canvas.x,canvas.y,canvas.width,canvas.height],status:state.mode,buttons,
    selected:state.selected??state.cursor??null,overflow:document.body.scrollWidth-innerWidth,
    hint:document.querySelector('[data-hint]').textContent}
}
await launch(async({version,invoke,call,js,sources,errors,outside})=>{
 const records=[],photos=[]
 const pause=n=>new Promise(r=>setTimeout(r,n))
 await invoke(prepare)
 for(const [width,height] of [[390,844],[1024,600],[320,640],[844,390]]){
   const phone=width<1000,wide=phone&&width>height
   await call('Emulation.setDeviceMetricsOverride',{width,height,mobile:phone,deviceScaleFactor:1})
   await call('Emulation.setTouchEmulationEnabled',{enabled:phone,maxTouchPoints:2})
   for(const cfg of width===320||wide?rows.slice(0,4):rows){
     const id=selected[cfg.engine]||'night'
     await invoke(openScene,{...cfg,...modes[id]},wide)
     await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
     const info=await invoke(inspect)
     assert.equal(info.status,'playing')
     const rec={width,height,cfg,id,...info}
     if(['deduce','dispatch','deck','merge'].includes(cfg.engine)){
       const pos=info.buttons.find(b=>b.key==='right')
       if(phone&&pos){
         await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pos.x,y:pos.y}]})
         rec.held=await js('document.querySelector("[data-key=right]").hasAttribute("data-held")')
         await pause(55)
         await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
       }else if(!phone){
         const key={key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39}
         await call('Input.dispatchKeyEvent',{type:'keyDown',...key})
         await pause(55);await call('Input.dispatchKeyEvent',{type:'keyUp',...key})
       }
       await pause(135)
       rec.after=(await invoke(inspect)).selected
       const name=cfg.engine+'-'+width+'.png'
       photos.push({name,sha256:await save(name,(await call('Page.captureScreenshot',{format:'png'})).data)})
     }
     records.push(rec)
   }
 }
 await js('player.destroy()')
 await save('screens.json',{version,sources,errors,outside,photos,records})
 const issues=records.filter(r=>r.overflow>0||r.buttons.some(b=>!b.hit||b.overlap||!b.inside||!b.fits))
 console.log('views',records.length,'issues',issues.map(v=>[v.width,v.cfg.engine,v.buttons.filter(b=>!b.hit||b.overlap||!b.inside||!b.fits).map(b=>b.key)]))
 console.log('inputs',records.filter(r=>'after'in r).map(r=>[r.width,r.cfg.engine,r.selected,r.after,r.held]))
})
