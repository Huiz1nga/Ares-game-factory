import assert from 'node:assert/strict'
import {launch,output} from './browser.mjs'
import {config} from './scenes.mjs'
const save=await output('live')
await launch(async({invoke,js,call,version,sources,errors,outside})=>{
 await js(`{const css=document.createElement('style');css.textContent='.zcplay:not([data-state=playing]) .signal-strip{visibility:hidden}';document.head.append(css)}`)
 const rows=[]
 const wait=ms=>new Promise(ok=>setTimeout(ok,ms))
 for(const [e,p,key,mobile,look] of [['deck','pulse','action',true,'mono'],['expedition','pulse','down',true,'deep'],
   ['traverse','sweep','up',true,'noir'],['merge','switch','action',true,'deep'],['deck','pulse','action',false,'mono']]){
  const c=config(e,p,look,'neon'),width=mobile?368:976,height=mobile?655:800
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
  await call('Emulation.setTouchEmulationEnabled',{enabled:mobile})
  await invoke(c=>{
    document.body.style='margin:8px;background:#14202c;color:#fff'
    document.body.innerHTML='<main></main>'
    const el=document.querySelector('main')
    const aid=tools.createSignalAid(c)
    const strip=document.createElement('canvas')
    strip.className='signal-strip'
    strip.width=960;strip.height=80;strip.style='display:block;width:100%;height:auto;pointer-events:none'
    const line=strip.getContext('2d')
    window.player=runtime.mountPlayer(el,cfg=>{
      const scene=standard(games[cfg.engine])(cfg)
      return {...scene,draw(ctx){
        scene.draw(ctx)
        const mode=el.querySelector('.zcplay')?.dataset.state
        const s={...scene.snapshot(),mode}
        if(aid.inline)aid.draw(ctx,s)
        else aid.drawStrip(line,s)
      }}
    },c)
    if(!aid.inline)el.querySelector('.zcscreen').after(strip)
    window.sample=()=>{
      const s=player.snapshot()
      const rect=document.querySelector('.zc-visual-surface canvas').getBoundingClientRect()
      const hud=el.querySelector('.zchud').getBoundingClientRect()
      return {mode:s.mode,plays:s.plays,selection:s.selection,x:s.x,y:s.y,z:s.z,inline:aid.inline,stripVisible:!aid.inline&&getComputedStyle(strip).visibility==='visible',
        text:aid.read(s)?.text||null,width:rect.width,height:rect.height,fieldBottom:rect.bottom,
        hudTop:hud.top,overflow:document.documentElement.scrollWidth-innerWidth}
    }
  },c)
  const click=async(selector,hold=70)=>{
    const pt=await invoke(q=>{
      const b=document.querySelector(q),r=b.getBoundingClientRect()
      const x=r.left+r.width/2,y=r.top+r.height/2
      if(document.elementFromPoint(x,y)!==b)throw Error('button covered: '+q)
      return {x,y}
    },selector)
    if(mobile){
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]})
      await wait(hold)
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }else{
      await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...pt})
      await wait(hold)
      await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...pt})
    }
  }
  await click('[data-start]');await wait(150)
  const before=await js('sample()')
  assert.equal(before.mode,'playing')
  if(mobile)await click('[data-key='+key+']',key==='action'?74:385)
  else{
    await call('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32})
    await wait(65)
    await call('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32})
  }
  await wait(490)
  const after=await js('sample()')
  assert.equal(after.mode,'playing');assert.ok(after.text)
  assert.equal(after.stripVisible,!after.inline)
  assert.equal(after.overflow,0);assert.ok(after.hudTop>=after.fieldBottom)
  assert.equal(after.width,mobile?352:960)
  if(e==='deck'){assert.equal(after.plays,1);assert.match(after.text,/锁/)}
  if(e==='traverse')assert.ok(after.z>before.z)
  if(e==='expedition')assert.ok(after.y>before.y)
  if(e==='merge')assert.equal(after.selection.length,1)
  const file=(mobile?'tap-':'key-')+e+'.webp'
  const {data}=await call('Page.captureScreenshot',{format:'webp',quality:96,fromSurface:true})
  const hash=await save(file,data)
  await click('[data-pause]');await wait(100)
  const paused=await js('sample()')
  assert.equal(paused.mode,'paused');assert.equal(paused.text,null);assert.equal(paused.stripVisible,false)
  await js('player.destroy();null')
  rows.push({file,hash,c,key,before,after,paused})
  console.log(e,mobile?'touch':'keyboard',after.text)
 }
 await save('records.json',{version,sources,rows,errors,outside})
},true)
