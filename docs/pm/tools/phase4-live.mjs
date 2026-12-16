// 本机审查。只输出 JSON，不与任何个人浏览器共享状态，不写封存。
// node docs/pm/tools/phase4-live.mjs [--choice]
import {spawnSync,execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtemp, realpath, rm, readFile, mkdir} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {basename,dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
const tools=await realpath(dirname(fileURLToPath(import.meta.url)))
const root=resolve(tools,'../../..')
const {chromium}=createRequire(import.meta.url)(process.env.PW||join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))
const origin='http://127.0.0.1:47361', studio=origin+'/studio/'
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const oldBytes=await readFile(join(tools,'delivery-54ec55a.json'))
const old=JSON.parse(oldBytes)
assert(old.synthetic && old.syntheticShelf.rows.length===3 && old.commit.startsWith('54ec55a'))
const {key,rows}=old.syntheticShelf
const choice=process.argv.includes('--choice')
const out={synthetic:true,started:new Date().toISOString(),origin,mode:choice?'choice':'migration',node:process.version,
  head:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),workingTree:true,
  input:{baseline:old.commit,sha256:hash(oldBytes),shelf:key},samples:{},issues:[],failedRequests:[],blocked:[]}
async function files(){
  const entries=['studio/studio.mjs','studio/model.mjs','production/choice.mjs','production/pipeline/edition.mjs',
    'production/pipeline/harness.mjs','lab/export.mjs','production/deck/page.mjs','production/deck/compiler.mjs','production/deck/api.mjs']
  return Object.fromEntries(await Promise.all(entries.map(async f=>[f,await readFile(join(root,f)).then(hash,()=>null)])))
}
const tmp=await mkdtemp(join(tools,'phase4-temp-'))
let browser
async function page({offline=false,shelf=false,width=1400}={}){
  const storageState=shelf?{cookies:[],origins:[{origin,localStorage:[{name:key,value:JSON.stringify(rows)}]}]}:undefined
  const c=await browser.newContext({storageState,offline,serviceWorkers:'block',viewport:{width,height:width<600?844:980}})
  c.setDefaultTimeout(5700)
  await c.route('**/*',async route=>{
    const u=new URL(route.request().url()),verb=route.request().method()
    if(offline&&u.protocol==='file:')return route.continue()
    const localGet=verb==='GET'&&(!u.pathname.startsWith('/covers/')||u.pathname==='/covers/index.json')
    if(!offline&&u.origin===origin&&(localGet||(verb==='POST'&&u.pathname==='/api/deck')))return route.continue()
    out.blocked.push([verb,u.protocol,u.pathname.slice(0,96)])
    return route.abort()
  })
  const p=await c.newPage()
  p.on('pageerror',e=>out.issues.push(e.message.slice(0,220)))
  p.on('response',r=>{if(r.status()>=400)out.failedRequests.push([r.status(),new URL(r.url()).pathname])})
  return p
}
async function test(id,settings,call) {
  const p=await page(settings)
  const r=out.samples[id]={}
  try {await call(p,r)}catch(e) {
    out.issues.push({id,error:e.message.replace(/\u001b\[[0-9;]*m/g,'').slice(0,310),screen:(await p.locator('body').innerText().catch(()=>'' )).slice(0,500)})
  }finally{await p.context().close()}
}
const doBtn=(p,k)=>p.locator('[data-do="'+k+'"]:visible').first()
const act=(p,k)=>doBtn(p,k).click()
const score=p=>p.locator('.zcp-score').innerText()
const game=(p,k)=>p.locator('[data-zc-action="'+k+'"]:visible').first().click()
const action={grid:['up','up'],garden:['berry','pear','ship'],route:['left']}
const set7=async p=>{
  await p.locator('[data-do="tune"][data-field="target"]').filter({hasText:'7'}).click()
  await act(p,'apply')
}
async function interact(p,id){
  const initial=await score(p)
  for(const k of action[id])await game(p,k)
  await p.locator('.zcp-score').filter({hasText:'1 /'}).waitFor({timeout:13000})
  const earned=await score(p)
  await game(p,'reset')
  return {initial,actions:action[id],earned,reset:await score(p)}
}
async function openStudio(p){
  await p.goto(studio)
  await p.locator('#idea').waitFor()
}
async function input(p,text){
  await openStudio(p)
  await p.locator('#idea').fill(text)
  await act(p,'preview')
  await p.locator('.preview').waitFor()
}
async function get(p,button,name){
  const [download]=await Promise.all([p.waitForEvent('download'),act(p,button)])
  const folder=join(tmp,name)
  await mkdir(folder)
  const file=join(folder,download.suggestedFilename())
  assert.equal(dirname(file),folder)
  await download.saveAs(file)
  const bytes=await readFile(file)
  return {file,bytes,info:{name:basename(file),bytes:bytes.length,sha256:hash(bytes)}}
}
// edition 只读取设计单，不调用 run / serve，也不读取档案目录。
function edition(file,checks){
  const res=spawnSync(process.execPath,['production/pipeline/harness.mjs','edition',file??'-','--atlas'],
    {cwd:root,encoding:'utf8',input:file?undefined:JSON.stringify(checks),timeout:16000,windowsHide:true})
  if(res.status!==0)return {exit:res.status,error:(res.stderr||res.error?.message||'').trim().slice(0,285)}
  const {operation,mode,status,format,source,humanEvidence,kind,choice,initialParams,config,standalone,proof,sha256,version}=JSON.parse(res.stdout)
  return {exit:0,operation,mode,status,format,source,humanEvidence,kind,choice,initialParams,config,version,
    win:proof?.win?.final,losses:proof?.losses?.map(t=>t.final),sha256,standalone}
}
async function design(p,name){
  const {file,info,bytes}=await get(p,'brief',name)
  return {...info,doc:JSON.parse(bytes),cli:edition(file)}
}
async function portable(p,id,name,exercise=true){
  const {file,info}=await get(p,'download',name)
  if(!exercise)return info
  const f=await page({offline:true})
  try {
    await f.goto(pathToFileURL(file).href)
    return {...info,offline:!await f.evaluate(()=>navigator.onLine),...await interact(f,id)}
  }finally{await f.context().close()}
}
function compare(d,html){
  return {sameBytes:d.cli.standalone?.bytes===html.bytes,sameHash:d.cli.standalone?.sha256===html.sha256,
    sameConfig:same(d.doc.prototype?.params,d.cli.config?.params)&&d.doc.prototype?.engine===d.cli.config?.engine}
}
async function migration(p,r,id) {
  const row=rows.find(x=>x.data.engine===id)
  r.text=row.data.text
  await openStudio(p)
  await act(p,'shelf')
  r.visibleSaves=await p.locator('[data-do="restore"]:visible').count()
  await p.locator('[data-do="restore"]').filter({hasText:r.text}).click()
  r.preview=await p.locator('.preview').innerText()
  r.v2=await design(p,id+'-legacy2')
  await act(p,'play')
  r.opened=await score(p)
  r.v2.html=await portable(p,id,id+'-offline')
  r.v2.check=compare(r.v2,r.v2.html)
  await act(p,'versions')
  r.history=await p.locator('[data-do="version"]').allInnerTexts()
  await p.locator('[data-do="version"][data-i="0"]').click()
  r.v1Score=await score(p)
  const first=await portable(p,id,id+'-first',false)
  await act(p,'preview')
  r.v1=await design(p,id+'-legacy1')
  r.v1.html=first
  r.v1.check=compare(r.v1,first)
  await act(p,'play')
  await act(p,'versions')
  await p.locator('[data-do="version"][data-i="1"]').click()
  r.roundTrip=await score(p)
  await p.reload()
  r.afterReload=await score(p)
  r.sourceUnchanged=(await p.context().storageState()).origins.find(o=>o.origin===origin)?.localStorage.find(s=>s.name===key)?.value===JSON.stringify(rows)
  const reference=old.samples[id]
  r.matchesLegacy={v1:reference.v1.html.sha256===first.sha256,v2:reference.v2.html.sha256===r.v2.html.sha256}
}
async function create(p,r,id) {
  r.text=old.samples[id].text
  await input(p,r.text)
  await act(p,'play')
  r.original=await score(p)
  await set7(p)
  r.applied=await score(p)
  const html=await portable(p,id,id+'-active',false)
  await act(p,'preview')
  r.chosen=await design(p,id+'-fresh')
  r.html=html
  r.check=compare(r.chosen,html)
  r.sameAsMigrated=out.samples['legacy-'+id]?.v2?.html?.sha256===html.sha256
  if(id==='grid') {
    const invalid=structuredClone(r.chosen.doc)
    invalid.prototype.params.target=9
    r.outOfRange=edition(null,invalid)
    invalid.prototype.params.target=5
    r.otherLegal=edition(null,invalid)
  }
}

try {
  out.files=await files()
  browser=await chromium.launch({channel:'msedge',headless:true,downloadsPath:tmp,args:['--disable-background-networking']})
  out.browser=browser.version()
  if(choice){
    const {choices}=await import('./phase4-choice.mjs')
    await choices({test,studio,input,doBtn,act,design,edition,interact,score,portable,compare})
  } else {
    for(const id of Object.keys(action))await test('legacy-'+id,{shelf:true},(p,r)=>migration(p,r,id))
    for(const id of Object.keys(action))await test('fresh-'+id,{},(p,r)=>create(p,r,id))
  }
  const end=await files()
  out.changed=Object.keys(end).filter(k=>end[k]!==out.files[k]).map(k=>[k,end[k]])
  out.finished=new Date().toISOString()
  console.log(JSON.stringify(out,null,2))
  if(out.issues.length)process.exitCode=1
} finally {
  await browser?.close()
  const path=await realpath(tmp)
  assert.equal(dirname(path),tools)
  assert.match(basename(path),/^phase4-temp-[\w-]+$/)
  await rm(path,{recursive:true,maxRetries:3})
}
