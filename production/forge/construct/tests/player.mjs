// Live Chromium keyboard, pad and direct taps in an isolated host.
// Inline integration in tests/browser.mjs only connects the control label.
import {launch,output} from './browser.mjs'
import {plan,toward} from './replay.mjs'
import assert from 'node:assert/strict'
const save=await output('live-'+Date.now())
function start(){
  const m=document.createElement('meta')
  m.name='viewport';m.content='width=device-width,initial-scale=1';document.head.append(m)
  document.body.style='margin:0;color:white;background:#101920'
  document.body.innerHTML='<main style="max-width:828px;padding:12px;margin:auto;box-sizing:border-box"></main>'
}
function mount(cfg,wide){
  window.player?.destroy()
  const host=document.querySelector('main')
  window.player=mountPlayer(host,createScene,cfg,features.createGestures)
  if(wide)host.querySelector('.zcplay').classList.add('zcmobile')
  host.querySelector('[data-start]').click()
}
function geometry(){
  const rect=document.querySelector('canvas').getBoundingClientRect(),b=document.querySelector('[data-key=action]')
  const a=b.getBoundingClientRect()
  const pad=[...document.querySelectorAll('[data-key]')].flatMap(el=>{
    const r=el.getBoundingClientRect()
    if(!r.height)return []
    const x=r.x+r.width/2,y=r.y+r.height/2
    return [{key:el.dataset.key,inside:r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth,
      hit:el.contains(document.elementFromPoint(x,y)),clear:r.bottom<=rect.top||r.top>=rect.bottom||r.right<=rect.left||r.left>=rect.right}]
  })
  return {x:rect.x,y:rect.y,w:rect.width,h:rect.height,btn:[a.x+a.width/2,a.y+a.height/2],pad,
    label:b.textContent,overflow:document.body.scrollWidth-innerWidth}
}
async function waitFor(what,old){
  const begin=performance.now()
  while(performance.now()-begin<3400){
    const s=player.snapshot()
    if(s[what]!==old&&!s.held)return s
    await new Promise(r=>setTimeout(r,14))
  }
  throw Error('input did not reach '+what+': '+JSON.stringify([old,player.snapshot().selected,player.snapshot().serial]))
}
await launch(async({version,sources,js,call,invoke,errors,outside})=>{
  const photos=[],checks=[]
  await invoke(start)
  const frames=()=>js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
  const photo=async name=>photos.push({name,sha256:await save(name,(await call('Page.captureScreenshot',{format:'png'})).data)})
  const read=()=>js('player.snapshot()')
  async function tap(x,y){
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  async function key(name){
    const code=name==='action'?'Space':'Arrow'+name[0].toUpperCase()+name.slice(1)
    const value={code,key:name==='action'?' ':code,windowsVirtualKeyCode:{action:32,left:37,up:38,right:39,down:40}[name]}
    await call('Input.dispatchKeyEvent',{type:'keyDown',...value})
    await call('Input.dispatchKeyEvent',{type:'keyUp',...value})
  }
  for(const [width,height] of [[320,640],[390,844],[844,390],[1024,600]]){
    const phone=width<1000
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile:phone,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:phone,maxTouchPoints:1})
    for(const [i,pattern] of ['sweep','switch','pulse'].entries()){
      const cfg={engine:'construct',target:3,pattern,world:['ink','neon','alpine','dusk'][(width+i)%4],
        seed:2375+i*238,difficulty:'normal',feel:['snap','weight','flow'][i]}
      await invoke(mount,cfg,width===844)
      await frames()
      const geo=await invoke(geometry)
      const tapCell=id=>tap(geo.x+geo.w*(76+id%7*100)/960,geo.y+geo.h*(88+Math.floor(id/7)*81)/540)
      assert.ok(!geo.overflow&&geo.label==='搭拆'&&geo.pad.every(b=>b.hit&&b.inside&&b.clear))
      const initial=await read()
      if(phone)await tap(...geo.btn);else await key('action')
      const placed=await invoke(waitFor,'serial',initial.serial)
      assert.equal(placed.stock,initial.stock-1)
      if(phone)await tapCell(placed.selected);else await key('action')
      const undo=await invoke(waitFor,'serial',placed.serial)
      assert.equal(undo.stock,initial.stock)
      const actions=[]
      let s=undo
      for(let count=0;count<4&&s.score===0;count++){
        for(const id of plan(s)){
          if(!phone)while(s.selected!==id){
            await key(toward(s.selected,id))
            s=await invoke(waitFor,'selected',s.selected)
          }
          if(phone)await tapCell(id);else await key('action')
          actions.push(id)
          s=await invoke(waitFor,'serial',s.serial)
          assert.equal(s.selected,id)
          if(s.ready.length&&s.pickup===-1&&!s.remaining&&!photos.some(f=>f.name===pattern+'-'+width+'.png'))await photo(pattern+'-'+width+'.png')
          if(s.remaining)s=await invoke(waitFor,'score',0)
        }
      }
      assert.equal(s.score,1);assert.equal(s.lives,s.maxLives)
      console.log(width,pattern,'sent via',actions.join(' '),s.score,s.lives)
      checks.push({width,height,cfg,geo,actions,initial:initial.stock,placed:placed.stock,reclaimed:undo.stock,
        score:s.score,lives:s.lives,route:s.last.route})
    }
  }
  await js('player.destroy()')
  await save('player.json',{version,sources,checks,errors,outside,photos})
})
