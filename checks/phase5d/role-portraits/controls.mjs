// Real, public player and CSS. The standalone host supplies a viewport only.
// Compare fixed visuals separately in audit.mjs. Here the clock runs normally.
import {launch,output} from './lab.mjs'
import {rows,modes} from './spec.mjs'
import assert from 'node:assert/strict'
const save=await output('controls-'+Date.now())
function prepare(){
  const view=document.createElement('meta')
  view.name='viewport';view.content='width=device-width,initial-scale=1'
  document.head.append(view)
  document.body.style='margin:0;background:#10191f;color:#fbf6e8'
  document.body.innerHTML='<main style="padding:12px"></main>'
}
function mount(cfg,landscape){
  window.player?.destroy()
  const host=document.querySelector('main')
  window.player=mountPlayer(host,decorate(games[cfg.engine]),cfg)
  if(landscape)host.querySelector('.zcplay').classList.add('zcmobile')
  host.querySelector('[data-start]').click()
}
function survey(){
  const game=document.querySelector('canvas').getBoundingClientRect()
  const inspect=b=>{
    const r=b.getBoundingClientRect(),c=getComputedStyle(b),x=r.x+r.width/2,y=r.y+r.height/2
    const area=Math.max(0,Math.min(game.right,r.right)-Math.max(game.x,r.x))*
      Math.max(0,Math.min(game.bottom,r.bottom)-Math.max(game.y,r.y))
    return {key:b.dataset.key||b.textContent,label:b.textContent,x,y,w:r.width,h:r.height,
      button:b.matches('[data-key]'),onScreen:r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,
      hit:b.contains(document.elementFromPoint(x,y)),fits:b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1,
      overlap:Math.round(area),color:c.color,background:c.backgroundColor}
  }
  const buttons=Array.from(document.querySelectorAll('[data-key],[data-pause],[data-reset],[data-audio],[data-full]'),inspect)
  return {status:player.snapshot().mode,buttons,canvas:[game.x,game.y,game.width,game.height],overflow:document.body.scrollWidth-innerWidth}
}
await launch(async({version,invoke,js,call,sources,errors,outside})=>{
 const records=[],shots=[]
 await invoke(prepare)
 for(const [width,height] of [[390,844],[844,390]]){
   const wide=width>height
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true})
   await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:3})
   assert.ok(await js('matchMedia("(pointer:coarse)").matches'))
   for(const cfg of rows){
     let previous
     for(const id of ['base','night']){
       await invoke(mount,{...cfg,...modes[id]},wide)
       const current=await invoke(survey)
       assert.equal(current.status,'playing')
       const same=!previous||JSON.stringify(current.buttons)===JSON.stringify(previous.buttons)
       records.push({width,height,engine:cfg.engine,id,same,...current})
       if(id==='night'&&['dispatch','deduce','deck','merge'].includes(cfg.engine)){
         const file=cfg.engine+'-'+width+'.png'
         shots.push({file,sha256:await save(file,(await call('Page.captureScreenshot',{format:'png'})).data)})
         const coord=current.buttons.find(b=>b.key==='right')
         if(coord?.hit){
           const {x,y}=coord
           await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
           records.at(-1).held=await js('document.querySelector("[data-key=right]").hasAttribute("data-held")')
           await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
         }
       }
       previous=current
     }
   }
 }
 await js('player.destroy()')
 await save('controls.json',{version,sources,records,shots,errors,outside})
 console.log('paired frames',records.length/2,'changed',records.filter(r=>!r.same).map(r=>r.engine))
 for(const name of ['hit','onScreen','fits','overlap'])console.log(name,records.flatMap(r=>r.buttons.filter(b=>name==='overlap'?b.overlap:!b[name]).map(b=>[r.engine,r.width,b.key])).slice(0,10))
 console.log('touch',records.filter(r=>r.held===true).length)
})
