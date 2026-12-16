// 可选浏览器实操。只使用本机浏览器的临时空白配置和公开 zc:state 事件。
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {readFile,mkdtemp,rm,writeFile} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {compile} from '../compiler.mjs'
import {prove} from '../replay.mjs'
import {samples,brief} from '../samples.mjs'
const home=dirname(fileURLToPath(import.meta.url))
const exe=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(path=>existsSync(path))
assert.ok(exe,'此附加测试需要本机 Chromium 浏览器')
const profile=await mkdtemp(join(home,'.browser-'))
const child=spawn(exe,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking',
  '--disable-sync','--disable-component-update','--disable-default-apps','--disable-extensions','--disable-breakpad',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--remote-debugging-port=0','--user-data-dir='+profile,
  'about:blank'],{stdio:'ignore',windowsHide:true})
let socket,call
try {
  let port
  for(let i=0;i<140&&!port;i++) {
    try {port=Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}
    catch {await sleep(100)}
  }
  assert.ok(port,'浏览器启动超时')
  const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
  socket=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl)
  await once(socket,'open')
  const queue=new Map(),errors=[],requests=[]
  let id=0
  call=(method,params={})=>new Promise((ok,fail)=>{
    const n=++id
    const timeout=setTimeout(()=>fail(Error('浏览器超时 '+method)),6000)
    queue.set(n,{ok,fail,timeout})
    socket.send(JSON.stringify({id:n,method,params}))
  })
  socket.onmessage=({data})=>{
    const msg=JSON.parse(data)
    if(msg.method==='Network.requestWillBeSent')requests.push(msg.params.request.url)
    if(msg.method==='Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.text)
    const job=queue.get(msg.id)
    if(!job) return
    queue.delete(msg.id)
    clearTimeout(job.timeout)
    if(msg.error) job.fail(Error(msg.error.message))
    else job.ok(msg.result)
  }
  async function inspect(expression) {
    const r=await call('Runtime.evaluate',{expression,returnByValue:true})
    assert.ok(!r.exceptionDetails,r.exceptionDetails?.text)
    return r.result.value
  }
  async function wait(expression,ms=6500) {
    const t=Date.now()
    while(!await inspect(expression)) {
      assert.ok(Date.now()-t<ms,'等待超时 '+expression+' '+await inspect('document.body?.innerText'))
      await sleep(40)
    }
  }
  await call('Page.enable')
  await call('Runtime.enable')
  const url='http://127.0.0.1:47361/production/deck/'
  const capture=async name=>{
    if(process.argv.includes('--captures')) {
      const shot=await call('Page.captureScreenshot',{format:'png'})
      await writeFile(join(home,name+'.png'),Buffer.from(shot.data,'base64'))
    }
  }
  const size=(width,height,mobile=true)=>call('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1})
  await size(1320,884,false)
  await call('Emulation.setTouchEmulationEnabled',{enabled:true})
  await call('Page.addScriptToEvaluateOnNewDocument',{source:"window.events=0;document.addEventListener('zc:state',e=>{window.latest=e.detail.state;window.lastAction=e.detail.action;window.events++})"})
  async function tap(selector) {
    const xy=await inspect(`(()=>{
      const button=document.querySelector(${JSON.stringify(selector)})
      if(!button||button.disabled)return null
      const rect=button.getBoundingClientRect()
      if(rect.top<0||rect.bottom>innerHeight)button.scrollIntoView({block:"center",behavior:"instant"})
      const r=button.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
      return button.contains(document.elementFromPoint(x,y))?[x,y]:null
    })()`)
    assert.ok(xy,'无法点击 '+selector+' '+await inspect('document.body.innerText'))
    const [x,y]=xy
    await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
    await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await sleep(65)
  }
  async function action(a) {
    const before=await inspect('window.events')
    await tap('[data-act="'+a+'"]')
    await wait('window.events>'+before,1250)
    assert.equal(await inspect('window.lastAction'),a)
  }
  async function run(expected,result,desc) {
    assert.deepEqual(await inspect('window.latest.params'),expected)
    for(const a of result.actions) await action(a)
    const actual=await inspect('window.latest')
    for(const k of Object.keys(result.state))assert.deepEqual(actual[k],result.state[k],desc+' '+k)
    console.log(desc,actual.status,actual.reason||'',actual.score+'/'+actual.target,'金币',actual.coins,'燃料',actual.fuel)
  }
  if(process.argv.includes('--shelf')) {
    const {exerciseShelf}=await import('./shelf.mjs')
    await exerciseShelf({call,size,wait,inspect,action,tap,capture,requests,profile,url})
  } else if(process.argv.includes('--offline')) {
    const {exerciseOffline}=await import('./offline.mjs')
    await exerciseOffline({call,size,wait,inspect,action,tap,run,capture,requests})
  } else await exerciseStudio()

  async function exerciseStudio() {
  await call('Page.navigate',{url})
  await wait('window.latest?.status==="playing" && document.readyState==="complete"')
  await sleep(250)
  await capture('desktop')
  const base=compile(brief(samples[0]))
  for(const w of [320,360,390,768,820,1024]) {
    await size(w,800)
    await sleep(70)
    assert.equal(await inspect('document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll(".zd-game,.zd-hud,.zd-card,.zd-route,.zd-go,#samples button")].every(x=>x.scrollWidth<=x.clientWidth+1) '),true,'溢出 '+w)
    if(w===360)await capture('mobile')
  }
  await size(360,800)
  await action('deck')
  await action('deck')
  for(const a of ['near','card1','send','pick2','far','card1'])await action(a)
  assert.match(await inspect("document.querySelector('.zd-footer').innerText"),/2 → 11/)
  await action('send')
  assert.equal(await inspect('window.latest.ledger[1].relay'),1)
  await action('reset')
  await run(base.params,prove(base.params).win,'首版')
  await capture('won')
  await action('reset')
  assert.equal(await inspect('window.latest.round'),3)
  await run(base.params,prove(base.params).losses[0],'燃料负例')
  await inspect(`const form=document.querySelector('#editor').elements;form.target.value='5';form.palette.value='dusk';form.pace.value='brisk';form.forgiving.value='false'`)
  await tap('#edit')
  const edit={palette:'dusk',target:5,pace:'brisk',forgiving:false}
  await run(edit,prove(edit).win,'试改')
  await tap('#restore')
  await run(base.params,prove(base.params).win,'恢复')
  await tap('#custom summary')
  await inspect("document.querySelector('#brief').value='组牌，必须多人联机。'")
  const n=await inspect('window.events')
  await tap('#generate button')
  assert.equal(await inspect('window.events'),n)
  assert.match(await inspect("document.querySelector('#issue').textContent"),/多人联机/)
  await inspect("document.querySelector('#brief').value='组牌，必须送七单，霓虹，严格。'")
  await tap('#generate button')
  assert.equal(await inspect('window.latest.target'),7)
  assert.equal(await inspect('form.target.disabled'),true)
  for(const i of [1,2]) {
    await tap('[data-sample="'+i+'"]')
    const cfg=compile(brief(samples[i])).params
    await run(cfg,prove(cfg).win,samples[i].name)
    if(i===1) {
      await action('reset')
      await run(cfg,prove(cfg).losses[1],'金币负例')
    }
  }
  await action('reset')
  for(const key of ['d','1','Enter','2','r']) {
    await call('Input.dispatchKeyEvent',{type:'keyDown',key})
    await call('Input.dispatchKeyEvent',{type:'keyUp',key})
    if(key==='Enter')assert.equal(await inspect('window.latest.phase'),'draft')
    if(key==='2')assert.equal(await inspect('window.latest.added.length'),1)
  }
  assert.equal(await inspect('window.latest.score'),0)
  assert.equal(await inspect('document.querySelectorAll(".zd-game").length'),1)

  const initial=await inspect('window.latest.seq')
  await tap('#help')
  assert.ok(await inspect("document.querySelector('dialog').open"))
  await tap('dialog button')
  assert.equal(await inspect('window.latest.seq'),initial)
  await inspect(`const probe=document.createElement("div");document.body.append(probe);window.testProbe=probe`)
  const probeState=await call('Runtime.evaluate',{expression:`(async()=>{
    const {mount}=await import('./index.mjs')
    const host=window.testProbe
    const plan={engine:'deck',params:{target:3}}
    const a=mount(host,plan)
    const b=mount(host,plan)
    const counts=[host.children.length,a.getState().destroyed]
    b.reset()
    counts.push(b.getState().round)
    b.destroy()
    b.destroy()
    counts.push(host.children.length,b.getState().destroyed)
    host.remove()
    return counts
  })()`,awaitPromise:true,returnByValue:true})
  assert.deepEqual(probeState.result.value,[1,true,2,0,true])
  assert.deepEqual(errors,[])
  // 用同源、同一标签页的空白测试会话模拟创作室交接，不触碰用户会话。
  const storageKey='zaochang.deck.v1'
  const valid={text:'选路线，必须送七单，严格。',picks:[samples[0].picks[0],samples[1].picks[1]]}
  const starter=valid.picks[0]
  const cases=[
    [valid,'ready',/核对通过/],
    [{text:'组牌，必须多人联机。',picks:[starter]},'unsupported',/多人联机/],
    [{text:'选路线',picks:[starter,{gameId:'D5',momentId:'D5-play-av4vbb',priority:'must'}]},'unsupported',/卡牌对战/],
    [{text:'组牌',picks:[starter,{gameId:'D5',momentId:'no-such-moment',priority:'prefer'}]},'needs_input',/参考已失效/],
    [{text:'组牌，必须薄荷。',picks:valid.picks},'needs_input',/配色的要求冲突/],
    [{text:'组牌，<img src=x onerror=alert(1)>',picks:[]},'unsupported',/无法完整识别/],
    [{text:'组牌'},'needs_input',/缺少有效/],
    ['{','needs_input',/无法读取/],
    [null,'needs_input',/没有收到原稿/]
  ]
  for(const [packet,status,reason] of cases) {
    const raw=packet===null||typeof packet==='string'?packet:JSON.stringify(packet)
    await inspect("window.beforeDraft=true;"+(raw===null?"sessionStorage.removeItem('"+storageKey+"')":"sessionStorage.setItem('"+storageKey+"',"+JSON.stringify(raw)+")"))
    await call('Page.navigate',{url:url+'?brief=1'})
    await wait("!window.beforeDraft && document.readyState==='complete' && document.querySelector('#handoff')?.dataset.status")
    assert.equal(await inspect("document.querySelector('#handoff').dataset.status"),status)
    assert.equal(await inspect("sessionStorage.getItem('"+storageKey+"')"),raw)
    assert.match(await inspect("document.querySelector('#handoff').innerText"),reason)
    assert.equal(await inspect("document.querySelector('#original').textContent"),packet?.text??'')
    assert.equal(await inspect("document.querySelector('#original img')===null && !document.querySelector('#presets').getClientRects().length"),true)
    assert.equal(await inspect("document.documentElement.scrollWidth<=innerWidth"),true)
    assert.equal(await inspect("document.querySelectorAll('.zd-game').length"),status==='ready'?1:0)
    if(status==='ready') {
      assert.deepEqual(await inspect('window.latest.params'),{target:7,palette:'neon',forgiving:false,pace:'calm'})
      assert.equal(await inspect("document.querySelectorAll('#references li').length"),2)
      assert.equal(await inspect("document.querySelector('#editor').elements.target.disabled"),true)
      await capture('draft-ready')
      await action('card1')
      await action('send')
      assert.equal(await inspect('window.latest.phase'),'draft')
    } else {
      assert.equal(await inspect('window.events'),0)
      assert.match(await inspect('document.body.innerText'),/未生成试玩/)
      assert.doesNotMatch(await inspect('document.body.innerText'),/清晨短邮|霓虹急件|换个开局/)
      assert.ok(await inspect("document.querySelector('#return-draft').pathname==='/studio/'"))
      if(reason.test('卡牌对战'))await capture('draft-blocked')
    }
  }
  await tap('#return-draft')
  await wait("location.pathname==='/studio/' && document.readyState==='complete'")
  console.log('创作室合成交接',cases.length,'组通过')
  assert.deepEqual(errors,[])
  for(const w of [320,1320]) {
    await size(w,820,w<800)
    await call('Page.navigate',{url})
    await wait('window.latest?.status==="playing" && document.readyState==="complete"')
    await sleep(100)
    assert.ok(await inspect(`(()=>{
      const link=document.querySelector('#studio')
      const r=link.getBoundingClientRect()
      return link.pathname==='/studio/' && r.height>=44 && r.top>=0 && r.right<=innerWidth && r.bottom<100
    })()`))
    await tap('#studio')
    await wait("location.pathname==='/studio/' && document.readyState==='complete'")
    console.log('返回工作台',w,'通过')
  }
  }
  assert.deepEqual(errors,[])
  console.log((await call('Browser.getVersion')).product,'合成演练完成')
} finally {
  if(socket?.readyState===1 && call) {
    try {await call('Browser.close')} catch {}
  }
  socket?.close()

  if(child.exitCode===null && child.signalCode===null) {
    await Promise.race([once(child,'exit'),sleep(1500)])
    if(child.exitCode===null && child.signalCode===null) child.kill()
  }
  if(dirname(profile)===home && profile.startsWith(join(home,'.browser-'))) {
    await rm(profile,{recursive:true,force:true,maxRetries:7,retryDelay:150})
  }
}
