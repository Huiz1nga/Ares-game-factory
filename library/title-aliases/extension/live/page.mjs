// One local UI smoke test. Use a fresh temporary browser profile and the existing development site.
import {spawn} from 'node:child_process'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve,dirname,basename} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'

const site='http://127.0.0.1:47361'
assert.equal(await (await fetch(site+'/health',{redirect:'error'})).text(),'zaochang-phase1')
const browser=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
assert.ok(browser,'需要本机 Chrome 或 Edge')
const temporary=resolve(tmpdir()), profile=await mkdtemp(join(temporary,'zaochang-ae-'))
const child=spawn(browser,['--headless=new','--no-first-run','--no-default-browser-check','--disable-sync',
  '--disable-background-networking','--disable-component-update','--disable-extensions',
  '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--remote-debugging-address=127.0.0.1',
  '--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1360,920','about:blank'],
  {stdio:'ignore',windowsHide:true})
const closed=new Promise(resolve=>child.once('exit',resolve))
let ws
async function waitFor(f,name){
  for(let i=0;i<90;i++){
    const v=await f()
    if(v)return v
    await delay(120)
  }
  throw Error('等待失败 '+name)
}
let seq=0
const replies=new Map()
function send(method,params={}){
  return new Promise((resolve,reject)=>{
    const id=++seq
    const timer=setTimeout(()=>{replies.delete(id);reject(Error(method))},12000)
    replies.set(id,p=>{clearTimeout(timer);if(p.error)reject(Error(p.error.message));else resolve(p.result)})
    ws.send(JSON.stringify({id,method,params}))
  })
}
async function page(expression){
  const {result,exceptionDetails}=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true})
  if(exceptionDetails)throw Error(exceptionDetails.exception?.description||expression)
  return result.value
}
const el=q=>'document.querySelector('+JSON.stringify(q)+')'
const get=(q,k)=>page(el(q)+'?.'+k)
const click=q=>page(el(q)+'.click()')
const ready=q=>waitFor(()=>page('!!'+el(q)+'?.getClientRects().length'),q)
const type=(q,value)=>page('(()=>{const input='+el(q)+';input.value='+JSON.stringify(value)+';input.dispatchEvent(new Event("input",{bubbles:true}))})()')
async function search(q,value,first,field,id){
  await ready(q)
  await type(q,value)
  await waitFor(async()=>await get(first,'dataset.'+field)===id,value+' → '+id)
  console.log(value,'→',id)
}
try{
  const portFile=join(profile,'DevToolsActivePort')
  await waitFor(()=>existsSync(portFile),'独立浏览器')
  const port=Number((await readFile(portFile,'utf8')).split('\n')[0])
  assert.ok(Number.isInteger(port)&&port>0&&port<65536)
  const local='127.0.0.1:'+port
  const targets=await (await fetch('http://'+local+'/json/list',{redirect:'error'})).json()
  const url=targets.find(p=>p.type==='page'&&p.url==='about:blank')?.webSocketDebuggerUrl
  assert.ok(url?.startsWith('ws://'+local+'/devtools/page/'))
  ws=new WebSocket(url)
  await waitFor(()=>ws.readyState===1,'独立标签页')
  ws.onmessage=e=>{const p=JSON.parse(e.data);replies.get(p.id)?.(p);replies.delete(p.id)}
  await send('Network.enable')
  await send('Network.setBlockedURLs',{urls:['*/covers/*','*/api/*','https://*']})
  await send('Page.navigate',{url:site+'/studio/?view=library'})
  await ready('#results .row')
  await search('#query','赤痕：夜之仪式','#results .row','id','steam-692850')
  await search('#query','生化危机4原版','#results .row','id','steam-254700')
  await search('#query','生化危机4重制版','#results .row','id','jp-re4r')
  await send('Page.navigate',{url:site+'/studio/forge/'})
  await waitFor(async()=>await get('#free-pick','disabled')===false,'自由挑选')
  await click('#free-pick')
  await search('#mix-q','虚实万象','#mix-list .mix-hit','pickTitle','steam-3357650')
  await click('#mix-list .mix-hit')
  await type('#mix-q','识质存在')
  await waitFor(async()=>!(await get('#mix-list [data-pick-title="steam-3357650"]','dataset.pickTitle')),'排除同作品')
  await click('#pairing [data-close]')
  assert.equal(await get('#pairing','open'),false)
  await click('#guide')
  await search('#query','文明5','#list .result','choice','steam-8930')
  assert.equal(await get('#filters [data-filter=""]','ariaPressed'),'true')
  await click('#list .result')
  await search('#query','廢墟圖書館','#list .result','choice','steam-1256670')
  await click('#list .result')
  await search('#query','KOF XV','#list .result','choice','steam-1498570')
  await click('#choose [data-close]')
  assert.equal(await get('#choose','open'),false)
  await click('#idea')
  await ready('#words')
  await type('#words','玩法参考《怪物火车》，画面用废墟图书馆，手感借完美音浪')
  await click('#local')
  const text=await get('#suggestion','innerText')
  for(const title of ['Monster Train','Library Of Ruina','Hi-Fi RUSH'])assert.ok(text.includes(title),text.slice(0,300))
  assert.equal(await get('#apply','hidden'),false)
  for(const [idea,re] of [['玩法参考皇牌空战9，画面用废墟图书馆，手感借完美音浪',/未能唯一定位/],
                         ['画面借识质存在，手感参考虚实万象',/重复/]]){
    await type('#words',idea)
    await click('#local')
    assert.match(await get('#suggestion','innerText'),re)
    assert.equal(await get('#apply','hidden'),true)
  }
  await click('#brief [data-close]')
  assert.equal(await get('#brief','open'),false)
  console.log('PASS 百科、自由三选去重、分工三槽、口述确认开关与未知版本阻断')
} finally {
  if(ws?.readyState===1){await send('Browser.close').catch(()=>{});ws.close()}
  await Promise.race([closed,delay(2500)])
  if(child.exitCode===null){child.kill();await closed}
  assert.ok(dirname(profile)===temporary&&/^zaochang-ae-[a-zA-Z0-9]+$/.test(basename(profile)))
  await rm(profile,{recursive:true,force:true,maxRetries:2,retryDelay:250})
}
