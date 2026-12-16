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
const spec=JSON.parse(await readFile(join(dir,'cross-reference-cases.json'),'utf8'))
assert(spec.synthetic)
const host='http://127.0.0.1:47361'
const digest=b=>createHash('sha256').update(b).digest('hex')
const stamp=()=>new Date().toISOString()
const git=(...args)=>execFileSync('git',args,{cwd:root,windowsHide:true,maxBuffer:4e6})
const modules=['studio/intake/references.mjs','fusion/planner/effects.mjs','fusion/planner/decision.mjs','studio/intake/guide.mjs','studio/intake/intake.mjs','studio/studio.mjs','studio/model.mjs','production/choice.mjs','production/deck/api.mjs','production/deck/page.mjs','production/deck/compiler.mjs','production/deck/workspace.mjs','production/pipeline/edition.mjs','production/pipeline/build.mjs','lab/export.mjs','fusion/planner/editor.mjs','fusion/planner/planner.mjs','fusion/core.mjs','library/capabilities/page.mjs','library/capabilities/index.mjs','library/capabilities/browse.mjs']
async function fingerprints(){
  return Object.fromEntries(await Promise.all(modules.map(async f=>[f,await readFile(join(root,f)).then(digest,()=>null)])))
}
const report={synthetic:true,host,start:stamp(),node:process.version,stable:spec.origin,head:git('rev-parse','HEAD').toString().trim(),results:{},responses:{},errors:[],blockedCoverImages:0}
const tracked=new Set(git('ls-tree','-r','--name-only',spec.origin,'--',...modules).toString().split('\n'))
report.baseline=Object.fromEntries(modules.map(f=>[f,tracked.has(f)?digest(git('show',spec.origin+':'+f)):null]))
report.before=await fingerprints()
const folder=await mkdtemp(join(dir,'cross-reference-tmp-'))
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
function makeCase(id){
  const v=spec.variations[id],base=v?.base||id
  const a=spec[base]
  const refs=v?.add?[...a.picks,v.add]:a.picks
  return {id,base,refs,text:a.text+(v?.suffix||''),picks:refs.map(([,gameId,momentId,,priority])=>({gameId,momentId,priority}))}
}
async function intake(p,r) {
  await p.goto(host+'/studio/intake/')
  await p.locator('#idea').fill(r.text)
  await click(p,'references')
  r.suggestions=[]
  for(const [title,g,m,label,value] of r.refs) {
    await p.locator('#query').fill(title)
    const sel=p.locator('#results select[data-game="'+g+'"][data-moment="'+m+'"]').first()
    await sel.waitFor({state:'attached'})
    const card=p.locator('#results details').filter({has:p.locator('select[data-moment="'+m+'"]')}).first()
    if(!await sel.isVisible())await card.locator('summary').click()
    const item=p.locator('#results .moment').filter({has:p.locator('select[data-moment="'+m+'"]')}).first()
    r.suggestions.push({label,summary:await txt(card,'summary'),hint:await item.innerText()})
    await sel.selectOption(value)
  }
  r.pinned=await txt(p,'#pinned')
  await p.locator('dialog [data-do="close"]').filter({hasText:'完成'}).click()
  await click(p,'next')
  await click(p,'next')
  await p.locator('#send').waitFor()
  r.review={summary:await txt(p,'#plan'),refs:await p.locator('#review-picks select').evaluateAll(els=>els.map(e=>({gameId:e.dataset.game,momentId:e.dataset.moment,priority:e.value})))}
  await click(p,'send')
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
  if(!spec.variations[r.id]){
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

async function playOffline(file,base) {
  const p=await create(true)
  try{
    await p.goto(pathToFileURL(file).href)
    const v={offline:!await p.evaluate(()=>navigator.onLine)}
    if(base==='grid'){
      await p.locator('.zcp-score').waitFor()
      v.before=await txt(p,'.zcp-score')
      const move=dir=>p.locator('[data-zc-action="'+dir+'"]:visible').first().click()
      await move('up');await move('up')
      v.after=await txt(p,'.zcp-score')
      await move('reset')
      v.reset=await txt(p,'.zcp-score')
    }else {
      const key=name=>p.locator('[data-act="'+name+'"]:visible').first().click()
      await p.locator('.zd-hud').waitFor()
      v.before=await txt(p,'.zd-hud')
      v.caption=await txt(p,'.zd-caption')
      await key('far');await key('card3');await key('send')
      v.after=await txt(p,'.zd-hud')
      await key('pick1')
      await key('far');await key('card3');await key('send')
      v.second=await txt(p,'.zd-end')
      await key('reset')
      v.reset=await txt(p,'.zd-hud')
    }
    return v
  }finally{await p.context().close()}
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
    result.actual=await playOffline(html.dest,r.base)
  }
}
async function deck(p,r) {
  await click(p,'check-deck')
  await p.locator('#decision:visible').waitFor()
  r.received={status:await p.locator('#handoff').getAttribute('data-status'),reason:await txt(p,'#reason'),original:await txt(p,'#original'),refs:await txt(p,'#references')}
  if(r.received.status!=='ready')return
  const inspect=async()=>({goal:await txt(p,'#goal'),ver:await txt(p,'#edition'),history:await txt(p,'#history'),
    controls:await p.locator('#editor select').evaluateAll(ss=>ss.map(s=>({field:s.name,selected:s.value,locked:s.disabled,excluded:[...s.options].filter(o=>o.disabled).map(o=>o.value)})))})
  async function pair(tag,exercise=true){
    const a=await files(p,p.locator('#download-html'),'deck-'+tag+'h')
    const b=await files(p,p.locator('#download-json'),'deck-'+tag+'j')
    await checkPair(p,r,tag,a,b,exercise)
  }
  r.opened=await inspect()
  await pair('v1')
  await p.locator('#editor [name=target]').selectOption('5')
  await p.locator('#editor [name=palette]').selectOption('neon')
  r.dirtyDownloadsDisabled=await p.locator('#download-json').isDisabled()&&await p.locator('#download-html').isDisabled()
  await p.locator('#edit').click()
  await p.locator('#edition').filter({hasText:'第 2 版'}).waitFor()
  await p.locator('#save').click()
  await p.locator('#save-state').filter({hasText:'已保存'}).waitFor()
  r.changed=await inspect()
  await pair('v2')
  await p.locator('#studio').click()
  await p.locator('#idea').waitFor()
  await click(p,'shelf')
  await click(p,'open-deck')
  await p.locator('#delivery:visible').waitFor()
  r.reopened=await inspect()
  await p.locator('#restore').click()
  await p.locator('#edition').filter({hasText:'第 3 版'}).waitFor()
  r.restored=await inspect()
  await pair('restoredPair',false)
  r.restoredMatchesInitial=r.v1.html.sha256===r.restoredPair.html.sha256
}
async function grid(p,r) {
  await click(p,'play')
  const inspect=async()=>{
    await p.locator('.zcp-score').waitFor()
    return {score:await txt(p,'.zcp-score'),controls:await p.locator('[data-do=tune]').evaluateAll(bs=>bs.map(b=>[b.dataset.field,b.textContent,b.getAttribute('aria-pressed')==='true',b.disabled]))}
  }
  async function pair(tag,exercise=true){
    const a=await files(p,ui(p,'download'),r.id+tag+'h')
    await click(p,'preview')
    const b=await files(p,ui(p,'brief'),r.id+tag+'j')
    await checkPair(p,r,tag,a,b,exercise)
  }
  r.opened=await inspect()
  await pair('v1')
  if(r.id!=='grid')return
  await click(p,'play')
  await p.locator('[data-do="tune"][data-field="target"]').filter({hasText:'3'}).click()
  await click(p,'apply')
  r.changed=await inspect()
  await click(p,'save')
  await pair('v2')
  await p.goto(host+'/studio/')
  await p.locator('#idea').waitFor()
  await click(p,'shelf')
  await click(p,'restore')
  await click(p,'play')
  r.reopened=await inspect()
  await click(p,'versions')
  await p.locator('[data-do="version"][data-i="0"]').click()
  r.restored=await inspect()
  await pair('restoredPair',false)
  r.restoredMatchesInitial=r.v1.html.sha256===r.restoredPair.html.sha256
}
async function capabilities(p,r) {
  await p.goto(host+'/library/capabilities/')
  await p.locator('#q').waitFor()
  r.views=[]
  for(const field of ['组建卡组','组牌','方格','探索房间']){
    await p.locator('#q').fill(field)
    await p.locator('#q').press('Tab')
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    const v={field,scope:await txt(p,'#experiment:visible'),results:await txt(p,'#found'),links:await p.locator('#experiment:visible a').evaluateAll(els=>els.map(a=>[a.textContent.trim(),a.getAttribute('href')]))}
    v.matches=(await txt(p,'#list')).slice(0,370)
    if(field==='组牌'&&await p.locator('#deckScope').isVisible()){
      await p.locator('#deckScope').click()
      v.disclosure=await txt(p,'dialog[open]')
      await p.keyboard.press('Escape')
    }
    if(field==='探索房间'&&await p.locator('#ideaTab').isVisible()){
      await p.locator('#ideaTab').click()
      v.notes=(await txt(p,'#list')).slice(0,400)
    }
    r.views.push(v)
  }
}

async function exercise(id) {
  const r=report.results[id]=id==='capabilities'?{}:makeCase(id)
  r.start=stamp()
  const p=await create(false,id==='grid')
  let step='intake'
  const record=async e=>{
    const msg=e.message.replace(/\u001b\[[0-9;]*m/g,'').slice(0,280)
    const screen=(await txt(p,'body').catch(()=>'' )).slice(0,560)
    ;(r.obstacles??=[]).push({step,msg,screen})
    console.error(id,step,msg)
  }
  try {
    if(id==='capabilities'){step=id;return await capabilities(p,r)}
    await intake(p,r)
    step='studio'
    r.theme=await p.locator('html').getAttribute('data-theme')
    if(id==='grid' && await ui(p,'theme').isVisible()){
      await click(p,'theme')
      r.theme=await p.locator('html').getAttribute('data-theme')
    }
    await overview(p,r,'arrival')
    step='planner'
    try {await planner(p,r)}catch(e){
      await record(e)
      await p.goto(host+'/studio/#preview')
      await p.locator('.preview').waitFor()
    }
    step='studio-return'
    const s=await overview(p,r,'return')
    if(id==='conflict'||id==='online')return
    step='delivery'
    if(r.base==='deck' && s.deck)await deck(p,r)
    else if(r.base==='grid' && s.standard)await grid(p,r)
  }catch(e){await record(e)}
  finally{
    r.finish=stamp()
    await p.context().close()
  }
}
try {
  browser=await chromium.launch({channel:'msedge',headless:true,downloadsPath:folder,args:['--disable-background-networking']})
  report.browser=browser.version()
  const desired=process.argv.slice(2)
  for(const id of desired.length?desired:['deck','grid','only','conflict','online','capabilities']){
    assert(['deck','grid','only','conflict','online','capabilities'].includes(id))
    await exercise(id)
  }
  await Promise.allSettled(reads)
  report.after=await fingerprints()
  report.changed=modules.filter(f=>report.before[f]!==report.after[f])
  report.finish=stamp()
  console.log(JSON.stringify(report,null,2))
  if(report.errors.length||Object.values(report.results).some(v=>v.obstacles))process.exitCode=1
} finally {
  await browser?.close()
  const path=await realpath(folder)
  assert.equal(dirname(path),dir)
  assert.match(basename(path),/^cross-reference-tmp-[\w-]+$/)
  await rm(path,{recursive:true,maxRetries:3})
}
