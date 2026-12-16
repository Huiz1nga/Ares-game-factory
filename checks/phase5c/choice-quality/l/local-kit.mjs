// Contract exercise only. file: document and offline browser, JS/CSS resolved from
// project sources in memory by this isolated test, without a listener or a bundle.
import {createRequire} from 'node:module'
import {mkdirSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {path,save,versions} from './catalog.mjs'
import assert from 'node:assert/strict'

const temp=fileURLToPath(path('../../../../.local/choice-quality/l/'))
mkdirSync(temp,{recursive:true})
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking','--disable-sync','--no-first-run'],downloadsPath:temp})
const ctx=await browser.newContext({offline:true,acceptDownloads:true,serviceWorkers:'block'})
const root=path('../../../../'),app=new URL('studio/forge/',root)
const info={versions:versions(),requests:0,blocked:[],errors:[]}
const host='https://offline.invalid'
await ctx.route('**/*',async r=>{
  const u=new URL(r.request().url())
  if(['file:','blob:','data:'].includes(u.protocol))return r.continue()
  if(u.origin!==host||!/^\/(studio|library|fusion|production)\/[a-zA-Z0-9._/-]+\.(mjs|css)$/.test(u.pathname)){
    info.blocked.push(u.pathname);return r.abort()
  }
  info.requests++
  const file=new URL(u.pathname.slice(1),root)
  if(!file.href.startsWith(root.href))throw Error('invalid source path')
  await r.fulfill({body:readFileSync(file),contentType:u.pathname.endsWith('css')?'text/css':'text/javascript',headers:{'access-control-allow-origin':'*'}})
})
try{
  const p=await ctx.newPage()
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>info.errors.push(e.message))
  await p.goto(path('catalog.json').href)
  await p.evaluate(()=>{globalThis.__ZC_OFFLINE__={review:{records:[]},gallery:false,read:async url=>(await fetch(url)).text()}})
  const body=readFileSync(new URL('index.html',app),'utf8').replace('<head>','<head><base href="'+host+'/studio/forge/">')
  await p.setContent(body)
  await p.locator('#player canvas').waitFor()
  await p.locator('#json:enabled').waitFor()
  await p.locator('#guide').click()
  await p.locator('#query').fill('山野探路')
  const choices=await p.locator('#list [data-choice]').evaluateAll(bs=>bs.map(x=>x.dataset.feature))
  assert.ok(choices.length&&choices.every(x=>x.startsWith('traverse.')))
  assert.equal(await p.locator('#list img').count(),0)
  await p.locator('#list [data-choice]').first().click()
  await p.locator('#list [data-choice]').first().click()
  await p.locator('#list [data-choice]').first().click()
  const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('#json').click()])
  const recipe=JSON.parse(readFileSync(await dl.path(),'utf8'))
  info.applied=recipe.applied
  info.storageKeys=await p.evaluate(()=>Object.keys(localStorage))
  assert.equal(recipe.applied.engine,'traverse')
  assert.ok(info.storageKeys.includes('zaochang.offline.v1.forge'))
  assert.ok(!info.storageKeys.includes('zaochang.studio.v1.forge'))
  assert.deepEqual(info.errors,[])
  assert.deepEqual(info.blocked,[])
}finally{
  save('local-kit',info)
  console.log(info.requests,info.applied,info.errors.slice(0,2),info.blocked.slice(0,2))
  await browser.close()
}
