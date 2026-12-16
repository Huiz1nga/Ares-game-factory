// Internal rehearsals only. Only a temporary, isolated browser context is used.
import {createRequire} from 'node:module'
import {execFileSync} from 'node:child_process'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {mail,either,blocked,short} from '../studio/intake/tests/choice-cases.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const home=process.env.ZAOCHANG_ORIGIN||'http://127.0.0.1:47361'
const folder=resolve('.local/phase4/author')
await mkdir(folder,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
const result={synthetic:true,cases:{},errors:[]}
const cmd=(page,name,key='')=>page.locator('[data-do="'+name+'"]'+(key?'[data-key="'+key+'"]':'')+':visible').first().click()
const watch=p=>{
 p.setDefaultTimeout(6500)
 p.on('pageerror',err=>result.errors.push(err.message))
 return p
}
const shot=async (page,name)=>page.screenshot({path:folder+'/'+name+'.jpg',quality:88,fullPage:true})
const read=async(p,s)=>p.locator(s).first().innerText()
const hash=data=>createHash('sha256').update(data).digest('hex')
async function begin(context,text){
 const p=watch(await context.newPage())
 await p.goto(home+'/studio/intake/')
 await p.fill('#idea',text)
 await cmd(p,'next');await cmd(p,'next')
 await cmd(p,'send')
 await p.waitForSelector('.preview')
 assert((await read(p,'.quote')).includes(text))
 return p
}
async function file(p,s,name){
 const [download]=await Promise.all([p.waitForEvent('download'),p.locator(s).first().click()])
 const path=folder+'/'+name
 await download.saveAs(path)
 return path
}
async function edition(p,id){
 const path=await file(p,'#download-json',id+'.json')
 const html=await file(p,'#download-html',id+'.html')
 const r=JSON.parse(execFileSync(process.execPath,['production/pipeline/harness.mjs','edition',path,'--atlas'],{encoding:'utf8'}))
 assert.equal(r.status,'ready')
 const bytes=await readFile(html)
 assert.equal(hash(bytes),r.standalone.sha256)
 const doc=JSON.parse(await readFile(path,'utf8'))
 assert(!bytes.toString().includes(doc.original.text))
 assert.deepEqual(r.config.params,doc.version.params)
 assert(!r.humanEvidence)
 return {id:doc.version.id,params:r.config.params,choice:r.choice,sha256:r.standalone.sha256,history:doc.version.history.length}
}
async function steps(p,actions){
 for(const a of actions.split(' '))await p.locator('[data-act="'+a+'"]:visible').first().click()
}
async function play(p,name,edited){
 const first=name==='mail'
 await p.waitForSelector('.zd-hud')
 await steps(p,'far card3 send')
 if(!first)await steps(p,'pick1 far card3 send')
 const lost=await p.locator('.zd-end').isVisible()
 assert.equal(lost,first?!edited:edited,name+' unexpected end state '+await read(p,'.zd-panel'))
 if(lost){
  assert.match(await read(p,'.zd-end'),/燃料不足/)
  await steps(p,'reset near card1 send')
  assert.match(await read(p,'.zd-hud'),/投递 1\//)
  return '燃料不足，结束。重开后近岸投递成功'
 }
 assert.match(await read(p,'.zd-hud'),/投递 1\/.*燃料 0/s)
 if(first)return '标准风力，跨岭首单成功，剩余燃料 0'
 await steps(p,'far card1 send pick1 near card2 send')
 assert.match(await read(p,'.zd-end'),/全部送达/)
 return (await read(p,'.zd-end')).split('\n').slice(0,3).join(' ')
}
async function offline(name,i){
 const context=await browser.newContext({offline:true})
 const page=watch(await context.newPage())
 const outside=[]
 page.on('request',r=>{if(!r.url().startsWith('file:'))outside.push(r.url())})
 await page.goto(pathToFileURL(folder+'/'+name+i+'.html').href)
 const summary=await play(page,name,i===2)
 await page.reload()
 assert.match(await read(page,'.zd-hud'),/投递 0\//)
 assert.deepEqual(outside,[])
 await context.close()
 return summary
}
async function author(name,text){
 const phone=name==='either'
 const context=await browser.newContext(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1440,height:900}})
 const p=await begin(context,text)
 const row=result.cases[name]={text}
 if(phone){
  assert.equal(await p.locator('[data-do="choose-path"]').count(),2)
  assert.equal(await p.locator('[data-do="play"],[data-do="check-deck"]').count(),0)
  await shot(p,'two-options')
  await cmd(p,'choose-path','deck')
 }
 await cmd(p,'check-deck')
 await p.waitForSelector('#delivery:visible')
 assert.equal(await read(p,'#original'),text)
 await shot(p,name+'-start')
 row.initial=await edition(p,name+1)
 assert.deepEqual(row.initial.params,phone?{target:3,palette:'mint',pace:'calm',forgiving:true}:{target:5,palette:'ink',pace:'brisk',forgiving:false})
 row.v1=await play(p,name,false)
 await p.selectOption(phone?'select[name="forgiving"]':'select[name="pace"]',phone?'false':'calm')
 await p.click('#edit')
 await p.waitForSelector('#edition:text("第 2 版")')
 row.edit=await edition(p,name+2)
 assert.notEqual(row.edit.sha256,row.initial.sha256)
 await p.click('#save')
 await p.waitForSelector('#save-state:text("已保存")')
 await p.reload()
 await p.waitForSelector('#edition:text("第 2 版")')
 await p.close()
 const next=watch(await context.newPage())
 await next.goto(home+'/studio/')
 await cmd(next,'shelf')
 await cmd(next,'open-deck')
 await next.waitForSelector('#edition:text("第 2 版")')
 row.reopened=await play(next,name,true)
 await next.click('#restore')
 await next.waitForSelector('#edition:text("第 3 版")')
 row.restored=await edition(next,name+3)
 assert.equal(row.initial.sha256,row.restored.sha256)
 row.afterRestore=await play(next,name,false)
 await context.close()
 row.offline=[]
 for(const i of [1,2,3])row.offline.push(await offline(name,i))
 console.log(name,JSON.stringify(row.offline))
}
try{
 for(const [name,text] of Object.entries({mail,either}))await author(name,text)
 for(const [name,text] of Object.entries({blocked,short,route:either})){
  const ctx=await browser.newContext(),p=await begin(ctx,text)
  if(name==='route'){
   await cmd(p,'choose-path','route')
   const doc=await file(p,'[data-do="brief"]','route.json')
   const checked=JSON.parse(execFileSync(process.execPath,['production/pipeline/harness.mjs','edition',doc,'--atlas'],{encoding:'utf8'}))
   assert.equal(checked.config.engine,'route')
   await cmd(p,'play')
   await p.waitForSelector('.zcp-score')
   result.cases.route=checked.config
  }else{
   assert.equal(await p.locator('[data-do="check-deck"]').count(),Number(name==='short'))
   assert.equal(await p.locator('[data-do="play"]').count(),0)
   if(name==='blocked')assert.match(await read(p,'.alarm'),/联机/)
   result.cases[name]='未误发其他玩法'
  }
  await ctx.close()
 }
 assert.deepEqual(result.errors,[])
 result.passed=true
} catch(err){
 for(const ctx of browser.contexts())for(const p of ctx.pages()){
  console.error(p.url(),(await p.locator('body').innerText()).slice(0,340))
  await shot(p,'issue')
 }
 throw err
}finally{
 await browser.close()
 await writeFile(folder+'/result.json',JSON.stringify(result,null,2)+'\n')
}
