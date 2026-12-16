// 本机可选验收。只载入本页公开模块、共用接口与合成夹具，浏览器使用临时目录。
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { join, dirname, basename, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mkdtemp, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { setTimeout as pause } from 'node:timers/promises'
import assert from 'node:assert/strict'

const base = fileURLToPath(new URL('../',import.meta.url))
const fixture = process.argv.includes('--fixture')
const screens = process.argv.includes('--screens')
const profile = await mkdtemp(join(base,'.qa-'))
const engines = ['grid','garden','route']
const plan = i => ({ engine: engines[i%3], params: {palette:'dusk', pace:'calm', forgiving:true, target:3}, title:'检测泄漏', summary:'检测泄漏' })
const pair = i => ({
  id:'Demo'+i, text:['在方格里收集晶石','采收果子完成订单','驾驶飞船通过光环'][i%3],
  picks:[{gameId:'E2',momentId:'E2-mint',priority:'prefer'}], oral:{plan:plan(i),maker:'T'},
  reference:{plan:{...plan(i),params:{...plan(i).params,palette:'mint'}},maker:'V'}
})
const server = createServer(async (req,res) => {
  let name = req.url === '/audit/' ? '/audit/index.html' : req.url
  if (!/^\/(audit|lab|production|fusion|library)\/[A-Za-z0-9_./-]+\.(mjs|css|html|svg|json)$/.test(name)
    || name.includes('/.') || name.includes('..') || name.includes('private') || name.includes('tests')) return res.writeHead(404).end()
  const headers = { 'content-type': ({ '.mjs':'application/javascript', '.css':'text/css','.html':'text/html', '.svg':'image/svg+xml','.json':'application/json' })[extname(name)] + '; charset=utf-8' }
  if (fixture && name === '/lab/pairs.mjs') return res.writeHead(200,headers).end('export const pairs='+JSON.stringify(Array.from({length:12},(_,i)=>pair(i))))
  if (fixture && name === '/library/catalog.mjs') return res.writeHead(200,headers).end("export const games=[{id:'E2',title:'合成',moments:[{id:'E2-mint',tag:'mint',label:'色调'}]}]")
  try {
    const file = await readFile(join(base,'..',name))
    res.writeHead(200,headers).end(file)
  } catch { res.writeHead(404).end() }
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url = 'http://127.0.0.1:' + server.address().port + '/audit/'
const chrome = process.env.AUDIT_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const child = spawn(chrome, ['--headless=new','--user-data-dir='+profile,'--remote-debugging-port=0',
  '--disable-background-networking','--disable-component-update','--no-first-run','--disable-sync','--disable-extensions',
  '--no-default-browser-check','--disable-default-apps','--disable-breakpad','--disable-crash-reporter',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','about:blank'], { windowsHide:true, stdio:'ignore' })
const errors = [], calls = new Map()
let socket, seq = 0, page
const send = (method,params={}, sessionId=page) => new Promise((resolve,reject) => {
  const id = ++seq
  calls.set(id,{resolve,reject})
  socket.send(JSON.stringify({id,method,params,sessionId}))
})
async function evaluate(expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if (exceptionDetails) throw Error(exceptionDetails.exception.description)
  return result.value
}
async function wait(test,label) {
  for (let i=0;i<120;i++) {
    const result = await test()
    if (result) return result
    await pause(40)
  }
  throw Error(label)
}
const visible = selector => wait(() => evaluate('!!document.querySelector('+JSON.stringify(selector)+')'),selector)
const q = selector => 'document.querySelector('+JSON.stringify(selector)+')'
const click = async selector => { await visible(selector); await evaluate(q(selector)+'.click()') }
const size = (width,height,mobile) => send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
async function shot(name) {
  if (!screens) return
  await pause(110)
  const {data} = await send('Page.captureScreenshot',{format:'png'})
  await writeFile(join(base,'.'+name+'.png'),Buffer.from(data,'base64'))
}
async function fit() {
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),true)
}
async function interact(type) {
  await visible('#game .zcp-play')
  await wait(()=>evaluate("!!document.querySelector('.zcp-style')?.sheet"),'实机样式')
  const engine = await evaluate(q('.zcp-play')+'.dataset.engine')
  const selector = '[data-zc-action="'+({garden:'berry',grid:'up',route:'left'})[engine]+'"]'
  assert.equal(await evaluate(q('#next')+'.disabled'),true)
  await click(selector)
  await pause(12)
  assert.equal(await evaluate(q('#next')+'.disabled'),true,'程序点击不算操作')
  await click('#reset')
  assert.equal(await evaluate(q('#next')+'.disabled'),true)
  assert.doesNotMatch(await evaluate('document.body.innerText'),/检测泄漏|口述|参考|编译|交稿|制作者|演示代号|Demo[0-9]/)
  await fit()
  if (type==='key') {
    await evaluate(q('.zcp-play')+'.focus()')
    const key = {garden:'1',grid:'ArrowUp',route:'ArrowLeft'}[engine]
    for (const kind of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type:kind,key})
  } else {
    const point = await evaluate('(()=>{const e='+q(selector)+'; e.scrollIntoView({block:"center"});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()')
    if (type==='touch') {
      await send('Input.dispatchTouchEvent',{ type:'touchStart',touchPoints:[point] })
      await send('Input.dispatchTouchEvent',{ type:'touchEnd',touchPoints:[] })
    } else {
      for (const kind of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type:kind,...point,button:'left',clickCount:1})
    }
  }
  await visible('#next:enabled')
  assert.match(await evaluate(q('#proof')+'.innerText'),/已记录 1 次操作/)
  await click('[data-zc-action=reset]')
  assert.match(await evaluate(q('#proof')+'.innerText'),/已重置 2 次/)
  await click('#next')
  return engine
}
const fill = (id,value) => evaluate(q('#'+id)+'.value='+JSON.stringify(value))
async function doImport() {
  await click('#load')
  await fit()
  await click('details summary')
  await click('#template')
  const templateName = await wait(async () => (await readdir(profile)).find(n => n === '造场盲测-空白计划.json'),'空白计划')
  const blank = JSON.parse(await readFile(join(profile,templateName),'utf8'))
  assert.equal(blank.pairs[0].consent,false)
  await click('details summary')
  const data = {kind:'consented',schema:'zc-audit/1',pairs:[{...pair(0),author:'演示代号',text:'专用合成夹具，验证导入，无真人',consent:true}]}
  await evaluate(`(()=>{const t=new DataTransfer();t.items.add(new File([${JSON.stringify(JSON.stringify(data))}],"fixture.json",{type:"application/json"}));document.querySelector("#file").files=t.files})()`)
  await fill('secret','fixture-only')
  await fill('confirm','fixture-only')
  await click('#consent')
  await click('#submit')
  await click('#begin')
  await visible('#game .zcp-play')
}
const clear = async () => { await click('#clear'); await click('#ok'); await visible('#practice') }
try {
  const port = await wait(async () => {
    try { return Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]) } catch {}
  },'浏览器启动')
  const endpoint = 'http://127.0.0.1:'+port
  const { webSocketDebuggerUrl } = await (await fetch(endpoint+'/json/version')).json()
  socket = new WebSocket(webSocketDebuggerUrl)
  await once(socket,'open')
  socket.onmessage = event => {
    const msg = JSON.parse(event.data)
    if (msg.id) {
      const p = calls.get(msg.id)
      calls.delete(msg.id)
      if (msg.error) p.reject(Error(msg.error.message))
      else p.resolve(msg.result)
    } else if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description)
    else if (msg.method === 'Network.requestWillBeSent' && !msg.params.request.url.startsWith(new URL(url).origin+'/') && !msg.params.request.url.startsWith('data:')) errors.push('外部请求')
  }
  const {targetId} = await send('Target.createTarget',{url:'about:blank'})
  page = (await send('Target.attachToTarget',{targetId,flatten:true})).sessionId
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Network.enable')
  await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:profile})
  await size(1360,870,false)
  await send('Page.navigate',{url})
  await visible('#practice')
  await shot('wide')
  await size(375,812,true)
  await send('Emulation.setTouchEmulationEnabled',{enabled:true})
  await fit()
  await shot('mobile')
  await click('#practice')
  const enginesSeen = new Set()
  for (let i=0;i<12;i++) {
    if (i) await click('#continue')
    if (i===2) await size(1280,880,false)
    await visible('#game .zcp-play')
    if (i===0 || i===2) await shot('game'+i)
    enginesSeen.add(await interact(i<2?'touch':'key'))
    enginesSeen.add(await interact(i<2?'touch':'mouse'))
    assert.equal(await evaluate('document.querySelectorAll(".verdict button:enabled").length'),4)
    await click('#choice-'+['A','B','tie','neither'][i%4])
    await click('#submit')
  }
  await visible('#download')
  await shot('report')
  await click('[id^=omit-]')
  await visible('[id^=impact-] p:nth-child(2)')
  await click('#download')
  await click('#ok')
  const name = await wait(async () => (await readdir(profile)).find(n => n.startsWith('造场盲测-') && n.endsWith('.json')),'导出')
  const exported = JSON.parse(await readFile(join(profile,name),'utf8'))
  assert.equal(exported.kind,'synthetic')
  assert.equal(exported.summary.completed,12)
  assert.equal(exported.summary.comparable,0)
  assert.equal(exported.summary.tally.neither,3)
  assert.equal(exported.summary.tally.tie,3)
  assert.equal(exported.records.filter(x=>x.map.A==='oral').length,6)
  assert.ok(exported.records.every(r => r.checks.bothSubmitted && r.checks.distinctMakers && r.versions.oral.submitted && r.versions.reference.submitted))
  for(const row of exported.records) for(const s of Object.values(row.sides)) {
    assert.equal(s.actions,1); assert.equal(s.resets,2)
    assert.ok(s.events.some(e=>e.changed && e.moves>0))
  }
  console.log('完成 12 对合成演练、24 次挂载和受控导出',Array.from(enginesSeen),fixture?'临时题与目录':'共用题与目录')
  await clear()
  await click('#practice')
  await click('#problem')
  await click('#ok')
  await click('#next')
  await click('#problem')
  await click('#ok')
  await click('#next')
  await click('#continue')
  await click('#exit')
  await click('#ok')
  await click('#seal')
  await click('#ok')
  assert.match(await evaluate('document.body.innerText'),/未开始 10 对，试玩失败 2 版，其中双失败 1 对/)
  await clear()
  await size(320,680,true)
  await doImport()
  await fit()
  await interact('touch')
  await interact('key')
  await click('#choice-neither')
  await click('#submit')
  await fill('secret','fixture-wrong')
  await click('#host')
  await wait(()=>evaluate(q('#alert')+'.textContent'),'错误口令')
  assert.equal(await evaluate('!!document.querySelector("#download")'),false)
  await fill('secret','fixture-only')
  await click('#host')
  await visible('#download')
  await fit()
  await click('#download')
  await fill('secret','fixture-wrong')
  await click('#ok')
  await wait(()=>evaluate(q('#dialogError')+'.textContent'),'导出口令校验')
  await click('#cancel')
  assert.equal((await readdir(profile)).some(n=>n.includes('同意导入')),false)
  await clear()
  await doImport()
  await pause(150)
  await send('Page.reload')
  await click('#restore')
  await fill('secret','fixture-only')
  await click('#resume')
  await visible('#download')
  assert.match(await evaluate('document.body.innerText'),/页面中断/)
  await clear()
  assert.deepEqual(errors,[])
  console.log('通过双失败、主动退出、提前封存、合成夹具导入、口令交接与中断恢复。未检测到外部请求或页面异常。')
} catch (err) {
  if (page) {
    console.error(await evaluate('document.body.innerText.slice(0,600)'))
    await shot('error')
  }
  console.error(errors)
  throw err
} finally {
  server.close()
  if (socket?.readyState===1) {
    await send('Browser.close').catch(()=>{})
    socket.close()
  }
  if (child.exitCode===null) await Promise.race([once(child,'exit'),pause(1500)])
  if (child.exitCode===null) child.kill()
  if (dirname(profile) === join(base,'..','audit') && /^\.qa-[\w-]+$/.test(basename(profile))) {
    await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})
  }
}
