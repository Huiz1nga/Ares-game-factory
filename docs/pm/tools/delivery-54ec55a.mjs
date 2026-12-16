// 只复核已封存版本。命令不读取当前网页、个人存储或其他组的工作区。
// node docs/pm/tools/delivery-54ec55a.mjs [--short]，结果只写至标准输出。
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdir, mkdtemp, realpath, rm, readFile, writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {basename, dirname, extname, join, resolve} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const tools = await realpath(dirname(fileURLToPath(import.meta.url)))
const root = resolve(tools,'../../..')
const commit = '54ec55a9ac098b34d020e832cec9a78c8efe1148'
const require = createRequire(import.meta.url)
const {chromium} = require(process.env.PW || join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))
const git = (args,input) => execFileSync('git',args,{cwd:root,input,maxBuffer:32*1024*1024,windowsHide:true})
assert.equal(git(['rev-parse',commit+'^{commit}']).toString().trim(),commit)
const tmp = await mkdtemp(join(tools,'.review-03-'))
const origin = 'http://127.0.0.1:47855'
const shelfKey = 'zaochang.studio.v1.shelf'
const evidence = {commit, synthetic:true, engine:'Edge', node:process.version,
  basis:'Intercepted loopback requests, git blobs only. Empty cover map. Temporary, isolated downloads and CLI archives. No real authors.',
  samples:{},errors:[],blocked:[]}
const hash = data => createHash('sha256').update(data).digest('hex')
async function extract() {
  const files = git(['ls-tree','-r','--name-only',commit,'--','studio','library','fusion','production','lab','media']).toString().split('\n')
    .filter(p=>/^(?:(?:studio(?:\/intake)?|library|fusion(?:\/planner)?|production(?:\/deck|\/pipeline)?)\/[\w-]+\.(?:mjs|html|css)|lab\/(?:reference|export)\.mjs|media\/[\w-]+\.webp)$/.test(p))
  const blobs = git(['cat-file','--batch'],files.map(f=>commit+':'+f+'\n').join(''))
  let i=0
  for(const file of files) {
    const eol = blobs.indexOf(10,i)
    const [id,type,n]=blobs.toString('ascii',i,eol).split(' ')
    assert.equal(type,'blob',id)
    const dest = join(tmp,file)
    await mkdir(dirname(dest),{recursive:true})
    await writeFile(dest,blobs.subarray(eol+1,eol+1+Number(n)))
    i=eol+Number(n)+2
  }
  return new Set(files)
}
let browser, files
async function session(offline=false, state) {
  const context=await browser.newContext({offline,storageState:state,serviceWorkers:'block',viewport:{width:1400,height:980}})
  context.setDefaultTimeout(5000)
  await context.route('**/*',async route=>{
    const url = new URL(route.request().url())
    if(offline && url.protocol==='file:') return route.continue()
    if(!offline && url.origin===origin){
      if(url.pathname==='/covers/index.json') return route.fulfill({json:{}})
      const file=url.pathname.slice(1)+(url.pathname.endsWith('/')?'index.html':'')
      if(files.has(file)) return route.fulfill({path:join(tmp,file),contentType:({'.mjs':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.webp':'image/webp'})[extname(file)]})
    }
    evidence.blocked.push(url.protocol+' '+url.pathname.slice(0,96))
    await route.abort()
  })
  const p=await context.newPage()
  p.on('pageerror',e=>evidence.errors.push(e.message.slice(0,180)))
  return p
}
const act=(p,action)=>p.locator('[data-do="'+action+'"]:visible').first().click()
const game=(p,key)=>p.locator('[data-zc-action="'+key+'"]:visible').first().click()
const score=p=>p.locator('.zcp-score').innerText()
const visible=(p,sel)=>p.locator(sel).isVisible()
async function preview(p,text){
  await p.goto(origin+'/studio/')
  await p.locator('#idea').fill(text)
  await act(p,'preview')
  await p.locator('[data-do="brief"]').first().waitFor()
}
async function saveDownload(p,action,file){
  const [dl]=await Promise.all([p.waitForEvent('download'),act(p,action)])
  const path=join(tmp,file)
  await dl.saveAs(path)
  const data=await readFile(path)
  return {path,data,info:{suggested:dl.suggestedFilename(),sha256:hash(data),bytes:data.length}}
}
function cli(args,input) {
  const raw=execFileSync(process.execPath,['production/pipeline/harness.mjs',...args,'--atlas'],{
    cwd:tmp,input,encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','pipe']})
  return JSON.parse(raw)
}
async function traceBrief(p,id) {
  const {data,info}=await saveDownload(p,'brief',id+'.json')
  const b=JSON.parse(data)
  const result={...info,format:b.format,intent:b.intent,picks:b.picks,prototype:b.prototype}
  const run=cli(['run','-','--name',id],data)
  const verify=cli(['verify',id,'--seal',run.seal])
  const [item]=run.items
  const report=JSON.parse(await readFile(join(tmp,run.record,'report.json'),'utf8')).items[0]
  return {...result,cli:{...item,variant:report.edit?.variant?.config,verified:verify.seal===run.seal && !verify.compilerChanged && JSON.stringify(verify.items)===JSON.stringify(run.items)}}
}
const steps = {route:['left'],grid:['up','up'],garden:['berry','pear','ship']}
async function play(p,id){
  const before=await score(p)
  for(const key of steps[id])await game(p,key)
  await p.locator('.zcp-score').filter({hasText:'1 /'}).waitFor({timeout:12000})
  const after=await score(p)
  await game(p,'reset')
  return {before,actions:steps[id],after,reset:await score(p)}
}
async function portable(p,id,v,text) {
  const {data,info,path}=await saveDownload(p,'download',id+v+'.html')
  const fresh=await session(true)
  try {
    await fresh.goto(pathToFileURL(path).href)
    return {...info,hasOriginalText:data.includes(Buffer.from(text)),offline:!await fresh.evaluate(()=>navigator.onLine),...await play(fresh,id)}
  } finally {await fresh.context().close()}
}
async function original(p,id,r) {
  await preview(p,r.text)
  r.v1=await traceBrief(p,id+'1')
  await act(p,'play')
  r.studio=await play(p,id)
  r.v1.html=await portable(p,id,'1',r.text)
  const target=7
  await p.locator('[data-do="tune"][data-field="target"]').filter({hasText:String(target)}).click()
  await act(p,'apply')
  r.changed=await score(p)
  await act(p,'save')
  r.v2={html:await portable(p,id,'2',r.text)}
  await act(p,'preview')
  Object.assign(r.v2,await traceBrief(p,id+'2'))
  await act(p,'play')
  await act(p,'versions')
  await p.locator('[data-do="version"][data-i="0"]').click()
  r.restored=await score(p)
  r.restoredSha256=(await saveDownload(p,'download',id+'r.html')).info.sha256
}
async function oldShelf(state,id,r){
  const p=await session(false,state)
  try {
    await p.goto(origin+'/studio/')
    await p.locator('#idea').waitFor()
    await act(p,'shelf')
    await p.locator('[data-do="restore"]').filter({hasText:r.text}).click()
    await act(p,'play')
    const saved=await score(p)
    await act(p,'versions')
    const versions=await p.locator('[data-do="version"]').count()
    await p.locator('[data-do="version"][data-i="0"]').click()
    r.reopened={saved,versions,v1:await score(p)}
  } finally {await p.context().close()}
}
async function deck(p,id,r) {
  await preview(p,r.text)
  r.commonPlay=await visible(p,'[data-do="play"]')
  r.design=await traceBrief(p,id)
  await act(p,'check-deck')
  await p.locator('#decision:visible').waitFor()
  r.standalone={status:await p.locator('#handoff').getAttribute('data-status'),
    original:await p.locator('#original').innerText(),decision:await p.locator('#decision').innerText(),
    reason:await p.locator('#reason').innerText(),board:await visible(p,'.board'),
    deliveryButtons:await p.getByRole('button',{name:/保存作品|下载|版本记录|导出/}).count(),
    downloadLinks:await p.locator('a[download]').count()}
  if(r.standalone.status==='ready'){
    r.v1=await p.locator('#goal').innerText()
    if(id==='deck'){
      const sequence=['跨岭','出牌候选急件袋','出发','选入云鲸帆','跨岭','出牌候选云鲸帆','出发','选入满载桶','近岸','出牌候选果香包','出发']
      for(const name of sequence) await p.getByRole('button',{name:new RegExp(name)}).first().click()
      r.play={sequence,end:await p.locator('.zd-end').innerText()}
      const edit=async()=>{
        await p.locator('select[name="target"]').selectOption('5')
        await p.locator('#edit').click()
        return p.locator('#goal').innerText()
      }
      r.v2=await edit()
      await p.locator('#restore').click()
      r.restored=await p.locator('#goal').innerText()
      r.beforeReload=await edit()
      await p.reload()
      await p.locator('#decision:visible').waitFor()
      r.afterReload=await p.locator('#goal').innerText()
    }
  }
  await p.locator('#studio').click()
  r.back=await p.locator('#idea').inputValue()
}
async function check(id,fn){
  try {await fn()} catch(e) {
    const error=[id,e.message.slice(0,280),e.stderr?.toString().slice(0,300),e.stack?.split('\n').find(s=>s.includes('delivery-54ec55a.mjs'))]
    evidence.errors.push(error)
    console.error(error)
  }
}
try {
  files=await extract()
  browser=await chromium.launch({channel:'msedge',headless:true,downloadsPath:tmp,args:['--disable-background-networking']})
  evidence.browser=browser.version()
  const p=await session()
  if(process.argv.includes('--short')) {
    await check('short',async()=>{
      const r=evidence.samples.short={text:'组牌，送3单。'}
      await preview(p,r.text)
      r.preview=await p.locator('.preview').innerText()
      r.option=await p.locator('[data-do="play"]').innerText()
      await act(p,'play')
      r.game=await p.locator('.playing h1').innerText()
      r.html=await portable(p,'garden','-partial',r.text)
    })
  } else {
  const old={
    grid:'走方格，收集三颗晶石。',
    garden:'按订单采摘水果，手动发货，完成5笔订单。',
    route:'选航线，控制速度，穿过3个光环。'
  }
  const actions={
    deck:'组牌，选路线，送3单，暮色，允许重选。',
    short:'组牌，送3单。',
    mixed:'我想选航道，控制速度。也想组牌，选路线，送3单。',
    unsupported:'组牌，送3单，必须和朋友联机一起玩。'
  }
  for(const [id,text] of Object.entries(old)){
    const r=evidence.samples[id]={text}
    await check(id,()=>original(p,id,r))
  }
  const state=await p.context().storageState()
  const shelf=state.origins.find(s=>s.origin===origin)?.localStorage.find(k=>k.name===shelfKey)
  if(shelf){
    evidence.syntheticShelf={key:shelfKey,rows:JSON.parse(shelf.value)}
    const onlyShelf={cookies:[],origins:[{origin,localStorage:[shelf]}]}
    for(const id of Object.keys(old))await check('shelf-'+id,()=>oldShelf(onlyShelf,id,evidence.samples[id]))
  }
  for(const [id,text] of Object.entries(actions)){
    const r=evidence.samples[id]={text}
    await check(id,()=>deck(p,id,r))
  }
  await check('intake',async()=>{
    const intake=await session()
    try{
      await intake.goto(origin+'/studio/intake/')
      await intake.locator('#idea').fill(actions.deck)
      await act(intake,'next')
      await act(intake,'next')
      const summary=evidence.intake={text:actions.deck,review:await intake.locator('#stage').innerText()}
      await act(intake,'send')
      await intake.locator('[data-do="brief"]').first().waitFor()
      summary.deckChoice=await visible(intake,'[data-do="check-deck"]')
      summary.commonPlay=await visible(intake,'[data-do="play"]')
      if(summary.deckChoice) {
        await act(intake,'check-deck')
        await intake.locator('#decision:visible').waitFor()
        summary.status=await intake.locator('#handoff').getAttribute('data-status')
        summary.original=await intake.locator('#original').innerText()
      }
    } finally {await intake.context().close()}
  })
  }
  await p.context().close()
  if(evidence.errors.length) process.exitCode=1
  console.log(JSON.stringify(evidence,null,2))
} finally {
  await browser?.close()
  const path=await realpath(tmp)
  assert.equal(dirname(path),tools)
  assert.match(basename(path),/^\.review-03-[\w-]+$/)
  await rm(path,{recursive:true,maxRetries:3})
}
