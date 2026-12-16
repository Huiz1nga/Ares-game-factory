import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readdirSync,readFileSync,writeFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs'
import {resolve,dirname,basename} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'

const shots=process.env.STUDIO_SHOTS==='1'
const server=createServer((req,res)=>{
  const path=req.url.split('?')[0].replace(/^\/studio\/$/,'/studio/index.html')
  const mime={webp:'image/webp',mjs:'text/javascript',css:'text/css',html:'text/html'}[path.split('.').pop()]
  if (!mime || !/^\/(studio|library|fusion|media|production|lab)\/[a-zA-Z0-9._-]+$/.test(path)) {
    res.writeHead(404).end()
    return
  }
  res.setHeader('Content-Type',mime)
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'")
  try {res.end(readFileSync('.'+path))}
  catch {res.writeHead(404).end()}
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
const url=origin+'/studio/'
const chrome=process.env.GAME_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const folder=mkdtempSync(resolve('studio/tests/profile-'))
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
  await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder})
  const js=async expression=>{
    const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
    if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }
  const screen=async(w,h)=>{
    await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:w<768})
    await send('Emulation.setTouchEmulationEnabled',{enabled:w<768})
    await wait(100)
  }
  const goto=async(suffix='')=>{
    await send('Page.navigate',{url:url+suffix})
    await wait(200)
    for(let i=0;i<60;i++){
      if(await js('!!document.querySelector("#idea,.preview,.playing")')) return
      await wait(80)
    }
    throw Error(await js('document.body.innerText')+JSON.stringify(errors))
  }
  const $=s=>'document.querySelector('+JSON.stringify(s)+')'
  const snap=async name=>{
    await wait(125)
    const size=await js('[document.body.scrollWidth,innerWidth,document.body.scrollHeight]')
    console.log(name,size)
    if(shots){
      const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:88})
      writeFileSync('studio/tests/'+name+'.jpg',Buffer.from(shot.data,'base64'))
    }
    assert(size[0]<=size[1],'横向溢出 '+name)
  }
  const click=async(s,touch=false)=>{
    const sel=s.startsWith('.')||s.startsWith('#')||s.startsWith('[')?s:'[data-do="'+s+'"]'
    const xy=await js(`(()=>{const el=${$(sel)};if(!el)return null;el.scrollIntoView({block:"nearest"});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`)
    assert(xy,'找不到控件 '+sel+' '+await js('document.body.innerText')+' '+errors.join(' '))
    if (touch){
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[xy]})
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    } else {
      for (const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...xy,button:'left',clickCount:1})
    }
    await wait(60)
  }
  const fill=(s,t)=>js(`(()=>{const el=${$(s)};el.value=${JSON.stringify(t)};el.dispatchEvent(new Event("input",{bubbles:true}))})()`)
  const text=s=>js($(s)+'.innerText')
  await screen(1440,900)
  await goto()
  await snap('desktop')
  await click('theme')
  await snap('paper')
  await screen(390,844)
  await snap('mobilepaper')
  await click('theme',true)
  await snap('mobile')
  await screen(320,640)
  await snap('narrow')
  await screen(1280,720)
  await goto('?view=library')
  await snap('library')
  await fill('#query','SDV')
  await click('.row[data-id="E2"]')
  await snap('detail')
  await click('close')
  await goto('?seed=grid')
  await click('.actions [data-do="preview"]')
  await snap('preview')
  await click('play')
  await snap('play')
  assert.match(await text('#game'),/0\s*\/\s*3/)
  assert(await js('!!document.querySelector("#game canvas")'))
  const key=async(name,code)=>{
    for(const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,key:name,code:name,windowsVirtualKeyCode:code})
    await wait(50)
  }
  await key('ArrowUp',38)
  await key('ArrowUp',38)
  assert.match(await text('#game'),/1\s*\/\s*3/)
  for(const code of [39,39,38,38,40,40,39,39]) await key(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown'][code-37],code)
  await wait(450)
  assert.match(await text('#game-state'),/已过关/)
  await click('reset')
  assert.match(await text('#game'),/0\s*\/\s*3/)
  await key('ArrowUp',38)
  for(let j=0;j<3;j++) await key('ArrowRight',39)
  await wait(450)
  assert.match(await text('#game-state'),/本局结束/)
  await click('reset')
  await click('request')
  await fill('#tweak','没爽感')
  assert.match(await text('#suggestion'),/明快/)
  await click('use-tweak')
  await click('[data-field="target"][data-i="2"]')
  await click('download')
  assert.match(await text('#notice'),/未应用/)
  await click('apply')
  await snap('v2')
  assert.match(await text('#game'),/7/)
  await click('download')
  let file
  for(let i=0;i<50 && !file;i++){
    await wait(100)
    file=readdirSync(folder).find(f=>f.endsWith('.html'))
  }
  assert(file,await text('#notice'))
  const html=readFileSync(folder+'/'+file,'utf8')
  assert(!html.includes('走错还能重试'))
  assert(html.includes('"target":7'))
  assert(html.includes('"pace":"brisk"'))
  await click('versions')
  await click('[data-do="version"][data-i="0"]')
  assert.match(await text('#game'),/0\s*\/\s*3/)
  await click('versions')
  await click('[data-do="version"][data-i="1"]')
  assert.match(await text('#game'),/0\s*\/\s*7/)
  await click('save')
  await goto('?seed=route')
  assert(await js('document.querySelector("#sheet").open'))
  await click('close')
  await click('shelf')
  await click('restore')
  assert.match(await text('.proof'),/第 2 版/)
  await click('edit')
  await fill('#idea','想走方格，也要选航线')
  await click('.actions [data-do="preview"]')
  await snap('conflict')
  assert(!(await js('!!document.querySelector(\'[data-do="play"]\')')))
  await screen(390,844)
  await click('create',true)
  await fill('#idea','')
  await goto('?seed=garden')
  await click('.actions [data-do="preview"]',true)
  await snap('smallpreview')
  await click('play',true)
  await snap('smallgame')
  for(const id of ['berry','pear','ship']) await click('[data-zc-action="'+id+'"]',true)
  assert.match(await text('#game'),/1\s*\/\s*5/)
  await click('adjust',true)
  await snap('smallpanel')
  await click('preview',true)
  await click('edit',true)
  await click('browse',true)
  await snap('smalllibrary')
  await fill('#query','星露谷')
  await click('.row[data-id="E2"]',true)
  await snap('smalldetail')
  await click('[data-do="pick"][data-key="must"]',true)
  await click('#sheet [data-do="create"]',true)
  await snap('selected')
  await click('shelf',true)
  await click('fresh',true)
  await goto('?seed=route')
  await click('.actions [data-do="preview"]',true)
  await click('play',true)
  await click('[data-zc-action="left"]',true)
  await click('[data-zc-action="slow"]',true)
  await snap('route')
  await screen(844,390)
  await snap('wide')
  await click('expand')
  await wait(750)
  const mode=await js('document.fullscreenElement?"浏览器全屏":document.querySelector("#arena.windowed")?"铺满窗口":""')
  console.log('横屏模式',mode)
  assert(mode)
  await snap('expanded')
  await click('expand')
  await wait(750)
  assert(!(await js('!!document.fullscreenElement||!!document.querySelector("#arena.windowed")')))
  for(let i=0;i<70&&!/1\s*\/\s*5/.test(await text('#game'));i++) await wait(100)
  assert.match(await text('#game'),/1\s*\/\s*5/)
  await screen(320,640)
  await snap('narrowgame')
  await screen(1024,768)
  await click('create')
  await snap('tablet')
  await click('browse')
  for(const [id,tag,key] of [['F1','route','must'],['F1','neon','exclude'],['SKY','calm','must'],['E2','mint','prefer'],['GTA','route','prefer']]){
    await fill('#query',({F1:'NFS',SKY:'光遇',E2:'星露谷',GTA:'给他爱'})[id])
    await click('.row[data-id="'+id+'"]')
    await click('[data-mid="'+id+'-'+tag+'"][data-key="'+key+'"]')
    if (id==='GTA') assert.match(await text('#sheet-note'),/最多/)
    await click('close')
  }
  await click('.dock [data-do="preview"]')
  await snap('multi')
  await click('play')
  assert(await js('document.querySelector(\'[data-field="palette"][data-i="2"]\').disabled'))
  assert(await js('document.querySelector(\'[data-field="pace"][data-i="1"]\').disabled'))
  await click('preview')
  await click('chosen')
  await click('[data-mid="SKY-calm"][data-key="must"]')
  await click('cancel-unlock')
  await click('[data-mid="SKY-calm"][data-key="must"]')
  await click('unlock')
  await click('close')
  assert(!(await text('.details')).includes('像乘风一样舒缓'))
  await click('edit')
  await fill('#idea','</textarea><div id="injected">走方格</div>')
  await click('.actions [data-do="preview"]')
  assert(!(await js('!!document.querySelector("#injected")')))
  assert((await text('.quote')).includes('</textarea>'))
  await click('shelf')
  await click('fresh')
  await click('.actions [data-do="preview"]')
  await click('[data-do="inspire"][data-key="grid"]')
  await click('.actions [data-do="preview"]')
  assert(await js('!!document.querySelector(\'[data-do="play"]\')'))
  console.log('浏览器错误',errors)
  assert.deepEqual(errors,[])
  await send('Browser.close')
} finally {
  if(errors.length)console.log(errors)
  ws?.close()
  server.close()
  await wait(400)
  if(proc.exitCode===null)proc.kill()
  await wait(400)
  if (dirname(folder)===resolve('studio/tests') && /^profile-[a-zA-Z0-9]+$/.test(basename(folder))) {
    rmSync(folder,{recursive:true,force:true,maxRetries:5})
  }
}
