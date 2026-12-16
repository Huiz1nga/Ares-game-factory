// 本机合成演练。正例使用实际确认弹窗，原始设计单及 HTML 仅来自页面下载。
import {delivery} from './live-scope.mjs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtemp,readFile,readdir,rmdir,unlink} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {offerPartial} from '../index.mjs'

const origin='http://127.0.0.1:47361'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const fixture=JSON.parse(await readFile(join(root,'production/pipeline/examples/edition-partial.json')))
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const dir=await mkdtemp(fileURLToPath(new URL('./scope-',import.meta.url)))
process.env.TMP=process.env.TEMP=dir
const action=(p,key)=>p.locator('[data-do="'+key+'"]:visible').first()
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const errors=[]

function run(doc,target){
  const args=['production/pipeline/harness.mjs',target?'build':'edition','-','--atlas']
  if(target)args.push('--out',target)
  return spawnSync(process.execPath,args,{cwd:root,input:JSON.stringify(doc),encoding:'utf8',windowsHide:true,timeout:16000})
}
async function refuse(doc){
  const target=join(dir,'refused.html')
  for(const path of [undefined,target]){
    const cmd=run(doc,path)
    assert.equal(cmd.status,1,cmd.stderr)
    assert.equal(cmd.stdout,'')
    assert.ok(JSON.parse(cmd.stderr).error)
  }
  assert.ok(!(await readdir(dir)).includes('refused.html'))
}
async function download(p,key){
  const [file]=await Promise.all([p.waitForEvent('download'),action(p,key).click()])
  const bytes=await readFile(await file.path())
  const name=file.suggestedFilename()
  await file.delete()
  return {name,bytes}
}
async function enter(browser,text,phone=false){
  const p=await browser.newPage({isMobile:phone,hasTouch:phone,
    viewport:phone?{width:390,height:844}:{width:1440,height:980}})
  p.setDefaultTimeout(8500)
  p.on('pageerror',e=>errors.push(e.message))
  await p.route('**/*',r=>{
    const url=new URL(r.request().url())
    if(url.origin!==origin){errors.push(url.origin);return r.abort()}
    if(url.pathname.startsWith('/covers/'))return r.fulfill({status:404})
    return r.continue()
  })
  await p.goto(origin+'/studio/intake/')
  await p.fill('#idea',text)
  await action(p,'references').click()
  for(const {title,gameId,momentId,priority} of fixture.references){
    await p.fill('#query',title)
    const select='select[data-game="'+gameId+'"][data-moment="'+momentId+'"]'
    const candidate=p.locator('#results '+select)
    await candidate.waitFor({state:'attached'})
    if(!await candidate.isVisible())await p.locator('#results details:has('+select+') summary').click()
    await candidate.selectOption(priority)
  }
  await p.locator('dialog [data-do=close]').filter({hasText:'完成'}).click()
  await action(p,'next').click()
  await action(p,'next').click()
  await action(p,'send').click()
  await p.waitForSelector('.preview')
  return p
}
async function readOffer(p,text,conflict=false){
  const file=await download(p,'brief')
  assert.equal(file.name,'造场-仅需求.json')
  const brief=JSON.parse(file.bytes)
  assert.equal(brief.format,'zaochang/reference-brief/1')
  assert.equal(brief.intent,text)
  assert.deepEqual(brief.picks,fixture.picks)
  if(conflict){
    assert.ok(brief.prototype.conflicts.length)
    assert.equal(brief.prototype.engine,null)
    assert.equal(await action(p,'play').count(),0)
    assert.equal(await action(p,'accept-scope').count(),0)
  }else assert.deepEqual(brief.prototype.gaps,fixture.prototype.gaps)
  assert.ok(!Object.hasOwn(brief,'partial'),'本次检查要求先下载未确认的完整参考设计单')
  const result=await p.evaluate(async doc=>{
    const {offerPartial}=await import('/studio/scope/index.mjs')
    const before=JSON.stringify(doc)
    const offer=offerPartial(doc)
    return {offer,unchanged:before===JSON.stringify(doc)}
  },brief)
  assert.equal(result.unchanged,true)
  assert.deepEqual(result.offer,offerPartial(brief))
  return {brief,offer:result.offer}
}
let browser
try{
  browser=await chromium.launch({headless:true,channel:process.env.CHANNEL||'msedge',args:['--disable-background-networking']})
  const results=[]
  for(const phone of [true,false]){
    const p=await enter(browser,fixture.intent,phone)
    results.push(await delivery(browser,p,{fixture,action,dir,run,refuse,hash,download,phone}))
    await p.context().close()
  }
  assert.deepEqual(results[0],results[1])
  for(const [text,conflict] of [['收集五颗晶石再解锁隐藏房间。',false],[fixture.intent+'必须水墨。',true]]){
    const q=await enter(browser,text)
    const {brief,offer}=await readOffer(q,text,conflict)
    assert.equal(offer,null)
    await refuse(brief)
    await refuse({...brief,partial:fixture.partial})
    await q.context().close()
    console.log((conflict?'必须霓虹与必须水墨冲突':'隐藏文字缺口')+' · 只存需求，原单与伪造确认均无法核验或复建')
  }
  assert.deepEqual(errors,[])
  console.log('隔离合成测试通过 · Edge '+browser.version())
}finally{
  await browser?.close()
  for(const name of await readdir(dir))await unlink(join(dir,name))
  await rmdir(dir)
}
