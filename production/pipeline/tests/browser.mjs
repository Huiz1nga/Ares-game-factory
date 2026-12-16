// 可选浏览器实操。只使用本机浏览器的临时空白配置和公开 zc:state 事件。
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync} from 'node:fs'
import {readFile,mkdtemp,rm} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {serve} from '../server.mjs'
import {verify} from '../archive.mjs'
import {loadAtlas} from '../atlas.mjs'

const home=dirname(fileURLToPath(import.meta.url))
const exe=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(path=>existsSync(path))
assert.ok(exe,'此附加测试需要本机 Chromium 浏览器')
const args=process.argv.slice(2)
const name=args.filter(x=>x!=='--atlas')[0]
const adapter=args.includes('--atlas')?await loadAtlas():undefined
const {report,seal}=await verify(name,undefined,adapter)
const rows=report.items.filter(x=>x.status==='ready')
assert.ok(rows.length>0 && rows.every(x=>x.synthetic),'只对合成演练做浏览器自动输入')
const versions=rows.flatMap(x=>[x.base,x.edit.variant].filter(Boolean))
const site=await serve(name,seal,adapter)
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
  const queue=new Map(),errors=[]
  let id=0
  call=(method,params={})=>new Promise((ok,fail)=>{
    const n=++id
    const timeout=setTimeout(()=>fail(Error('浏览器超时 '+method)),6000)
    queue.set(n,{ok,fail,timeout})
    socket.send(JSON.stringify({id:n,method,params}))
  })
  socket.onmessage=({data})=>{
    const msg=JSON.parse(data)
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
  await call('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:1.5,mobile:true})
  await call('Emulation.setTouchEmulationEnabled',{enabled:true})
  await call('Page.addScriptToEvaluateOnNewDocument',{source:"document.addEventListener('zc:state',e=>{window.latest=e.detail.state;window.lastAction=e.detail.action})"})
  await call('Page.navigate',{url:site.url})
  await wait('window.latest?.status==="playing"')
  assert.equal(await inspect("document.querySelector('select').length"),versions.length)
  // 扩展批次在改版后回到相同首版，重新通过真实触摸动作走完一局。
  const order=versions.flatMap((v,index)=>adapter && v.id==='v2'?[index,index-1]:[index])
  for(const [turn,index] of order.entries()) {
    const v=versions[index]
    const restored=turn>0 && order[turn-1]===index+1
    await inspect("document.querySelector('select').selectedIndex="+index+";document.querySelector('select').dispatchEvent(new Event('change'));true")
    await wait("window.latest?.moves===0 && document.querySelector('canvas')?.clientHeight>170")
    await wait("!!document.querySelector('.zcp-style')?.sheet && document.querySelector('.zcp-art').width>400")
    await sleep(190)
    assert.equal(await inspect("document.documentElement.scrollWidth<=innerWidth"),true)
    assert.equal(await inspect("document.querySelectorAll('canvas').length"),1)
    assert.deepEqual(await inspect('window.latest.params'),v.config.params)
    const trace=v.proof.win
    for(const [step,action] of trace.actions.entries()) {
      if(typeof action==='number') {
        const scored=trace.events.find(e=>e.step===step+1)
        if(scored) await wait('window.latest.score==='+scored.score)
        else if(v.config.engine==='garden') await sleep(action)
        continue
      }
      const targets=await inspect("Array.from(document.querySelectorAll('[data-zc-action]'),b=>{const r=b.getBoundingClientRect();return [b.dataset.zcAction,r.x+r.width/2,r.y+r.height/2]})")
      const [,x,y]=targets.find(([key])=>key===action)
      const before=await inspect('window.latest.seq')
      assert.equal(await inspect("document.elementFromPoint("+x+","+y+")?.closest('button')?.dataset.zcAction"),action)
      await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
      await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await wait('window.latest.seq>'+before,1200)
      assert.equal(await inspect('window.lastAction'),action)
      assert.equal(await inspect('window.latest.mistakes'),0)
      await sleep(70)
    }
    await wait("window.latest.status==='won'")
    assert.equal(await inspect('window.latest.score'),v.config.params.target)
    assert.equal(await inspect('window.latest.mistakes'),0)
    console.log('模拟触控通过',Math.floor(index/2)+1,v.config.engine,restored?'恢复首版':v.id,v.config.params.target)
    if(v.id==='v2' && !adapter) {
      await inspect("document.querySelector('select').selectedIndex="+(index-1)+";document.querySelector('select').dispatchEvent(new Event('change'));true")
      await wait("window.latest?.moves===0 && window.latest.status==='playing' && window.latest.score===0")
      assert.deepEqual(await inspect('window.latest.params'),versions[index-1].config.params)
      assert.equal(await inspect("document.querySelectorAll('canvas').length"),1)
      console.log('已切回首版',v.config.engine,versions[index-1].config.params.target)
    }
  }
  assert.deepEqual(errors,[])
  console.log((await call('Browser.getVersion')).product,'合成演练完成')
} finally {
  if(socket?.readyState===1 && call) {
    try {await call('Browser.close')} catch {}
  }
  socket?.close()
  await site.close()
  if(child.exitCode===null && child.signalCode===null) {
    await Promise.race([once(child,'exit'),sleep(1500)])
    if(child.exitCode===null && child.signalCode===null) child.kill()
  }
  if(dirname(profile)===home && profile.startsWith(join(home,'.browser-'))) {
    await rm(profile,{recursive:true,force:true,maxRetries:7,retryDelay:150})
  }
}
