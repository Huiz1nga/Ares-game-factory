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
const spec=JSON.parse(await readFile(join(dir,'../evidence/phase4c/draw.json'),'utf8'))
assert(spec.synthetic)
const host='http://127.0.0.1:47361'
const digest=b=>createHash('sha256').update(b).digest('hex')
const stamp=()=>new Date().toISOString()
const git=(...args)=>execFileSync('git',args,{cwd:root,windowsHide:true,maxBuffer:4e6})
const modules=['library/transfer.mjs','library/support.mjs','studio/intake/intake.css','studio/studio.css','library/database.mjs','library/facets.mjs','library/explore.mjs','lab/index.html','studio/intake/references.mjs','fusion/planner/effects.mjs','fusion/planner/decision.mjs','studio/intake/guide.mjs','studio/intake/intake.mjs','studio/studio.mjs','studio/model.mjs','production/choice.mjs','production/deck/api.mjs','production/deck/page.mjs','production/deck/compiler.mjs','production/deck/workspace.mjs','production/pipeline/edition.mjs','production/pipeline/build.mjs','lab/export.mjs','fusion/planner/editor.mjs','fusion/planner/planner.mjs','fusion/core.mjs','library/capabilities/page.mjs','library/capabilities/index.mjs','library/capabilities/browse.mjs']
async function fingerprints(){
  return Object.fromEntries(await Promise.all(modules.map(async f=>[f,await readFile(join(root,f)).then(digest,()=>null)])))
}
const report={synthetic:true,draw:spec.id,host,start:stamp(),node:process.version,head:git('rev-parse','HEAD').toString().trim(),results:{},responses:{},errors:[],blockedCoverImages:0}
report.before=await fingerprints()
const folder=await mkdtemp(join(dir,'review07-tmp-'))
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
  p.isPhone=mobile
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
  return {exit:0,operation,version,choice,config,initialParams,source,humanEvidence,status,actions:proof?.win?.actions,win:proof?.win?.final,standalone,output}
}
async function home(p,r,library) {
  await p.goto(host+'/')
  r.landing=await txt(p,'.pitch')
  await p.locator(library?'.cta a[href="/studio/?view=library"]':'.cta a[href="/studio/intake/"]').click()
}

const {games,compile}=await import('../../../library/explore.mjs')
const {extendOptions}=await import('../../../library/transfer.mjs')
const {makePlan}=await import('../../../studio/model.mjs')
assert.equal(spec.id,'b96c0e15fc0c')
const prefix=process.env.PM07_LABEL||'review07'
assert(/^review07[-a-z0-9]*$/.test(prefix))
const original=spec.all
report.tags=original.map(row=>{
  const game=games.find(g=>g.id===row.id)
  assert.equal(game.title,row.title)
  const offered=[]
  extendOptions(game,offered)
  const made=offered.find(m=>m.kind===row.kind)
  assert(made)
  const resolved=game.moments.find(m=>m.id===made.id)
  const raw=game.moments.find(m=>m.sourceTag&&m.label===made.basis)
  assert(resolved && raw)
  return {game:row.id,title:row.title,year:game.year,kind:row.kind,source:raw,option:resolved}
})
const requested=(mode,priority)=>report.tags.map(t=>({gameId:t.game,momentId:t[mode].id,priority}))
report.planChecks=[]
for(const skip of [-1,0,1,2]){
  const picks=requested('option','must').filter((q,i)=>i!==skip)
  const plan=makePlan({text:'',picks},games,compile)
  report.planChecks.push({skip,playable:plan.playable,engine:plan.engine,params:plan.params,summary:plan.summary,questions:plan.questions,gaps:plan.gaps,applied:plan.applied})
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
async function position(el){
  return el.evaluate(e=>{
    const r=e.getBoundingClientRect()
    const parent=e.closest('.dialog-body,.sheet-body')
    const pr=parent?.getBoundingClientRect()
    const y=r.top+r.height/2,x=r.left+r.width/2
    const top=document.elementFromPoint(x,y)
    return {top:Math.round(r.top),height:Math.round(r.height),floor:pr?Math.round(pr.bottom):innerHeight,
      within:r.top>=Math.max(0,pr?.top||0)&&r.bottom<=Math.min(innerHeight,pr?.bottom||innerHeight),
      exposed:!!(top&&e.contains(top))}
  })
}
async function firstVisit(p,r){
  await home(p,r,false)
  await p.locator('#idea').waitFor()
  r.landingButton=await position(ui(p,'references'))
  if(r.id==='phone')await shot(p,'phone-home')
  await click(p,'references')
  r.hint=await txt(p,'dialog[open] .hint')
  r.selections=[]
  for(const [index,item] of report.tags.entries()){
    await p.locator('#query').fill(item.title)
    const card=p.locator('#results details').filter({has:p.locator('select[data-game="'+item.game+'"]')}).first()
    await card.waitFor()
    const opened=await card.evaluate(d=>d.open)
    if(!opened)await card.locator('summary').click()
    await card.locator('select').first().waitFor()
    const info={opened,title:item.title,resultCount:await txt(p,'#result-count'),summary:await txt(card,'summary'),
      position:(await p.locator('#results details').evaluateAll(cs=>cs.map(x=>x.querySelector('select')?.dataset.game))).indexOf(item.game)+1}
    r.selections.push(info)
    for(const type of ['option','source']){
      const el=card.locator('select[data-moment="'+item[type].id+'"]')
      const row=card.locator('.moment').filter({has:p.locator('select[data-moment="'+item[type].id+'"]')})
      info[type]={initial:await position(el),visibleLabel:await row.innerText(),order:await row.evaluate(e=>[...e.parentElement.querySelectorAll('.moment')].indexOf(e)+1)}
    }
    if(r.id==='desktop'&&index===0||r.id==='phone'&&[0,2].includes(index))await shot(p,r.id+'-before-'+index)
    const el=card.locator('select[data-moment="'+item[r.mode].id+'"]')
    await el.scrollIntoViewIfNeeded()
    info.afterScroll=await position(el)
    if(r.id==='phone'&&index===2)await shot(p,'phone-choice')
    await el.selectOption(r.priority)
    info.feedback=await txt(p,'#ref-summary')
    info.current=await txt(p,'#pinned')
  }
  r.total=await txt(p,'#picked-total')
  await p.locator('dialog [data-do=close]').filter({hasText:'完成'}).click()
  await click(p,'next')
  r.optional=await txt(p,'#stage')
  await click(p,'next')
  await p.locator('#send').waitFor()
  r.review={summary:await txt(p,'#plan'),labels:await txt(p,'#review-picks'),refs:await p.locator('#review-picks select').evaluateAll(ss=>ss.map(s=>({gameId:s.dataset.game,momentId:s.dataset.moment,priority:s.value})))}
  await shot(p,r.id+'-review',r.id==='phone')
  if(!await ui(p,'send').isEnabled()){r.blocked='引导不能交接';return}
  await click(p,'send')
  await p.locator('.preview').waitFor()
  await shot(p,r.id+'-preview',r.id==='phone')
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
  if(r.id==='desktop'||r.id==='phone'){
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
    await shot(p,r.id+'-confirm')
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
    const copy=prefix+'-'+r.id+'-'+(tag==='initialPair'?'v1':'v2')
    await writeFile(join(dir,copy+'.json'),design.bytes,{flag:'wx'})
    await writeFile(join(dir,copy+'.html'),html.bytes,{flag:'wx'})
    result.evidence=copy
    if(result.cli.actions?.length){
      result.actual=await playOffline(html.dest,r,result.cli.actions,tag,'download')
      if(result.byteEqual)result.rebuilt=await playOffline(target,r,result.cli.actions,tag,'build')
    }
  }
}


async function playOffline(file,r,actions,tag,source){
  const p=await create(true,r.id==='phone')
  try{
    await p.goto(pathToFileURL(file).href)
    await p.locator('.zcp-score').waitFor()
    const data={offline:!await p.evaluate(()=>navigator.onLine),title:await txt(p,'h1'),before:await txt(p,'.zcp-score'),stepBudget:await txt(p,'.zcp-extra'),retries:await txt(p,'.zcp-retries')}
    const move=async k=>{
      assert(['up','down','left','right','reset'].includes(k))
      const el=p.locator('[data-zc-action="'+k+'"]:visible').first()
      if(p.isPhone)await el.tap()
      else await el.click()
    }
    for(const a of actions)await move(a)
    data.won=await txt(p,'.zcp-title')
    data.score=await txt(p,'.zcp-score')
    if(tag==='editedPair'&&source==='build')await shot(p,r.id+'-rebuilt-win')
    await move('reset')
    data.reset=await txt(p,'.zcp-score')
    await move('up')
    await move('up')
    data.replay=await txt(p,'.zcp-score')
    if(tag==='editedPair'&&source==='download')await shot(p,r.id+'-download-replay')
    return data
  }finally{await p.context().close()}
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
  await shot(p,r.id+'-play')
  await save('initialPair')
  await click(p,'play')
  const button=p.locator('[data-do=tune][data-field=target]').filter({hasText:/^3$/})
  if(await button.isDisabled()) {r.blocked='目标3禁用';return}
  await button.click()
  await click(p,'apply')
  r.changed=await uiState()
  await shot(p,r.id+'-edited',r.id==='phone')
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

async function browse(p,r){
  await home(p,r,true)
  await p.locator('#query').waitFor()
  r.filter=await p.locator('label').filter({has:p.locator('#momentsOnly')}).allInnerTexts()
  r.rows=[]
  for(const [i,item] of report.tags.entries()){
    await p.locator('#query').fill(item.title)
    const c=p.locator('#results [data-do=detail][data-id="'+item.game+'"]').first()
    await c.click()
    const d=p.locator('dialog[open]')
    const a=d.locator('[data-mid="'+item.option.id+'"][data-do=pick]').first()
    const t=d.locator('[data-mid="'+item.source.id+'"][data-do=pick]').first()
    const row={title:item.title,detail:await d.innerText(),option:await position(a),source:await position(t)}
    r.rows.push(row)
    if(i===0||i===2)await shot(p,r.id+'-detail-'+i)
    await p.keyboard.press('Escape')
    await d.waitFor({state:'hidden'})
  }
}
async function test(id){
  const phone=id.startsWith('phone'),mode=id==='raw'?'source':'option',priority=phone?'prefer':'must'
  const r=report.results[id]={id,mode,priority,start:stamp(),text:'',picks:requested(mode,priority)}
  const p=await create(false,phone)
  let step='discovery'
  try{
    if(id.endsWith('library'))return await browse(p,r)
    await firstVisit(p,r)
    if(r.blocked)return
    step='studio'
    const s=await overview(p,r,'arrival')
    if(id==='raw'||!s.standard)return
    step='compare'
    try{await planner(p,r)}catch(e) {
      r.compareError=e.message.slice(0,240)
      await shot(p,r.id+'-compare-issue')
      await p.goto(host+'/studio/#preview')
      await p.locator('.preview').waitFor()
    }
    const t=await overview(p,r,'approved')
    if(!t.standard||t.saved.doc.prototype?.engine!=='grid'){r.blocked='未进入方格';return}
    step='delivery'
    await deliver(p,r)
  }catch(e){
    const msg=e.message.replace(/\u001b\[[0-9;]*m/g,'').slice(0,315)
    r.issue={step,msg,screen:(await txt(p,'body')).slice(-520)}
    await shot(p,id+'-issue').catch(()=>{})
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
  for(const id of ids.length?ids:['raw','desktop','phone','desktop-library','phone-library']){
    assert(['raw','desktop','phone','desktop-library','phone-library'].includes(id))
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
  assert.match(basename(path),/^review07-tmp-[\w-]+$/)
  await rm(path,{recursive:true,maxRetries:3})
}
