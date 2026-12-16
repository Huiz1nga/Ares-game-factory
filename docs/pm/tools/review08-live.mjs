// Local, synthetic acceptance only. No production archive, external requests or real profile.
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {spawnSync,execFileSync} from 'node:child_process'
import {mkdtemp,mkdir,readFile,writeFile,rm,realpath} from 'node:fs/promises'
import {basename,dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
const dir=await realpath(dirname(fileURLToPath(import.meta.url)))
const root=resolve(dir,'../../..')
const {chromium}=createRequire(import.meta.url)(process.env.PW||join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))
const prefix=process.env.PM08_LABEL||'review08'
assert(/^review08[-a-z0-9]*$/.test(prefix))
const host='http://127.0.0.1:47361'
const digest=b=>createHash('sha256').update(b).digest('hex')
const stamp=()=>new Date().toISOString()
const git=(...args)=>execFileSync('git',args,{cwd:root,windowsHide:true,maxBuffer:4e6})
const modules=['studio/mixer/index.mjs','studio/mixer/selection.mjs','studio/index.html','production/index.mjs','production/ui.mjs','production/rules.mjs','library/transfer.mjs','library/support.mjs','studio/intake/intake.css','studio/studio.css','library/database.mjs','library/facets.mjs','library/explore.mjs','lab/index.html','studio/intake/references.mjs','fusion/planner/effects.mjs','fusion/planner/decision.mjs','studio/intake/guide.mjs','studio/intake/intake.mjs','studio/studio.mjs','studio/model.mjs','production/choice.mjs','production/deck/api.mjs','production/deck/page.mjs','production/deck/compiler.mjs','production/deck/workspace.mjs','production/pipeline/edition.mjs','production/pipeline/build.mjs','lab/export.mjs','fusion/planner/editor.mjs','fusion/planner/planner.mjs','fusion/core.mjs','library/capabilities/page.mjs','library/capabilities/index.mjs','library/capabilities/browse.mjs']
async function fingerprints(){
  return Object.fromEntries(await Promise.all(modules.map(async f=>[f,await readFile(join(root,f)).then(digest,()=>null)])))
}
const report={synthetic:true,host,start:stamp(),node:process.version,head:git('rev-parse','HEAD').toString().trim(),results:{},responses:{},errors:[],blockedCoverImages:0}
report.before=await fingerprints()
const folder=await mkdtemp(join(dir,'review08-tmp-'))
process.env.TEMP=process.env.TMP=folder
const reads=[]
let browser
async function create(offline=false,mobile=false){
  const c=await browser.newContext({offline,serviceWorkers:'block',viewport:mobile?{width:390,height:844}:{width:1440,height:980},hasTouch:mobile,isMobile:mobile})
  c.setDefaultTimeout(5100)
  await c.route('**/*',r=>{
    const u=new URL(r.request().url()),verb=r.request().method()
    if(offline && u.protocol==='file:')return r.continue()
    if(!offline && u.origin===host && (verb==='GET'||(verb==='POST'&&u.pathname==='/api/deck'))){
      if(u.pathname.startsWith('/covers/')&&u.pathname!=='/covers/index.json'){report.blockedCoverImages++;return r.abort()}
      return r.continue()
    }
    report.errors.push('unexpected request '+u.protocol+' '+u.pathname.slice(0,80))
    return r.abort()
  })
  const p=await c.newPage()
  await p.addInitScript(()=>{window.pm08=[];document.addEventListener('zc:state',e=>{
    const {type,action,state:{engine,params,score,target,status,retries,steps,slowMs,limitMs}}=e.detail
    window.pm08.push({type,action,engine,params,score,target,status,retries,steps,slowMs,limitMs})
  })})
  p.on('pageerror',e=>report.errors.push(e.message.slice(0,200)))
  p.on('response',resp=>{
    if(offline)return
    const path=new URL(resp.url()).pathname.slice(1),time=stamp()
    if(resp.status()>=400)report.errors.push({path,status:resp.status()})
    if(modules.includes(path))reads.push(resp.body().then(b=>{
      const hash=digest(b)
      ;(report.responses[path]??={})[hash]??=time
    }).catch(()=>report.errors.push('no hash '+path)))
  })
  p.isPhone=mobile
  return p
}
const txt=async (p,s)=>(await p.locator(s).allInnerTexts()).join(' ').replace(/\s+/g,' ').trim()
const ui=(p,cmd)=>p.locator('[data-do="'+cmd+'"]:visible').first()
const press=(p,el)=>p.isPhone?el.tap():el.click()
const click=(p,cmd)=>press(p,ui(p,cmd))
const files=async(p,sel,token)=>{
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:7800}),press(p,sel)])
  const sub=join(folder,token)
  await mkdir(sub)
  const dest=join(sub,d.suggestedFilename())
  assert.equal(dirname(dest),sub)
  await d.saveAs(dest)
  const bytes=await readFile(dest)
  return {dest,bytes,name:basename(dest),sha256:digest(bytes),size:bytes.length}
}
const meta=f=>({name:f.name,sha256:f.sha256,size:f.size})
function run(file,target=null,doc=null){
  const cmd=['production/pipeline/harness.mjs',target?'build':'edition',file||'-','--atlas',...(target?['--out',target]:[])]
  const r=spawnSync(process.execPath,cmd,{cwd:root,windowsHide:true,encoding:'utf8',input:doc?JSON.stringify(doc):undefined,timeout:16000})
  if(r.status!==0)return {exit:r.status,error:(r.stderr||String(r.error)).slice(0,240)}
  const {operation,version,choice,config,initialParams,source,humanEvidence,status,proof,standalone,output}=JSON.parse(r.stdout)
  return {exit:0,operation,version,choice,config,initialParams,source,humanEvidence,status,actions:proof?.win?.actions,win:proof?.win?.final,standalone,output}
}
async function home(p,r,library) {
  await p.goto(host+'/')
  r.landing=await txt(p,'.pitch')
  await p.locator(library?'.cta a[href="/studio/?view=library"]':'.cta a[href="/studio/intake/"]').click()
}

report.images={}
async function shot(p,id,fullPage=false){
  await p.evaluate(()=>document.fonts.ready)
  const image=await p.screenshot({type:'jpeg',quality:88,fullPage,animations:'disabled'})
  const filename=prefix+'-'+id+'.jpg'
  await writeFile(join(dir,filename),image,{flag:'wx'})
  report.images[id]={filename,hash:digest(image),time:stamp(),fullPage,view:p.viewportSize(),
    layout:await p.evaluate(()=>({scrollX,scrollY,bodyWidth:document.body.scrollWidth,innerWidth,innerHeight}))}
}
async function checkPair(p,r,tag,html,design,exercise=true){
  const result=r[tag]={html:meta(html),design:meta(design)}
  const doc=JSON.parse(design.bytes)
  result.authored=doc.version?{version:doc.version.id,params:doc.version.params,original:doc.original,locks:doc.version.locks,
    excluded:doc.version.excluded,history:doc.version.history?.map(x=>[x.id,x.params,x.op])}:
    {params:doc.prototype?.params,original:{text:doc.intent,picks:doc.picks},references:doc.references,gaps:doc.prototype?.gaps}
  result.sameInput=same(result.authored.original,{text:r.text,picks:r.picks})
  result.paired=basename(html.name,'.html')===basename(design.name,'.json')
  result.cli=run(design.dest)
  result.matches=result.cli.standalone?.sha256===html.sha256&&result.cli.standalone?.bytes===html.size
  if(exercise){
    const target=join(folder,r.id+'-'+tag+'-build.html')
    result.built=run(design.dest,target)
    if(result.built.exit===0)result.byteEqual=(await readFile(target)).equals(html.bytes)
    const copy=prefix+'-'+r.id+'-'+(tag==='initialPair'?'v1':'v2')
    await writeFile(join(dir,copy+'.json'),design.bytes,{flag:'wx'})
    await writeFile(join(dir,copy+'.html'),html.bytes,{flag:'wx'})
    result.evidence=copy
    if(result.cli.actions?.length)offline.push({result,file:html.dest,r,tag})
  }
}
const offline=[]

const hud=async p=>{
  await p.locator('.zcp-score').first().waitFor()
  return {score:await txt(p,'.zcp-score'),title:await txt(p,'h1'),state:await p.evaluate(()=>window.pm08.at(-1)),panel:await txt(p,'#panel'),controls:await p.locator('[data-do=tune]').evaluateAll(bs=>bs.map(b=>[b.dataset.field,b.textContent,b.getAttribute('aria-pressed')==='true',b.disabled]))}
}
async function point(p,engine){
  for(const key of {grid:['up','up'],garden:['berry','pear','ship'],route:['left']}[engine])
    await press(p,p.locator('[data-zc-action="'+key+'"]:visible').first())
  await p.locator('.zcp-score').filter({hasText:/1\s*\//}).first().waitFor({timeout:10000})
  return hud(p)
}
async function replay({result,file,r,tag}){
  const p=await create(true,r.id==='phone')
  try{
    await p.goto(pathToFileURL(file).href)
    const actual=result.offline={disconnected:!await p.evaluate(()=>navigator.onLine),start:await hud(p)}
    const {engine,params}=result.cli.config
    let gates=0
    for(const a of result.cli.actions){
      if(typeof a!=='string') continue
      await press(p,p.locator('[data-zc-action="'+a+'"]:visible').first())
      if(engine==='route'&&['slow','fast'].includes(a))
        await p.locator('.zcp-score').filter({hasText:new RegExp((++gates)+'\\s*/')}).waitFor({timeout:10500})
    }
    actual.finish=await hud(p)
    actual.headline=await txt(p,'.zcp-title')
    if(tag==='editedPair')await shot(p,r.id+'-win')
    await press(p,p.locator('[data-zc-action=reset]:visible').first())
    actual.reset=await hud(p)
    actual.replay=await point(p,engine)
    actual.ok=actual.disconnected&&actual.start.state.engine===engine&&same(actual.start.state.params,params)&&actual.finish.state.score===params.target&&actual.finish.state.status==='won'&&actual.reset.state.score===0&&actual.replay.state.score===1
  }catch(e){result.issue=e.message.slice(0,280);await shot(p,r.id+'-'+tag+'-offline-issue').catch(()=>{})}
  finally{await p.context().close()}
}
async function test(id){
  const phone=id==='phone'
  const r=report.results[id]={id,start:stamp(),text:'',swap:phone?'feel':'play'}
  const p=await create(false,phone)
  const mix=k=>press(p,p.locator('[data-mix="'+k+'"]'))
  const cards=()=>p.locator('.mx-card').evaluateAll(ns=>ns.map(n=>({role:n.dataset.role,title:n.querySelector('strong').innerText,label:n.querySelector('.mx-origin').innerText,effect:n.querySelector('.mx-effect').innerText})))
  async function download(tag){
    const html=await files(p,ui(p,'download'),id+tag+'html')
    const doc=await files(p,ui(p,'brief'),id+tag+'doc')
    if(tag==='initialPair'){
      const d=JSON.parse(doc.bytes)
      r.picks=d.picks
      r.allLocked=d.picks.length===3&&d.picks.every(q=>q.priority==='must')
      r.asShown=d.references.every((q,i)=>q.title===r.after[i].title&&r.after[i].label.includes(q.label)&&r.after[i].role===q.aspect)
    }
    if(tag==='restore'){
      r.back={html:meta(html),design:meta(doc),equalsInitial:html.sha256===r.initialPair.html.sha256&&doc.sha256===r.initialPair.design.sha256}
    }else await checkPair(p,r,tag,html,doc)
  }
  try{
    await home(p,r,true)
    await click(p,'random-trio')
    await p.locator('.mx-card').first().waitFor()
    r.before=await cards()
    await shot(p,id+'-draw')
    await mix('swap-'+r.swap)
    r.after=await cards()
    r.diff=r.after.filter((a,i)=>!same(a,r.before[i])).map(a=>a.role)
    r.notice=await txt(p,'#trio')
    await shot(p,id+'-swap')
    await mix('accept')
    await p.locator('.preview').waitFor()
    r.preview=await txt(p,'.preview')
    await shot(p,id+'-preview')
    await click(p,'play')
    r.first=await hud(p)
    r.tried=await point(p,r.first.state.engine)
    await shot(p,id+'-first')
    await download('initialPair')
    const t=p.locator('[data-do=tune][data-field=target]').filter({hasText:/^3$/})
    if(await t.isDisabled()){r.blocked='target disabled';return}
    await press(p,t)
    r.pending=await txt(p,'#panel')
    await click(p,'apply')
    r.second=await hud(p)
    r.retried=await point(p,r.second.state.engine)
    await shot(p,id+'-second')
    await click(p,'save')
    await download('editedPair')
    await p.goto(host+'/studio/')
    await p.locator('#idea').waitFor()
    await click(p,'shelf')
    await click(p,'restore')
    await click(p,'play')
    r.reopened=await hud(p)
    await click(p,'versions')
    r.history=await p.locator('[data-do=version]').allInnerTexts()
    await shot(p,id+'-versions')
    await press(p,p.locator('[data-do=version][data-i="0"]'))
    r.restored=await hud(p)
    await download('restore')
  }catch(e){
    r.issue=e.message.slice(0,300)
    r.screen=(await txt(p,'body')).slice(-520)
    await shot(p,id+'-issue').catch(()=>{})
  }finally{
    r.finish=stamp()
    console.log(id,r.diff,r.after?.map(a=>a.title),r.first?.state,r.second?.state,r.back?.equalsInitial,r.issue||'')
    await p.context().close()
  }
}
try{
  browser=await chromium.launch({channel:'msedge',headless:true,downloadsPath:folder,args:['--disable-background-networking']})
  report.browser=browser.version()
  await Promise.all(['desktop','phone'].map(test))
  await Promise.all(offline.map(replay))
  await Promise.allSettled(reads)
  report.after=await fingerprints()
  report.changed=modules.filter(f=>report.before[f]!==report.after[f])
  report.finish=stamp()
  await writeFile(join(dir,prefix+'-run.json'),JSON.stringify(report,null,2),{flag:'wx'})
  console.log('replay',offline.map(x=>[x.result.offline?.ok,x.result.issue]),'errors',report.errors,'changed',report.changed)
  if(report.errors.length||Object.values(report.results).some(v=>v.issue||v.blocked)||offline.length!==4||offline.some(x=>!x.result.offline?.ok))process.exitCode=1
}finally{
  await browser?.close()
  const path=await realpath(folder)
  assert.equal(dirname(path),dir)
  assert.match(basename(path),/^review08-tmp-[\w-]+$/)
  await rm(path,{recursive:true,maxRetries:3})
}
