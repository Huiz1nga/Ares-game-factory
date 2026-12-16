import {confirmationScenarios} from './confirmation-browser.mjs'
import {guidedScenarios} from './guided-browser.mjs'
import {deckScenarios} from './deck-browser.mjs'
import {mkdirSync} from 'node:fs'
import {scenarios} from './scenarios.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,writeFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve,dirname,basename} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {sample,adjust,INTAKE,SOURCE} from '../planner.mjs'
const deckOnly=process.argv.includes('--deck')
const guidedOnly=process.argv.includes('--guided')
const confirmationOnly=process.argv.includes('--confirmation')
const evidence=(deckOnly||guidedOnly||confirmationOnly)&&process.argv.includes('--evidence')
const shots=evidence||process.env.PLANNER_SHOTS==='1'
const directory='fusion/planner/tests/'+(evidence?'evidence/':'')
if (evidence) mkdirSync(directory,{recursive:true})
const origin='http://127.0.0.1:'+(Number(process.env.ZAOCHANG_PORT)||47361)
const url=origin+'/fusion/planner/'
const chrome=process.env.GAME_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const folder=mkdtempSync(resolve('fusion/planner/tests/profile-'))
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
    await waitFor('document.querySelector("#idea")?.disabled===false')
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
  const write=async(s,v)=>js(`${ $(s) }.value=${JSON.stringify(v)};${ $(s) }.dispatchEvent(new Event('input',{bubbles:true}))`)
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
  const action=name=>'[data-act="'+name+'"]'
  const read=key=>js('sessionStorage.getItem('+JSON.stringify(key)+')')
  const set=(key,data)=>js(`sessionStorage.setItem('${key}',${JSON.stringify(JSON.stringify(data))})`)
  const oldDraft={text:'原来的草稿',picks:[],cover:'grid',editions:[],current:0,engine:null}
  const draftKey='zaochang.studio.v1.draft'
  await screen(1400,940)
  await goto()
  await js(`localStorage.setItem('${draftKey}',${JSON.stringify(JSON.stringify(oldDraft))})`)
  assert.equal(await js('document.querySelectorAll("article").length'),0)
  if (confirmationOnly) {
    const report=[]
    for (const width of [390,1440]) {
      report.push(await confirmationScenarios({width,screen,goto,click,js,waitFor,snap,set,read,oldDraft,draftKey}))
    }
    assert.deepEqual(errors,[])
    if(evidence) writeFileSync(directory+'review07.json',JSON.stringify(report,null,2)+'\n')
  } else if (guidedOnly) {
    const report=[]
    for (const width of [1440,390]) {
      report.push(await guidedScenarios({width,screen,goto,click,js,write,waitFor,snap,set,read,oldDraft,draftKey}))
    }
    assert.deepEqual(errors,[])
    if(evidence) writeFileSync(directory+'guided.json',JSON.stringify(report,null,2)+'\n')
  } else if (deckOnly) {
    const report=[]
    for (const width of [1366,390]) {
      report.push(await deckScenarios({width,screen,goto,click,js,waitFor,snap,set,read,oldDraft,draftKey}))
    }
    assert.deepEqual(errors,[])
    if(evidence) writeFileSync(directory+'delivery.json',JSON.stringify(report,null,2)+'\n')
  } else {
  for (const width of [1366,390]) {
    await scenarios({width,screen,goto,click,js,write,waitFor,snap,set,read,oldDraft,draftKey})
  }
  await screen(1400,940)
  await snap('intro')
  await click('#intro '+action('sample'))
  await js('document.querySelector("#toast").hidden=true')
  await snap('example')
  assert.equal(await js('document.querySelectorAll("article").length'),3)
  await click('.impact[data-g="F1"]')
  assert.match(await js($('#delta')+'.textContent'),/霓虹.*暮色/)
  await snap('comparison')
  await click(action('remove'))
  assert.equal(await js('document.querySelectorAll("article").length'),2)
  assert.match(await js($('#out')+'.textContent'),/暮色/)
  await click('#undo')
  assert.equal(await js('document.querySelectorAll("article").length'),3)
  await click('.impact[data-g="F2"]')
  await click(action('remove'))
  await click('#next')
  await click('[data-act=first][data-key=grid]')
  assert.equal(await js($('#idea')+'.value'),sample().text)
  await click(action('append'))
  assert.equal(await js($('#idea')+'.value'),sample().text+'\n走方格、解谜收集')
  await click('#undo')
  await click('#undo')
  assert.equal(await js($('#idea')+'.value'),sample().text)
  assert.equal(await js('document.querySelectorAll("article").length'),3)
  await click('[data-m="F1-neon"][data-priority=must]')
  await write('#idea','必须薄荷绿')
  assert.match(await js($('#live')+'.textContent'),/有冲突/)
  await click('#next')
  assert.equal(await js($('#modal')+'.open'),false)
  await snap('conflict')
  await click('[data-act=consider][data-m="F1-neon"]')
  assert.match(await js($('#delta')+'.textContent'),/锁定.*想要/)
  assert.equal(await read(INTAKE),null)
  await click(action('apply'))
  assert.equal(await js($('[data-m="F1-neon"][data-priority=prefer]')+'.ariaPressed'),'true')
  assert.match(await js($('#live')+'.textContent'),/部分可试玩/)
  await click('#next')
  assert.equal(await js($(action('send'))+'.disabled'),true)
  await click('#accept')
  assert.equal(await js($(action('send'))+'.disabled'),false)
  await click(action('close'))
  assert.equal(await read(INTAKE),null)
  await screen(390,844)
  await set(SOURCE,{text:'有问题的设计单',picks:[{gameId:'F1',momentId:'invalid',priority:'must'}]})
  await goto()
  assert.equal(await js($('#notice')+'.hidden'),false)
  assert.equal(await js('document.querySelectorAll("article").length'),0)
  assert.equal(JSON.parse(await read(SOURCE)).picks[0].momentId,'invalid')
  await set(SOURCE,{text:'选航线，<img src=x onerror=alert(1)>',picks:[]})
  await goto()
  assert.equal(await js('document.querySelectorAll("#out img").length'),0)
  await click('#example')
  await click(action('close'))
  assert.match(await js($('#idea')+'.value'),/<img/)
  await set(SOURCE,{text:'',picks:[]})
  await goto()
  await snap('phone-intro')
  await click('#intro '+action('search'))
  await write('#query','星露谷物语')
  await click('[data-act=game][data-g=E2]')
  await snap('phone-choice')
  await click('[data-m="E2-garden"][data-priority=must]')
  assert.match(await js($('#live')+'.textContent'),/可试玩/)
  await click('[data-act=more][data-g=E2]')
  await click('[data-m="E2-unsupported"][data-priority=must]')
  assert.match(await js($('#live')+'.textContent'),/暂不能试玩/)
  await click('[data-m="E2-unsupported"][data-priority=exclude]')
  assert.match(await js($('#live')+'.textContent'),/可试玩/)
  await click('[data-act=drop][data-m="E2-unsupported"]')
  await click(action('remove'))
  assert.equal(await js('document.querySelectorAll(".entry").length'),1)
  const incoming=adjust(sample(),'SKY','SKY-unsupported','prefer')
  await set(SOURCE,incoming)
  await goto()
  await snap('phone-refs')
  assert.match(await js($('#live')+'.textContent'),/部分可试玩/)
  await screen(320,680)
  await snap('small')
  await screen(768,860)
  await snap('pad')
  assert.deepEqual(await js(`JSON.parse(localStorage.getItem('${draftKey}'))`),oldDraft)
  assert.equal(await read(INTAKE),null)
  await set(INTAKE,sample())
  await click('#next')
  await click('#accept')
  assert.equal(await js($(action('send'))+'.disabled'),true)
  await click('#replace')
  assert.deepEqual(JSON.parse(await read(INTAKE)),sample())
  await click(action('close'))
  await click('#next')
  assert.equal(await js($('#accept')+'.checked'),false)
  assert.equal(await js($('#replace')+'.checked'),false)
  assert.equal(await js($(action('send'))+'.disabled'),true)
  await click('#accept')
  await click('#replace')
  // Read only our synthetic fixtures at document creation, before Studio is
  // allowed to consume the one-shot key. No navigation or response overrides.
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.plannerFixture={
    href:location.href,source:sessionStorage.getItem('${SOURCE}'),incoming:sessionStorage.getItem('${INTAKE}'),
    old:localStorage.getItem('${draftKey}')
  }`})
  await click(action('send'))
  await waitFor('!!window.plannerFixture')
  const received=await js('window.plannerFixture')
  assert.equal(received.href,origin+'/studio/?intake=1')
  assert.deepEqual(JSON.parse(received.source),incoming)
  assert.deepEqual(JSON.parse(received.incoming),incoming)
  assert.deepEqual(JSON.parse(received.old),oldDraft)
  console.log('到达工作台入口，设计单与原稿检查通过')
  await screen(1280,900)
  await waitFor('!!document.querySelector(\'[data-do="use-incoming"]\')')
  assert.deepEqual(await js(`JSON.parse(localStorage.getItem('${draftKey}'))`),oldDraft)
  await click('[data-do="use-incoming"]')
  await waitFor('!!document.querySelector(\'.preview [data-do="play"]\')')
  assert.equal(await read(INTAKE),null)
  assert.deepEqual(await js("JSON.parse(localStorage.getItem('zaochang.studio.v1.shelf'))[0].data"),oldDraft)
  assert.deepEqual(await js(`JSON.parse(localStorage.getItem('${draftKey}')).picks`),incoming.picks)
  await click('.preview [data-do="play"]')
  await waitFor('document.querySelector("#game-state")?.textContent==="试玩中"')
  assert.ok(await js('document.querySelector("#game").childElementCount>0'))
  await click('.playing [data-do="preview"]')
  await click('.preview [data-do="planner"]')
  await waitFor('location.pathname==="/fusion/planner/" && document.querySelectorAll(".entry").length===4')
  assert.deepEqual(JSON.parse(await read(SOURCE)),incoming)
  assert.equal(await js($('#idea')+'.value'),incoming.text)
  console.log('工作台确认、保存旧稿、进入试玩、返回对照通过')
  assert.deepEqual(errors,[])
  }
  await send('Browser.close')
} finally {
  if(errors.length)console.log(errors)
  ws?.close()
  await wait(500)
  if(proc.exitCode===null)proc.kill()
  await wait(400)
  if(dirname(folder)===resolve('fusion/planner/tests')&&/^profile-[a-zA-Z0-9]+$/.test(basename(folder))){
    rmSync(folder,{recursive:true,force:true,maxRetries:5})
  }
}
