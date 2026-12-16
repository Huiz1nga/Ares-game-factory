// 可选浏览器实操。只使用本机浏览器的临时空白配置和公开 zc:state 事件。
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {readFile,mkdtemp,rm,writeFile} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {site} from './site.mjs'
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
  await call('Network.enable')
  await call('Network.setCacheDisabled',{cacheDisabled:true})
  await call('Page.addScriptToEvaluateOnNewDocument',{source:"document.addEventListener('zc:state',e=>{window.latest=e.detail.state})"})
  async function field(sel,value) {
    const ok=await inspect(`(()=>{const e=document.querySelector(${JSON.stringify(sel)})
      if(!e?.getClientRects().length)return false
      e.value=${JSON.stringify(value)}
      e.dispatchEvent(new Event('input',{bubbles:true}));return true})()`)
    assert.ok(ok,'不能填写 '+sel)
  }
  async function button(sel) {
    const ok=await inspect(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(sel)})].find(e=>e.getClientRects().length&&!e.disabled)
      if(!e)return false;e.scrollIntoView({block:'center',behavior:'instant'});e.click();return true})()`)
    assert.ok(ok,'按钮不可用 '+sel+' '+await inspect('document.body.innerText.slice(0,350)'))
    await sleep(45)
  }
  const {candidates}=JSON.parse(await readFile(join(home,'../candidates.json'),'utf8'))
  const origins=[],results=[]
  for(const c of candidates) {
    const app=await site()
    origins.push(app.origin)
    const width=c.id==='ink'?390:1370
    const row={id:c.id,width,found:[],wins:[]}
    try {
      await call('Emulation.setDeviceMetricsOverride',{width,height:920,mobile:width<500,deviceScaleFactor:1})
      await call('Page.navigate',{url:app.origin+'/studio/?view=library'})
      await wait("document.readyState==='complete' && !!document.querySelector('#query')")
      for(const [i,ref] of c.original.picks.entries()) {
        const pick=`#sheet [data-do=pick][data-id="${ref.gameId}"][data-mid="${ref.momentId}"][data-key="${ref.priority}"]`
        const tile=`#results [data-do=detail][data-id="${ref.gameId}"]`
        await field('#query',c.search[i].query)
        await wait(`!!document.querySelector(${JSON.stringify(tile)})`)
        const rank=await inspect(`[...document.querySelectorAll('#results [data-do=detail]')].indexOf(document.querySelector(${JSON.stringify(tile)}))+1`)
        assert.equal(rank,c.search[i].rank)
        await button(tile)
        await button(pick)
        const selected=await inspect(`document.querySelector(${JSON.stringify(pick)}).getAttribute('aria-pressed')`)
        assert.equal(selected,'true')
        row.found.push({query:c.search[i].query,momentId:ref.momentId,rank,selected})
        await button('#sheet [data-do='+(i===2?'create':'close')+']')
      }
      await wait("!!document.querySelector('#idea')")
      await field('#idea',c.original.text)
      await button('.composer [data-do=preview]')
      await wait("!!document.querySelector('[data-do=check-deck]')")
      await button('[data-do=check-deck]')
      await wait("document.querySelector('#handoff')?.dataset.status==='ready' && !!window.latest")
      const packet=await inspect("JSON.parse(sessionStorage.getItem('zaochang.deck.v1'))")
      assert.deepEqual(packet.original,c.original)
      assert.deepEqual(await inspect('window.latest.params'),c.params)
      row.params=await inspect('window.latest.params')
      assert.equal(await inspect("document.querySelectorAll('#references li').length"),3)
      assert.equal(await inspect('document.documentElement.scrollWidth<=innerWidth'),true)
      console.log(c.id,width,'搜索选取三项 → 创作室预览 → 组牌交接',row.params)
    }finally{app.close()}
    results.push(row)
  }
  assert.ok(requests.every(s=>origins.includes(new URL(s).origin)),'页面请求了非隔离站点')
  requests.length=0
  await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  for(const row of results)for(const version of ['v1','v2']) {
    const path=join(home,row.id+'-'+version)
    const {version:v}=JSON.parse(await readFile(path+'.json','utf8'))
    const url=pathToFileURL(path+'.html').href
    await call('Page.navigate',{url})
    await wait(`location.href===${JSON.stringify(url)} && window.latest?.status==='playing'`)
    assert.equal(await inspect('navigator.onLine'),false)
    assert.deepEqual(await inspect('window.latest.params'),v.params)
    for(const act of v.proof.win.actions)await button('[data-act="'+act+'"]')
    const state=await inspect('window.latest')
    for(const k of Object.keys(v.proof.win.state))assert.deepEqual(state[k],v.proof.win.state[k],k)
    await button('.zd-end [data-act=reset]')
    assert.equal(await inspect('window.latest.score'),0)
    assert.equal(await inspect('performance.getEntriesByType("resource").length'),0)
    row.wins.push({version,score:state.score,coins:state.coins,fuel:state.fuel,reset:true})
    console.log(row.id,version,'断网通关和重置',state.score,state.coins,state.fuel)
  }
  assert.equal(requests.length,4)
  assert.ok(requests.every(s=>s.startsWith('file:')))
  assert.deepEqual(errors,[])
  const report={synthetic:true,humanEvidence:false,externalRequests:0,product:(await call('Browser.getVersion')).product,results}
  if(process.argv.includes('--record')) {
    const path=join(home,'ui.json')
    try{await writeFile(path,JSON.stringify(report,null,2)+'\n',{flag:'wx'})}
    catch(error){if(error.code!=='EEXIST')throw error}
    assert.deepEqual(JSON.parse(await readFile(path,'utf8')),report)
  }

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
