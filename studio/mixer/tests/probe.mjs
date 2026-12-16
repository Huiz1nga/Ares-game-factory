import {games,compile} from '../../../library/database.mjs'
import {decide} from '../../../production/pipeline/decision.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,writeFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve,dirname,basename} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const shots=process.argv.includes('--evidence')
const directory='studio/mixer/tests/'
const origin='http://127.0.0.1:'+(Number(process.env.ZAOCHANG_PORT)||47361)
const url=origin+'/studio/mixer/'
const chrome=process.env.GAME_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const folder=mkdtempSync(resolve('studio/mixer/tests/profile-'))
const proc=spawn(chrome,['--headless=new','--disable-gpu','--disable-sync','--no-first-run','--no-default-browser-check',
  '--disable-extensions','--disable-background-networking','--disable-component-update','--disable-default-apps',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--remote-debugging-port=0','--user-data-dir='+folder,'about:blank'],
  {stdio:'ignore',windowsHide:true})
const errors=[]
let ws
try {
  console.log('浏览器检查 · 正式组件')
  for(let i=0;i<120&&!existsSync(folder+'/DevToolsActivePort');i++) await wait(100)
  const port=readFileSync(folder+'/DevToolsActivePort','utf8').split('\n')[0].trim()
  const [tab]=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
  ws=new WebSocket(tab.webSocketDebuggerUrl)
  await once(ws,'open')
  let id=0
  const calls=new Map()
  ws.onmessage=({data})=>{
    const m=JSON.parse(data)
    if (m.id) {
      calls.get(m.id)(m)
      calls.delete(m.id)
    }
    if (m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)
    if (m.method==='Network.requestWillBeSent'&&!m.params.request.url.startsWith(origin)&&!m.params.request.url.startsWith('data:')) errors.push(m.params.request.url)
    if (m.method==='Network.responseReceived'&&m.params.response.status>=400) errors.push(m.params.response.url)
  }
  const send=async(method,params={})=>{
    const result=await new Promise(resolve=>{
      calls.set(++id,resolve)
      ws.send(JSON.stringify({method,params,id}))
    })
    if(result.error) throw Error(JSON.stringify(result.error))
    return result.result
  }
  await send('Runtime.enable')
  await send('Network.enable')
  // Do not ask the local cover service to retrieve remote media in rehearsals.
  await send('Network.setBlockedURLs',{urls:[origin+'/covers/*.jpg']})
  const js=async expression=>{
    const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
    if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }
  let touch=false
  const screen=async(w,h)=>{
    touch=w<768
    await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<768})
    await send('Emulation.setTouchEmulationEnabled',{enabled:w<768})
    await wait(100)
  }

  await send('Page.enable')
  const waitFor=async expr=>{
    for(let i=0;i<100;i++) {
      if(await js(expr).catch(()=>false)) return
      await wait(80)
    }
    throw Error('超时 '+expr+' '+await js('document.body?.innerText'))
  }
  const goto=async()=>{
    await send('Page.navigate',{url})
    await wait(170)
    await waitFor('document.querySelector("[data-mix=accept]")?.disabled===false')
  }
  const $=s=>'document.querySelector('+JSON.stringify(s)+')'
  const click=async s=>{
    const point=await js(`(()=>{
      const b=${ $(s) }
      if(!b||b.disabled||!b.offsetWidth) return
      b.scrollIntoView({block:'center'})
      const {x,y,width,height}=b.getBoundingClientRect()
      return {x:x+width/2,y:y+height/2}
    })()`)
    assert.ok(point,'无可用按钮 '+s)
    if(touch) {
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    } else {
      await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point})
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point})
    }
    await wait(55)
  }
  const snap=async name=>{
    await wait(130)
    const size=await js('[document.documentElement.scrollWidth,document.documentElement.clientWidth,document.body.scrollHeight]')
    console.log(name,size)
    assert.equal(size[0],size[1],'水平溢出 '+name)
    if(shots){
      const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:88})
      writeFileSync(directory+name+'.jpg',Buffer.from(shot.data,'base64'))
    }
  }
  const report=[]
  const act=name=>'[data-mix="'+name+'"]'
  const press=name=>click('[data-zc-action="'+name+'"]')
  const rows=()=>js(`Array.from(document.querySelectorAll('.mx-card'),el=>({
    role:el.dataset.role,title:el.querySelector('strong').textContent,effect:el.querySelector('.mx-effect').textContent
  }))`)
  const checkFit=async()=>{
    const issues=await js(`Array.from(document.querySelectorAll('#slot,.zc-mixer,.mx-card,.mx-footer,.mx-game,.mx-body,.mx-button,.zcp-play'))
      .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth])`)
    assert.deepEqual(issues,[])
    assert.equal(await js('location.href'),url)
    assert.deepEqual(await js('[localStorage.length,sessionStorage.length]'),[0,0])
  }
  const attach=async selected=>{
    await js(`(async()=>{
      const {games}=await import('/library/database.mjs')
      const {mountMixer}=await import('/studio/mixer/index.mjs')
      window.packet=null
      window.events=[]
      window.cleanup=mountMixer(document.querySelector('#slot'),{
        games:${JSON.stringify(selected)}.map(id=>games.find(g=>g.id===id)),
        onAccept:x=>window.packet=x,
        onCancel:()=>window.packet='cancelled'
      })
    })()`)
    await wait(120)
  }
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    let seed=47023
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
    window.events=[]
    document.addEventListener('zc:state',e=>window.events.push(e.detail))
  `})
  for(const [width,height,theme,scenario] of [
    [1366,850,'night',{ids:['console-forza-horizon','steam-1139900','cod-roads-to-victory'],engine:'route',steps:['left']}],
    [390,844,'paper',{ids:['E1','B3','A2'],engine:'garden',steps:['berry','pear','ship']}],
    [320,640,'night',{ids:['A3','G3','west-cs-2'],engine:'grid',steps:['up','up']}]
  ]) {
    await screen(width,height)
    await goto()
    if(theme==='paper') await click('#theme')
    await checkFit()
    const start=await rows()
    assert.deepEqual(start.map(row=>row.role),['play','art','feel'])
    await snap(theme+'-'+width)
    await click('#theme')
    await checkFit()
    await click('#theme')
    let current=start
    for(const i of [0,1,2]) {
      await click(act('swap-'+current[i].role))
      const changed=await rows()
      assert.notEqual(changed[i].title,current[i].title)
      assert.notEqual(changed[i].effect,current[i].effect)
      for(const j of [0,1,2]) if(i!==j) assert.equal(changed[j].title,current[j].title)
      current=changed
      await checkFit()
    }
    await click(act('redraw'))
    const fresh=await rows()
    assert.ok(fresh.every((r,i)=>r.title!==current[i].title))
    await click(act('preview'))
    await waitFor('document.querySelector(".zcp-art")?.width>10')
    await checkFit()
    await click(act('back'))
    assert.deepEqual(await rows(),fresh)
    assert.equal(await js('events.at(-1).type'),'destroy')
    await click(act('accept'))
    const input=await js('JSON.parse(document.querySelector("#result").textContent)')
    assert.deepEqual(Object.keys(input),['text','picks'])
    assert.equal(input.text,'')
    assert.equal(await js('document.querySelector(".zc-mixer")'),null)
    const decision=decide(input,{games,compile})
    assert.equal(decision.status,'candidate')
    assert.deepEqual(decision.refs.map(item=>item.title),fresh.map(r=>r.title))
    await checkFit()
    await click('#open')
    await click(act('cancel'))
    assert.equal(await js('document.querySelector("#result").textContent'),'已取消')
    await click('#open')

    // A narrow caller-provided list exercises exactly one real combination.
    await attach(scenario.ids)
    assert.equal(await js('document.querySelectorAll(".mx-card button:disabled").length'),3)
    assert.equal(await js('document.querySelector("[data-mix=redraw]").disabled'),true)
    await checkFit()
    const chosen=await rows()
    await click(act('preview'))
    await waitFor('events[0]?.type==="mount" && document.querySelector(".zcp-art")?.width>10')
    assert.equal(await js('events[0].state.engine'),scenario.engine)
    await checkFit()
    await snap(scenario.engine+'-'+width)
    for(const step of scenario.steps) await press(step)
    await waitFor('events.at(-1).state.score===1')
    const state=await js('events.at(-1).state')
    await press('reset')
    assert.equal(await js('events.at(-1).state.score'),0)
    await click(act('accept'))
    assert.equal(await js('events.at(-1).type'),'destroy')
    const packet=await js('window.packet')
    assert.deepEqual(packet.picks.map(p=>p.gameId),scenario.ids)
    const production=decide(packet,{games,compile})
    assert.equal(production.status,'candidate')
    assert.deepEqual(production.config.params,state.params)
    report.push({width,height,theme,initial:start,redraw:fresh,input,preview:{chosen,packet,config:production.config,
      actions:scenario.steps,score:state.score,resetScore:0,destroyed:true}})

    // In this disposable tab, simulate a reference withdrawn after the draw.
    await attach(scenario.ids)
    await js(`(async()=>{
      const {games}=await import('/library/database.mjs')
      const selected=games.find(g=>g.id===${JSON.stringify(scenario.ids[1])}).moments
      const color=selected.find(m=>['ink','mint','neon'].includes(m.tag))
      const original=color.tag
      color.tag='unsupported'
      window.restoreTag=()=>{color.tag=original}
    })()`)
    await click(act('accept'))
    assert.equal(await js('window.packet'),null)
    assert.equal(await js('document.querySelector("[data-mix=accept]").disabled'),true)
    await js('restoreTag()')
    report.at(-1).withdrawnBlocked=true
    await attach(['F1','F1','F1'])
    assert.equal(await js('document.querySelector("[data-mix=accept]").disabled'),true)
    assert.equal(await js('document.querySelector("[data-mix=preview]").disabled'),true)
    await checkFit()
    await click(act('cancel'))
    assert.equal(await js('window.packet'),'cancelled')
    await attach(scenario.ids)
    await click(act('preview'))
    await js('cleanup();cleanup()')
    assert.equal(await js('document.querySelectorAll(".zc-mixer,.zcp-art").length'),0)
    assert.deepEqual(await js('events.map(e=>e.type)'),['mount','destroy'])
    await checkFit()
    console.log(width,scenario.engine,'单换、重抽、返回、采用、取消、得分与重置、缺项、销毁通过')
  }
  assert.deepEqual(errors,[])
  if (shots) writeFileSync(directory+'proof.json',JSON.stringify({humanEvidence:false,report,errors},null,2)+'\n')
  await send('Browser.close')
} finally {
  if(errors.length)console.log(errors)
  ws?.close()
  await wait(500)
  if(proc.exitCode===null)proc.kill()
  await wait(400)
  if(dirname(folder)===resolve('studio/mixer/tests')&&/^profile-[a-zA-Z0-9]+$/.test(basename(folder))){
    rmSync(folder,{recursive:true,force:true,maxRetries:5})
  }
}
