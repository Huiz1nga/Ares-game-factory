// Local, synthetic acceptance only. No production archive, external requests or real profile.
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {spawnSync,execFileSync} from 'node:child_process'
import {mkdtemp,mkdir,readFile,rm,realpath} from 'node:fs/promises'
import {basename,dirname,join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'
const dir=await realpath(dirname(fileURLToPath(import.meta.url)))
const root=resolve(dir,'../../..')
const {chromium}=createRequire(import.meta.url)(process.env.PW||join(process.env.USERPROFILE,'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'))
const spec=JSON.parse(await readFile(join(dir,'random-06-draw.json'),'utf8'))
assert(spec.synthetic)
const host='http://127.0.0.1:47361'
const digest=b=>createHash('sha256').update(b).digest('hex')
const stamp=()=>new Date().toISOString()
const git=(...args)=>execFileSync('git',args,{cwd:root,windowsHide:true,maxBuffer:4e6})
const modules=['library/database.mjs','library/facets.mjs','library/explore.mjs','lab/index.html','studio/intake/references.mjs','fusion/planner/effects.mjs','fusion/planner/decision.mjs','studio/intake/guide.mjs','studio/intake/intake.mjs','studio/studio.mjs','studio/model.mjs','production/choice.mjs','production/deck/api.mjs','production/deck/page.mjs','production/deck/compiler.mjs','production/deck/workspace.mjs','production/pipeline/edition.mjs','production/pipeline/build.mjs','lab/export.mjs','fusion/planner/editor.mjs','fusion/planner/planner.mjs','fusion/core.mjs','library/capabilities/page.mjs','library/capabilities/index.mjs','library/capabilities/browse.mjs']
async function fingerprints(){
  return Object.fromEntries(await Promise.all(modules.map(async f=>[f,await readFile(join(root,f)).then(digest,()=>null)])))
}
const report={synthetic:true,seed:spec.seed,host,start:stamp(),node:process.version,stable:spec.head,head:git('rev-parse','HEAD').toString().trim(),results:{},responses:{},errors:[],blockedCoverImages:0}
const tracked=new Set(git('ls-tree','-r','--name-only',spec.head,'--',...modules).toString().split('\n'))
report.baseline=Object.fromEntries(modules.map(f=>[f,tracked.has(f)?digest(git('show',spec.head+':'+f)):null]))
report.before=await fingerprints()
const folder=await mkdtemp(join(dir,'random-06-tmp-'))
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
  return p
}
const txt=async (p,s)=>(await p.locator(s).allInnerTexts()).join(' ').replace(/\s+/g,' ').trim()
const ui=(p,cmd)=>p.locator('[data-do="'+cmd+'"]:visible').first()
const click=(p,cmd)=>ui(p,cmd).click()
const files=async(p,sel,token)=>{
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:7800}),sel.click()])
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
  return {exit:0,operation,version,choice,config,initialParams,source,humanEvidence,status,win:proof?.win?.final,standalone,output}
}
async function home(p,r,library) {
  await p.goto(host+'/')
  r.landing=await txt(p,'.pitch')
  await p.locator(library?'.cta a[href="/studio/?view=library"]':'.cta a[href="/studio/intake/"]').click()
}
async function entry(p,r){
  await home(p,r,false)
  await p.locator('#idea').waitFor()
  await click(p,'references')
  const filter=p.locator('#ready-only')
  if(r.id!=='all')await filter.check()
  r.filter={text:await txt(p,'dialog[open] label.tick'),checked:await filter.isChecked()}
  r.found=[]
  for(const row of r.rows){
    await p.locator('#query').fill(row.title)
    const sel=p.locator('#results select[data-game="'+row.gameId+'"]')
    await sel.first().waitFor({state:'attached'})
    const card=p.locator('#results details').filter({has:p.locator('select[data-game="'+row.gameId+'"]')}).first()
    if(!await sel.first().isVisible())await card.locator('summary').click()
    const f={title:row.title,summary:await txt(card,'summary'),rows:await card.locator('.moment').evaluateAll(rows=>rows.map(el=>[el.querySelector('select')?.dataset.moment,el.querySelector('span')?.textContent,el.querySelector('small')?.textContent]))}
    r.found.push(f)
    if(!row.momentId){f.missing=row.role;continue}
    const item=card.locator('select[data-moment="'+row.momentId+'"]')
    await item.selectOption(row.priority)
    f.hint=await txt(p,'#ref-summary')
    f.current=await txt(p,'#pinned')
  }
  r.count=await txt(p,'#picked-total')
  await p.locator('dialog [data-do="close"]').filter({hasText:'完成'}).click()
  await click(p,'next')
  await click(p,'next')
  await p.locator('#send').waitFor()
  r.review={summary:await txt(p,'#plan'),refs:await p.locator('#review-picks select').evaluateAll(els=>els.map(e=>({gameId:e.dataset.game,momentId:e.dataset.moment,priority:e.value})))}
  if(!await ui(p,'send').isEnabled()){r.blocked='引导未提供交接';return}
  await click(p,'send')
  await p.locator('.preview').waitFor()
}
async function encyclopedia(p,r){
  await home(p,r,true)
  await p.locator('#momentsOnly').waitFor()
  r.all=await txt(p,'#total')
  await p.locator('#momentsOnly').check()
  r.filter=await txt(p,'#total')
  r.description=await p.locator('label').filter({has:p.locator('#momentsOnly')}).first().innerText()
  const dialog=p.locator('dialog[open]')
  r.found=[]
  for(const row of r.rows){
    await p.locator('#query').fill(row.title)
    await p.locator('#results [data-do=detail][data-id="'+row.gameId+'"]').first().click()
    const one=dialog.locator('[data-mid="'+row.momentId+'"][data-do=pick]')
    await one.first().waitFor()
    const f={title:row.title,content:await txt(p,'dialog[open]'),directMust:await one.and(dialog.locator('[data-key=must]')).count()}
    r.found.push(f)
    if(f.directMust)await one.and(dialog.locator('[data-key=must]')).click()
    else await one.first().click()
    await p.keyboard.press('Escape')
    await dialog.waitFor({state:'hidden'})
  }
  await ui(p,'chosen').click()
  await dialog.waitFor()
  for(const row of r.rows) {
    const b=dialog.locator('[data-do=pick][data-mid="'+row.momentId+'"][data-key=must]')
    if(await b.getAttribute('aria-pressed')!=='true')await b.click()
  }
  r.chosen=await txt(p,'dialog[open]')
  await dialog.locator('[data-do=preview]').click()
  await p.locator('.preview').waitFor()
}
async function overview(p,r,tag){
  const s=r[tag]={text:await txt(p,'.preview'),deck:await ui(p,'check-deck').isVisible(),standard:await ui(p,'play').isVisible()}
  const brief=await files(p,ui(p,'brief'),r.id+'-'+tag)
  const doc=JSON.parse(brief.bytes)
  s.saved={...meta(brief),doc,equal:doc.intent===r.text&&same(doc.picks,r.picks),cli:run(brief.dest)}
  return s
}
async function planner(p,r) {
  const s=r.planner={}
  if(!await ui(p,'planner').isVisible())await click(p,'chosen')
  await click(p,'planner')
  await p.locator('#books [data-act="drop"]').first().waitFor()
  s.idea=await p.locator('#idea').inputValue()
  s.priorities=await p.locator('#books [data-act="pick"][aria-pressed=true]').evaluateAll(xs=>xs.map(b=>({gameId:b.dataset.g,momentId:b.dataset.m,priority:b.dataset.priority})))
  s.books=await txt(p,'#books')
  s.decision=await txt(p,'#out')
  s.next=await txt(p,'#next')
  s.removals=[]
  if(r.id==='byRole'){
    for(const pick of r.picks){
      await p.locator('#books [data-act=drop][data-m="'+pick.momentId+'"]').first().click()
      await p.locator('#modal[open]').waitFor()
      s.removals.push({id:pick.momentId,preview:await txt(p,'#modal')})
      await p.locator('#modal [data-act=close]').first().click()
    }
  }
  await p.locator('#next').click()
  s.offered=await p.locator('#modal [data-act=send]').isVisible()
  if(s.offered) {
    s.checkout=await txt(p,'#modal')
    for(const el of await p.locator('#modal input[type=checkbox]').all())await el.check()
    await p.locator('#modal [data-act=send]').click()
    await p.locator('.preview:visible,[data-do=use-incoming]:visible').first().waitFor()
    if(await ui(p,'use-incoming').isVisible()) {
      s.diffPrompt=await txt(p,'dialog[open]')
      await click(p,'use-incoming')
    }
  }else{
    s.bypass='浏览器返回原创作室预览，未成功从融合对照交回'
    await p.goBack()
  }
  await p.locator('.preview').waitFor()
  if(await p.locator('dialog[open] [data-do=close]').isVisible())await click(p,'close')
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
    result.actual=await playOffline(html.dest)
    if(result.byteEqual)result.rebuilt=await playOffline(target)
  }
}

async function playOffline(path){
  const f=await create(true)
  try{
    await f.goto(pathToFileURL(path).href)
    const score=f.locator('.zcp-score')
    await score.waitFor()
    const data={title:await txt(f,'h1'),offline:!await f.evaluate(()=>navigator.onLine),initial:await score.innerText()}
    await f.locator('[data-zc-action=left]').click()
    const start=Date.now()
    await score.filter({hasText:'1 /'}).waitFor({timeout:12500})
    data.firstMs=Date.now()-start
    data.earned=await score.innerText()
    await f.locator('[data-zc-action=reset]:visible').first().click()
    data.restart=await score.innerText()
    return data
  }finally{await f.context().close()}
}
async function deliver(p,r){
  await click(p,'play')
  const uiState=async()=>{
    await p.locator('.zcp-score').waitFor()
    return {score:await txt(p,'.zcp-score'),controls:await p.locator('[data-do=tune]').evaluateAll(bs=>bs.map(b=>[b.dataset.field,b.textContent,b.getAttribute('aria-pressed')==='true',b.disabled]))}
  }
  async function save(tag){
    const html=await files(p,ui(p,'download'),r.id+'-'+tag+'-html')
    await click(p,'preview')
    const doc=await files(p,ui(p,'brief'),r.id+'-'+tag+'-doc')
    await checkPair(p,r,tag,html,doc)
  }
  r.initial=await uiState()
  await save('initialPair')
  await click(p,'play')
  const button=p.locator('[data-do=tune][data-field=target]').filter({hasText:/^3$/})
  if(await button.isDisabled()) {r.blocked='目标3禁用';return}
  await button.click()
  await click(p,'apply')
  r.changed=await uiState()
  await click(p,'save')
  await save('editedPair')
  await p.goto(host+'/studio/')
  await p.locator('#idea').waitFor()
  await click(p,'shelf')
  await click(p,'restore')
  await click(p,'play')
  r.reopened=await uiState()
  await click(p,'versions')
  r.history=await p.locator('[data-do=version]').allInnerTexts()
  await p.locator('[data-do="version"][data-i="0"]').click()
  r.restored=await uiState()
  r.restoredHash=(await files(p,ui(p,'download'),'restored-'+r.id)).sha256
}
async function test(id){
  const r=report.results[id]={...spec.draws[id],id,start:stamp()}
  const p=await create()
  let step='home'
  try{
    step=id==='encyclopedia'?'library':'guide'
    if(id==='encyclopedia')await encyclopedia(p,r)
    else await entry(p,r)
    if(r.blocked)return
    step='preview'
    const s=await overview(p,r,'arrival')
    if(id==='byRole'||id==='reserve'){
      step='comparison'
      try{await planner(p,r)}catch(e){
        r.compareError=e.message.slice(0,185)
        await p.goto(host+'/studio/#preview')
        await p.locator('.preview').waitFor()
      }
      const t=await overview(p,r,'approved')
      if(!t.standard||t.saved.doc.prototype?.engine!=='route'){
        r.blocked='未进入原选航道，停止交付'
        return
      }
      step='production'
      await deliver(p,r)
    }else if(!s.standard&&!s.deck)r.blocked='预览无法生成'
  }catch(e){
    const msg=e.message.replace(/\u001b\[[0-9;]*m/g,'').slice(0,385)
    r.issue={step,msg,screen:(await txt(p,'body')).slice(-680)}
    console.error(id,step,msg)
  }finally{
    r.finish=stamp()
    await p.context().close()
  }
}
try {
  browser=await chromium.launch({channel:'msedge',headless:true,downloadsPath:folder,args:['--disable-background-networking']})
  report.browser=browser.version()
  const ids=process.argv.slice(2)
  for(const id of ids.length?ids:['all','encyclopedia','guide','byRole']){
    assert(Object.hasOwn(spec.draws,id))
    await test(id)
  }
  await Promise.allSettled(reads)
  report.after=await fingerprints()
  report.changed=modules.filter(f=>report.before[f]!==report.after[f])
  report.finish=stamp()
  console.log(JSON.stringify(report,null,2))
  if(report.errors.length||Object.values(report.results).some(v=>v.issue))process.exitCode=1
}finally{
  await browser?.close()
  const path=await realpath(folder)
  assert.equal(dirname(path),dir)
  assert.match(basename(path),/^random-06-tmp-[\w-]+$/)
  await rm(path,{recursive:true,maxRetries:3})
}
