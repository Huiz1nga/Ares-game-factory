import assert from 'node:assert/strict'
import {launch,output} from './browser.mjs'
const save=await output('live')
await launch(async({js,call,invoke,version,errors,outside})=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  const frames=()=>js('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
  const doc=new URL(process.argv.includes('--recheck')?'../evidence/repeat.html':'../index.html',import.meta.url)
  await call('Page.navigate',{url:doc.href})
  for(let n=0;n<100&&!await js('!!document.querySelector("#mount canvas")');n++)await wait(55)
  const runs=[]
  for(const [width,height,mobile] of [[1320,770,false],[390,844,true],[320,710,true]]){
    await call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
    await call('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:mobile?5:1})
    async function point(q){
      const xy=await invoke(q=>{
        const el=$(q)
        el.scrollIntoView({block:'nearest'})
        const rect=el.getBoundingClientRect()
        const x=rect.left+rect.width/2,y=rect.top+rect.height/2
        if(!rect.width||!el.contains(document.elementFromPoint(x,y)))throw Error('Unreachable '+q)
        return {x,y}
      },q)
      if(mobile){
        await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...xy,id:1}]})
        await wait(45);await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,...xy,button:'left',clickCount:1})
      }
      await frames()
    }
    const key=async(action,duration)=>{
      if(mobile){
        const q='[data-key="'+action+'"]'
        if(!duration)return point(q)
        const xy=await invoke(q=>{const r=$(q).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}},q)
        await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...xy,id:1}]})
        await wait(duration)
        await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else{
        const d=action==='action'?{key:' ',code:'Space',windowsVirtualKeyCode:32}:{key:'ArrowRight',code:'ArrowRight',windowsVirtualKeyCode:39}
        await call('Input.dispatchKeyEvent',{type:'rawKeyDown',...d});await wait(duration||48)
        await call('Input.dispatchKeyEvent',{type:'keyUp',...d})
      }
      await frames()
    }
    const state=()=>invoke(()=>{
      const s=player.snapshot(),r=$('#mount canvas').getBoundingClientRect(),b=$('#other').getBoundingClientRect()
      return {mode:s.mode,phase:s.phase,selected:s.selected,x:s.x,score:s.score,did,side,
        main:r.width,comparison:b.width,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth}
    })
    for(const [engine,world,look] of [['quest','ink',''],['quest','neon',''],['story','alpine',''],['story','dusk','mono']]){
      await invoke((engine,world,look)=>{
        $('#engine').value=engine;$('#world').value=world;$('#look').value=look
        $('#engine').dispatchEvent(new Event('change'))
      },engine,world,look)
      await frames()
      const initial=await state()
      assert.ok(initial.did&&initial.mode==='ready')
      await point('[data-start]')
      await key('action')
      await wait(210)
      if(engine==='quest')await key('right',500)
      await wait(75)
      const moving=await state()
      console.log(width,engine,world,moving.mode,moving.phase,moving.x,moving.overflow)
      assert.ok(moving.mode==='playing'&&moving.did&&moving.overflow===0)
      assert.ok(engine==='quest'?moving.x>initial.x+10&&moving.phase==='run':moving.phase==='reply')
      assert.ok(Math.abs(moving.main-moving.comparison)<.05)
      await js('window.scrollTo(0,0)')
      await frames()
      const {cssContentSize:r}=await call('Page.getLayoutMetrics')
      await save([width,engine,world].join('-')+'.webp',(await call('Page.captureScreenshot',{format:'webp',quality:95,captureBeyondViewport:true,
        clip:{x:0,y:0,width:r.width,height:r.height,scale:1}})).data)
      await point('#swap')
      const switched=await state()
      assert.ok(switched.side!==moving.side&&switched.did&&switched.mode==='playing',JSON.stringify(switched))
      await point('[data-pause]')
      const frozen=await js('JSON.stringify(player.snapshot())')
      await point('#swap')
      const paused=await state()
      assert.ok(paused.mode==='paused'&&paused.side===moving.side)
      assert.equal(frozen,await js('JSON.stringify(player.snapshot())'))
      await point('[data-start]')
      await point('[data-reset]')
      const reset=await state()
      assert.equal(reset.phase,initial.phase)
      assert.equal(reset.x,initial.x)
      runs.push({width,height,mobile,engine,world,look,initial,moving,switched,paused,reset})
    }
  }
  await save('runs.json',{version,inputs:await js('inputs'),runs,errors,outside})
})
