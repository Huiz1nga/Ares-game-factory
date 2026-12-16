import {launch,output} from './browser.mjs'
import assert from 'node:assert/strict'
const save=await output('review')
const url=new URL('../index.html',import.meta.url).href
await launch(async({version,call,js,invoke})=>{
  const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  async function settle(){
    await js('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
  }
  async function viewport(width,height,mobile){
    await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
    await call('Emulation.setTouchEmulationEnabled',{enabled:mobile,maxTouchPoints:mobile?5:1})
    await settle()
  }
  await call('Page.navigate',{url})
  for(let k=0;k<80&&!await js('document.readyState==="complete" && !!document.querySelector("#mount canvas")');k++)await sleep(50)
  assert.ok(await js('typeof player!=="undefined"&&!!player'),'The preview must draw a real player')
  async function screenshot(name){
    await settle()
    const {cssContentSize:sz}=await call('Page.getLayoutMetrics')
    const {data}=await call('Page.captureScreenshot',{format:'webp',quality:91,captureBeyondViewport:true,
      clip:{x:0,y:0,width:sz.width,height:sz.height,scale:1}})
    return await save(name+'.webp',data)
  }
  const layout=()=>invoke(()=>{
    const R=selector=>document.querySelector(selector).getBoundingClientRect()
    const a=R('#mount canvas'),b=R('#other')
    const bounds=['.zccurtain','.zchud','.zcline','.zcpad','#aid','#swap'].map(R)
    const covered=bounds.some(r=>r.width>0&&r.height>0&&r.left<a.right&&r.right>a.left&&r.top<a.bottom-.5&&r.bottom>a.top+.5)
    return {width:innerWidth,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,main:[a.width,a.height],other:[b.width,b.height],
      covered,mode:player.snapshot().mode,applied,side}
  })
  const sizes=[[1320,850,false],[980,800,false],[390,844,true],[320,720,true]]
  const pages=[]
  for(const [w,h,m] of sizes){
    await viewport(w,h,m)
    const state=await layout()
    console.log(w,state)
    await screenshot('layout-'+w)
    assert.equal(state.overflow,0);assert.ok(!state.covered&&state.applied)
    assert.ok(state.main.every((n,i)=>Math.abs(n-state.other[i])<=.03))
    pages.push(state)
  }
  async function point(selector,mobile,hold=50){
    const {x,y}=await invoke(selector=>{
      const el=document.querySelector(selector)
      el.scrollIntoView({block:'nearest'})
      const r=el.getBoundingClientRect()
      const x=r.x+r.width/2,y=r.y+r.height/2
      if(r.width<1||r.height<1||!el.contains(document.elementFromPoint(x,y)))throw Error('Not hittable '+selector)
      return {x,y}
    },selector)
    if(mobile){
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]})
      await sleep(hold)
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    }else{
      for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1})
    }
    await settle()
  }
  async function key(code,ms=60){
    const d={code,key:code==='Space'?' ':code,windowsVirtualKeyCode:{Space:32,ArrowDown:40,ArrowRight:39}[code]}
    await call('Input.dispatchKeyEvent',{...d,type:'rawKeyDown'})
    await sleep(ms)
    await call('Input.dispatchKeyEvent',{...d,type:'keyUp'})
    await settle()
  }
  const brief=()=>js('(({mode,score,phase,tick,cursor,x,y})=>({mode,score,phase,tick,cursor,x,y}))(player.snapshot())')
  const runs=[]
  for(const [w,h,mobile] of [sizes[0],sizes[2],sizes[3]]){
    await viewport(w,h,mobile)
    for(const [engine,world,action] of [['expedition','alpine','down'],['collect','dusk','right'],['story','ink','action'],['quest','neon','action']]){
      await point('[data-engine="'+engine+'"]',mobile)
      await invoke(world=>{const w=document.getElementById('world');w.value=world;w.dispatchEvent(new Event('change'))},world)
      await settle()
      const initial=await brief()
      assert.equal(initial.mode,'ready')
      await point('[data-start]',mobile)
      if(mobile)await point('[data-key="'+action+'"]',true,action==='down'?340:60)
      else await key(({action:'Space',right:'ArrowRight',down:'ArrowDown'})[action],action==='down'?340:60)
      await sleep(130)
      const moved=await brief()
      console.log(w,engine,moved.mode,moved.phase??moved.cursor??moved.y)
      assert.equal(moved.mode,'playing')
      assert.ok(({expedition:moved.y>initial.y+18,collect:moved.cursor!==initial.cursor,story:moved.phase==='reply',quest:moved.phase==='run'})[engine])
      const live=await layout()
      assert.ok(!live.covered&&live.applied&&live.overflow===0)
      await point('#swap',mobile)
      const flipped=await layout()
      assert.ok(flipped.side!==live.side&&flipped.mode==='playing'&&!flipped.covered)
      await point('[data-pause]',mobile)
      const pause=await layout()
      assert.ok(pause.mode==='paused'&&!pause.covered&&pause.overflow===0)
      const held=await js('JSON.stringify(player.snapshot())')
      await point('#swap',mobile)
      assert.equal(await js('JSON.stringify(player.snapshot())'),held)
      assert.equal(await js('side'),live.side)
      await point('[data-start]',mobile)
      assert.equal((await brief()).mode,'playing')
      if(w!==320)await screenshot('live-'+w+'-'+engine)
      await point('[data-reset]',mobile)
      const reset=await brief()
      assert.equal(reset.mode,'playing')
      assert.equal(reset.phase,initial.phase);assert.equal(reset.cursor,initial.cursor);assert.equal(reset.y,initial.y)
      runs.push({w,engine,world,initial,moved,live,flipped,pause,reset})
    }
  }
  await save('summary.json',{version,pages,runs,inputs:await js('inputs')})
})
