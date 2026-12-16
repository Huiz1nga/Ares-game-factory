// 仅内部演练，使用已在运行的站点和独立临时浏览器。临时下载由测试上下文释放。
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {sha} from '../input.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const origin='http://127.0.0.1:47361'
const cli=fileURLToPath(new URL('../harness.mjs',import.meta.url))
const choice='我还没想好，选航道控速度穿过三个光环，或者组牌送三件快递。先做其中一个，薄荷绿，允许重选一次。'
const synthetic=[
  ['grid','走方格，收集三颗晶石。'],
  ['garden','按订单采摘水果，手动发货，完成5笔订单。'],
  ['route','选航线，控制速度，穿过3个光环。'],
  ['route','我想选航道，控制速度。也想组牌，选路线，送3单。','route'],
  ['deck','想做一条水墨邮路，边走边改一副牌，投递五封信。高风阻，失误即结束。'],
  ['deck',choice,'deck']
]
const errors=[]
const results=[]
function action(page,id){return page.locator('[data-do="'+id+'"]:visible').first()}
async function download(page,button) {
  const [file]=await Promise.all([page.waitForEvent('download'),button.click()])
  const name=file.suggestedFilename()
  const bytes=await readFile(await file.path())
  bytes.downloadName=name
  await file.delete()
  return bytes
}
function compare(json,html,engine,selection,stage){
  assert.equal(json.downloadName.slice(0,-5),html.downloadName.slice(0,-5),'JSON 和试玩需要共用同一名称及版本标识')
  const cmd=spawnSync(process.execPath,[cli,'edition','-','--atlas'],{input:json,encoding:'utf8',windowsHide:true})
  assert.equal(cmd.status,0,cmd.stderr)
  const out=JSON.parse(cmd.stdout)
  assert.equal(out.config.engine,engine)
  assert.equal(out.choice,selection)
  assert.equal(out.humanEvidence,false)
  assert.equal(out.source,'unverified')
  assert.equal(out.proof.win.final.score,out.config.params.target)
  assert.equal(out.standalone.sha256,sha(html))
  assert.equal(out.standalone.bytes,html.length)
  const input=JSON.parse(json)
  for(const value of [input.intent,input.original?.text,input.version?.draft.text].filter(Boolean)){
    assert.ok(!cmd.stdout.includes(value)&&!html.includes(value))
  }
  const row={stage,selection,config:out.config,version:out.version,bytes:html.length,sha256:sha(html)}
  results.push(row)
  console.log(JSON.stringify(row))
  return row
}
async function standard(p,engine,selection) {
  const initial=await download(p,action(p,'brief'))
  await action(p,'play').click()
  const before=compare(initial,await download(p,action(p,'download')),engine,selection,'initial')
  await p.locator('[data-do="tune"][data-field="target"]').filter({hasText:'7'}).click()
  await action(p,'apply').click()
  const file=await download(p,action(p,'download'))
  await action(p,'preview').click()
  const edited=compare(await download(p,action(p,'brief')),file,engine,selection,'selected')
  assert.equal(edited.config.params.target,7)
  assert.notEqual(edited.sha256,before.sha256)
}
async function deck(p,selection){
  await action(p,'check-deck').click()
  await p.waitForSelector('#download-json:visible')
  const pair=async stage=>compare(await download(p,p.locator('#download-json')),
    await download(p,p.locator('#download-html')),'deck',selection,stage)
  const first=await pair('initial')
  if(selection)await p.selectOption('#editor [name=forgiving]','false')
  else await p.selectOption('#editor [name=pace]','calm')
  await p.click('#edit')
  await p.locator('#edition').filter({hasText:'第 2 版'}).waitFor()
  const edited=await pair('selected')
  await p.click('#restore')
  await p.locator('#edition').filter({hasText:'第 3 版'}).waitFor()
  const restored=await pair('restored')
  assert.deepEqual([first.version,edited.version,restored.version],['v1','v2','v3'])
  assert.notEqual(edited.sha256,first.sha256)
  assert.equal(restored.sha256,first.sha256)
}

process.env.TMP=process.env.TEMP=fileURLToPath(new URL('.',import.meta.url))
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true})
try {
  for(const [engine,text,selection=null] of synthetic){
    const p=await browser.newPage()
    p.setDefaultTimeout(7000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('**/*',route=>{
      const url=new URL(route.request().url())
      if(url.origin!==origin){errors.push(url.origin);return route.abort()}
      if(url.pathname.startsWith('/covers/'))return route.fulfill({status:404})
      return route.continue()
    })
    try {
      await p.goto(origin+'/studio/')
      await p.fill('#idea',text)
      await action(p,'preview').click()
      if(selection){
        await p.locator('[data-do="choose-path"][data-key="'+selection+'"]').click()
      }
      if(engine==='deck')await deck(p,selection)
      else await standard(p,engine,selection)
    } finally {await p.context().close()}
  }
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({synthetic:true,matched:results.length,engine:browser.version()}))
} finally {await browser.close()}
