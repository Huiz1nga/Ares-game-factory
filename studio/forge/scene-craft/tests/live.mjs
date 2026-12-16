// Public runtime drives the candidate. Feed the untouched scene the very
// same key masks and elapsed time. Its canvas is a separate visual control.
import {launch,output} from './browser.mjs'
import assert from 'node:assert/strict'
const save=await output('live')
await launch(async({invoke,call,js,version,sources,errors,outside})=>{
 const log=[]
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
 for(const mobile of [true,false]){
   const width=mobile?368:1960,height=mobile?740:800
   await call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
   await call('Emulation.setTouchEmulationEnabled',{enabled:mobile})
   for(const [engine,world,look,pattern] of [
    ['story','ink','paper','sweep'],['quest','neon','deep','sweep'],
    ['collect','dusk','clean','sweep'],['expedition','alpine','noir','pulse']]){
    const c={engine,world,pattern,look,seed:703,difficulty:'normal',target:5,feel:'flow'}
    await invoke((c,mobile)=>{
      document.body.style='background:#132234;color:#ebf7f4;margin:8px;font:14px/1.8 system-ui;display:grid;gap:12px;grid-template-columns:'+
        (mobile?'352px':'960px 960px')
      document.body.innerHTML='<section>候选 · 操作区<main></main></section><section>原画 · 同步输入<canvas width="960" height="540" style="display:block;width:100%"></canvas></section>'
      const base=document.querySelector('canvas').getContext('2d')
      window.bad=0;window.draws=0
      window.player=runtime.mountPlayer(document.querySelector('main'),cfg=>{
        const a=standard(games[cfg.engine])(cfg),b=variant(games[cfg.engine])(cfg)
        return {...b,step(dt,input){a.step(dt,input);b.step(dt,input)},
          draw(ctx){a.draw(base);b.draw(ctx);draws++
            if(JSON.stringify(a.snapshot())!==JSON.stringify(b.snapshot()))bad++
          },reset(){a.reset();b.reset()}}
      },c)
      window.record=()=>{
        const {mode,score,phase,x,y,selected,hint,tick,atCamp,event}=player.snapshot()
        const sc=document.querySelector('main canvas').getBoundingClientRect()
        return {mode,score,phase,x,y,selected,hint,tick,atCamp,event,width:sc.width,height:sc.height,
          overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,bad,draws}
      }
    },c,mobile)
    const press=async(key,ms=80)=>{
      if(!mobile&&key!=='start'&&key!=='pause'){
        const k=key==='action'?[' ','Space',32]:key==='right'?['ArrowRight','ArrowRight',39]:['ArrowDown','ArrowDown',40]
        const params={key:k[0],code:k[1],windowsVirtualKeyCode:k[2]}
        await call('Input.dispatchKeyEvent',{type:'keyDown',...params});await wait(ms)
        await call('Input.dispatchKeyEvent',{type:'keyUp',...params})
        return
      }
      const pt=await invoke(key=>{
        const b=document.querySelector(['start','pause'].includes(key)?'[data-'+key+']':'[data-key='+key+']')
        const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
        if(document.elementFromPoint(x,y)!==b)throw Error('covered button '+key)
        return {x,y}
      },key)
      if(mobile){
        await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});await wait(ms)
        await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        await call('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...pt})
        await call('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...pt})
      }
    }
    await press('start');await wait(280)
    const before=await js('record()')
    assert.equal(before.mode,'playing')
    if(engine==='story')await press('right')
    if(engine==='expedition')await press('down',380)
    else await press('action')
    if(engine==='quest'){await wait(250);await press('right',550)}
    await wait(275)
    const after=await js('record()')
    const name=(mobile?'touch-':'keys-')+engine+'.webp'
    const {data}=await call('Page.captureScreenshot',{format:'webp',quality:97,fromSurface:true})
    log.push({name,c,mobile,before,after,hash:await save(name,data)})
    console.log(name,after)
    assert.equal(after.width,mobile?352:960)
    assert.equal(after.bad,0);assert.equal(after.mode,'playing');assert.equal(after.overflow,0)
    if(engine==='story')assert.equal(after.phase,'reply')
    if(engine==='quest'){assert.equal(after.phase,'run');assert.ok(after.x>before.x)}
    if(engine==='collect')assert.equal(after.score,1)
    if(engine==='expedition'){assert.ok(after.y>before.y);assert.equal(after.atCamp,false)}
    await press('pause');await wait(75)
    assert.equal(await js('record().mode'),'paused')
    await js('player.destroy();null')
   }
 }
 await save('records.json',{version,log,sources,errors,outside})
},true)
