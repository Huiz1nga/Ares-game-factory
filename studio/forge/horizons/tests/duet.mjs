// One keyboard or touch input stream, two live scene instances in one player.
// The left (mobile: upper) canvas is the unmodified production decorator.
import assert from 'node:assert/strict'
import {launch,output} from './browser.mjs'
const save=await output('live')
const records=[]
await launch(async({version,invoke,js,call,sources,errors,outside})=>{
  const pad=(key,pressed)=>call('Input.dispatchKeyEvent',{type:pressed?'keyDown':'keyUp',code:key})
  const tap=async (selector,pressed)=>{
    const {x,y}=await invoke(q=>{
      const b=document.querySelector(q).getBoundingClientRect()
      return {x:b.x+b.width/2,y:b.y+b.height/2}
    },selector)
    await call('Input.dispatchTouchEvent',{type:pressed?'touchStart':'touchEnd',touchPoints:pressed?[{x,y}]:[]})
  }
  async function until(test){
    const end=Date.now()+4200
    while(Date.now()<end){
      const s=await js('player.snapshot()')
      if(test(s))return
      await new Promise(r=>setTimeout(r,28))
    }
    throw Error(test.toString()+' timeout '+await js('JSON.stringify(player.snapshot()).slice(0,300)'))
  }
  for(const mobile of [true,false]){
    const width=mobile?368:1952,height=mobile?754:710
    await call('Emulation.setDeviceMetricsOverride',{mobile,width,height,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:mobile})
    const key=(name,on)=>mobile?tap('[data-key='+name+']',on):pad(({action:'Space',up:'ArrowUp',right:'ArrowRight'})[name],on)
    for(const engine of ['story','quest','traverse'])for(const world of ['ink','alpine','dusk','neon']){
      const c={engine,world,feel:'flow',seed:3491,difficulty:'normal',target:5,pattern:'sweep',
        look:mobile?'deep':'spectrum',grade:['#142d4b','#895d7b','#ffcf9e',41,31,38,5]}
      const size=await invoke((c,mobile)=>{
        window.player?.destroy()
        window.vary=(config,l)=>l===true?alt(config)||places(config,l):places(config,l)
        document.body.style.cssText='margin:0;padding:0 8px;color:#f5f4fa;background:#102034;display:grid;font:600 15px/36px "Microsoft YaHei UI",sans-serif;grid-template-columns:'+(mobile?'352px':'960px 960px')+';gap:'+(mobile?'6px':'16px')
        const title=places(c)?'原场景 · 地标已开启':'原场景 · 引擎原画'
        document.body.innerHTML='<section>'+title+'<canvas id="old" width="960" height="540" style="display:block;width:100%;border-radius:17px"></canvas></section><section style="color:#9ceecb">候选 · '+alt(c).summary+'<main style="color:white"></main></section>'
        const other=document.querySelector('#old').getContext('2d',{alpha:false})
        const a=standard(games[c.engine])(c),b=preview(games[c.engine])(c)
        window.evidence={ticks:0,mismatch:0,actions:0,frames:0}
        window.player=runtime.mountPlayer(document.querySelector('main'),()=>({
          step(dt,k){
            a.step(dt,k);b.step(dt,k)
            evidence.ticks++
            if(k.action)evidence.actions++
          },
          draw(ctx){
            a.draw(other);b.draw(ctx);evidence.frames++
            if(JSON.stringify(a.snapshot())!==JSON.stringify(b.snapshot()))evidence.mismatch++
          },
          snapshot:()=>b.snapshot(),reset(){a.reset();b.reset()}
        }),c)
        const all=Array.from(document.querySelectorAll('canvas'),v=>[v.offsetWidth,v.offsetHeight])
        return {all,coarse:matchMedia('(pointer:coarse)').matches,overflow:document.documentElement.scrollWidth-innerWidth}
      },c,mobile)
      assert.equal(size.coarse,mobile)
      assert.ok(size.overflow<=0)
      assert.deepEqual(size.all,mobile?[[352,198],[352,198]]:[[960,540],[960,540]])
      if(mobile){await tap('[data-start]',true);await tap('[data-start]',false)}
      else await js('document.querySelector("[data-start]").click()')
      await until(s=>s.mode==='playing')
      if(engine==='story'){
        await key('right',true);await key('right',false)
        await until(s=>s.selected===1&&s.time>.25)
        await key('action',true);await key('action',false)
        await until(s=>s.time>.85)
      }else if(engine==='quest'){
        await key('action',true);await key('action',false)
        await until(s=>s.phase==='run')
        await key('right',true)
        await until(s=>s.phaseTick>=30)
      }else{
        await key('up',true)
        await until(s=>s.travel>2.1)
      }
      const name=(mobile?'mobile':'desktop')+'-'+engine+'-'+world+'.webp'
      // Both views update within the same paint callback.
      const {data}=await call('Page.captureScreenshot',{format:'webp',quality:91,fromSurface:true})
      const s=await js('player.snapshot()'),e=await js('window.evidence')
      if(engine!=='story')await key(engine==='quest'?'right':'up',false)
      assert.equal(e.mismatch,0)
      assert.ok(engine==='traverse'?s.travel>2:engine==='quest'?s.x>0&&e.actions:s.selected===1&&e.actions)
      const sha=await save(name,data)
      records.push({name,sha,config:c,size,observation:e,travel:s.travel,x:s.x,selected:s.selected,phase:s.phase,mode:s.mode})
      console.log(name,e.ticks)
      await js('window.player.destroy()')
    }
  }
  await save('results.json',{version,records,errors,outside,sources})
},true)
