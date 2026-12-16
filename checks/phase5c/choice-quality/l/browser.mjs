// Real UI input, downloaded receipts, no storage seeding, no changes to the page or server.
import {createRequire} from 'node:module'
import {mkdirSync,readFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {profiles,byId,roles,labels,groups,tabs,dims,short,expected,plan,fields,save,sha,versions,same,path,question,readRecipe} from './catalog.mjs'
const temp=fileURLToPath(path('../../../../.local/choice-quality/l/'))
mkdirSync(temp,{recursive:true})
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const origin='http://127.0.0.1:47361',url=origin+'/studio/forge/'
const suite=process.argv[2]||'matrix',mobile=!['desktop','integration'].includes(suite)
const report={suite,versions:versions(),samples:[],downloads:[],observations:{},errors:[],pageErrors:[]}
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking','--no-first-run','--disable-sync','--mute-audio'],downloadsPath:temp})
const ctx=await browser.newContext({acceptDownloads:true,viewport:mobile?{width:390,height:844}:{width:1366,height:850},locale:'zh-CN',deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'})
await ctx.route('**/*',route=>{
  const u=new URL(route.request().url())
  return u.origin===origin&&!u.pathname.startsWith('/checks/')||['file:','blob:','data:'].includes(u.protocol)?route.continue():route.abort()
})
const p=await ctx.newPage()
p.setDefaultTimeout(6500)
p.on('pageerror',e=>report.pageErrors.push(e.message))
const el=s=>p.locator(s).first(),show=async s=>await el(s).isVisible(),text=async s=>(await el(s).innerText()).trim()
const hit=async s=>mobile?el(s).tap():el(s).click()
const snap=async name=>p.screenshot({path:fileURLToPath(path(suite+'-'+name+'.jpg')),quality:82,animations:'disabled'})
const take=async (s,name)=>el(s).screenshot({path:fileURLToPath(path(suite+'-'+name+'.jpg')),quality:84,animations:'disabled'})
const check=(flag,error,extra)=>{if(!flag)report.errors.push({error,extra})}
const obs=report.observations
const search=async title=>el('#query').fill(title)
const result=r=>'#list [data-choice="'+r.id+'"]'
const filter=f=>hit('#filters [data-filter="'+f+'"]')
const ready=async()=>{await el('#player canvas').waitFor({state:'attached'});await el('#json:enabled').waitFor({state:'attached'})}
const role=i=>hit('[data-slot="'+i+'"]')
const trait=i=>hit('[data-edit-trait="'+i+'"]')
const selected=async()=>p.locator('#roles .reference').evaluateAll(xs=>xs.map(x=>({title:x.querySelector('.ref b').innerText,tag:x.querySelector('.ref-top span').innerText,detail:x.querySelector('.ref small').innerText,edit:x.querySelector('[data-edit-trait]')?.innerText||''})))
const listing=async()=>p.locator('#list [data-choice]').evaluateAll(xs=>xs.map(b=>({id:b.dataset.choice,key:b.dataset.feature,tag:b.querySelector('i')?.innerText,description:b.querySelector('small').innerText,disabled:b.disabled})))
async function download(ext){
  await ready()
  const [dl]=await Promise.all([p.waitForEvent('download',{timeout:9000}),hit('#'+ext)])
  const blob=readFileSync(await dl.path())
  await dl.delete()
  return blob
}
async function receipt(name,expectKeys,offline=false){
  const data=JSON.parse((await download('json')).toString())
  const q=readRecipe(data)
  const got=q.selections.map(v=>v.key),names=q.rows.map(x=>x.title),visible=await selected()
  check(same(q.config,data.applied),'config vs import',name)
  check(same(names,visible.map(x=>x.title)),'visible titles vs export',{name,names,visible})
  if(expectKeys)check(same(got,expectKeys),'unexpected slot or key',{name,got,expectKeys})
  const log={name,names,got,saved:data.options.picks,applied:data.applied}
  report.downloads.push(log)
  if(offline){
    const html=await download('html')
    const hash=sha(html)
    const match=html.toString().match(/,createScene,(\{[^<]*\}),createGestures\)/)
    const config=match&&JSON.parse(match[1])
    log.offline={hash,hashEqual:hash===data.sha256,configEqual:same(config,q.config)}
    check(log.offline.hashEqual&&log.offline.configEqual,'HTML mismatch',log)
    const disk=temp+suite+'-'+name+'.html'
    const {writeFileSync}=await import('node:fs')
    writeFileSync(disk,html)
    const other=await browser.newContext({offline:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    try{
      const offlinePage=await other.newPage()
      offlinePage.on('pageerror',e=>report.pageErrors.push('offline '+e.message))
      offlinePage.setDefaultTimeout(5000)
      await offlinePage.goto(pathToFileURL(disk).href)
      const start=offlinePage.locator('[data-start]')
      await start.tap()
      await offlinePage.waitForTimeout(320)
      const game=await offlinePage.locator('canvas').evaluate(c=>({width:c.width,height:c.height,nonblank:new Set(c.getContext('2d').getImageData(410,195,140,130).data).size>12}))
      log.offline.game=game
      check(game.nonblank&&game.width===960,'blank offline',name)
    }finally{await other.close()}
  }
  return {data,got,visible,names}
}
async function choose(i,r,f='',viaGuide=false){
  if(!viaGuide)await role(i)
  if(f)await filter(f)
  await search(r.title)
  const target=result(r)
  const actual=await el(target).getAttribute('data-feature')
  const v=expected(r,i,f)
  check(actual===(v?.key||''),'wrong search mapping',{name:r.title,i,actual,f,want:v?.key})
  await hit(target)
  return v?.key||null
}
async function guide(rows,fs=['','',''],options={}){
  if(!await show('#choose[open]'))await hit('#guide')
  const keys=[]
  for(const [i,r] of rows.entries()){
    if(options.prev&&i===2){
      obs.guideBreadcrumb=await text('#picked')
      await hit('#prior')
      obs.priorShows={head:await text('#choose-title'),picked:await text('#picked'),active:await text('#filters [aria-pressed=true]'),query:await el('#query').inputValue()}
      await choose(1,rows[1],fs[1],true)
    }
    if(options.exclusion&&i===1){
      await search(rows[0].title)
      obs.exclusion=await text('#found')
      check(!await show(result(rows[0])),'duplicate row offered in guided picker')
      await search('')
    }
    keys.push(await choose(i,r,fs[i],true))
  }
  return keys
}
async function matrix(){
  await ready()
  for(const [i,fs] of tabs.entries())for(const f of fs){
    const prev=(await selected()).map(x=>x.title)
    await role(i)
    await filter(f)
    const screen=await listing()
    const found=await text('#found'),total=Number(found.match(/\d+/)?.[0])
    const label=await text('#filters [aria-pressed=true]')
    const stats={i,filter:f||'all',label,total,visible:screen.length}
    report.samples.push(stats)
    check(label===({grounded:'有依据',featured:'精选','':'全部'}[f]||labels[f]),'active label',{i,f,label})
    if(f!=='featured')check(total===profiles.filter(r=>!f||expected(r,i,f)).length,'unexpected category count',stats)
    const invalid=screen.filter(x=>(expected(byId.get(x.id),i,f)?.key||'')!==x.key)
    check(!invalid.length,'first screen wrong',{i,f,invalid})
    const free=screen.filter(x=>!x.disabled&&x.key&&!prev.includes(byId.get(x.id).title))
    let best=free.find(x=>byId.get(x.id).available[i][0]?.key!==x.key)||free[0]
    if(groups[i].includes(f)&&(!best||best.key===byId.get(best.id).available[i][0]?.key)){
      const other=profiles.find(r=>!prev.includes(r.title)&&expected(r,i,f)&&expected(r,i,f)!==r.available[i][0])
      if(other){
        await search(other.title)
        best=(await listing()).find(v=>v.id===other.id)
      }
    }
    if(!best)throw Error('no clickable sample '+i+'/'+f)
    const r=byId.get(best.id),v=expected(r,i,f)
    Object.assign(stats,short(r,i,v),{tag:best.tag,description:best.description})
    if(f==='logic'||f==='ink')await snap('filter-'+f)
    await hit(result(r))
    await ready()
    const doc=await receipt('tab-'+i+'-'+(f||'all'))
    stats.applied=doc.got[i]
    check(doc.names[i]===r.title&&doc.got[i]===best.key&&best.key===v.key&&same(fields(doc.data.applied,i),fields(v,i)),'matrix write',stats)
    check(prev.every((name,k)=>k===i||doc.names[k]===name),'matrix overwrote unrelated reference',stats)
    stats.visibleAfter=doc.visible[i]
  }
}

try{
  await p.goto(url,{waitUntil:'domcontentloaded'})
  await ready()
  if(suite==='matrix')await matrix()
  else if(suite==='phone')await phone()
  else if(suite==='desktop')await desktop()
  else if(suite==='edges')await edges()
  else if(suite==='integration')await integration()
  else if(suite==='mobile')await mobileTest()
  else throw Error('invalid suite')
}catch(error){
  report.errors.push({error:String(error),stack:error.stack?.split('\n').slice(1,4)})
  await snap('error').catch(()=>{})
}finally{
  report.consistentBuild=same(report.versions,versions())
  await ctx.close()
  await browser.close()
  save(suite,report)
  console.log(suite,report.samples.length,report.downloads.length,report.errors.slice(0,3),report.pageErrors.slice(0,2),'unchanged',report.consistentBuild)
  if(report.errors.length||report.pageErrors.length)process.exitCode=1
}

async function layout(slot,stage){
  await p.waitForTimeout(200)
  const m=await el('#choose').evaluate(box=>{
    const f=box.querySelector('#filters'),list=box.querySelector('#list'),b=f.querySelector('button[aria-pressed=true]')
    const r=document.createRange()
    r.selectNodeContents(b)
    const font=r.getBoundingClientRect(),rect=f.getBoundingClientRect(),button=b.getBoundingClientRect()
    return {width:innerWidth,height:innerHeight,filters:f.clientHeight,filtersScrollHeight:f.scrollHeight,filterScrollTop:f.scrollTop,
      active:b.innerText,buttonHeight:button.height,visibleHeight:Math.max(0,Math.min(rect.bottom,button.bottom)-Math.max(rect.top,button.top)),
      textHeight:font.height,textVisible:Math.max(0,Math.min(rect.bottom,font.bottom)-Math.max(rect.top,font.top)),list:list.clientHeight,
      dialogOverflow:box.scrollWidth-box.clientWidth,listOverflow:list.scrollWidth-list.clientWidth}
  })
  ;(obs.layout??=[]).push({slot,stage,...m})
}
async function phone(){
  await hit('#guide')
  for(const [width,height] of [[320,640],[352,740],[375,667],[390,844],[412,915]]){
    await p.setViewportSize({width,height})
    await layout(0,'initial')
    if(width===390||width===375)await snap('guide-'+width)
  }
  await p.setViewportSize({width:390,height:844})
  const alt=(i,f,ignore=[],qualify=()=>true)=>profiles.find(r=>!ignore.includes(r)&&expected(r,i,f)&&expected(r,i,f)!==r.available[i][0]&&r.available.every(a=>a.length)&&qualify(r))
  const a=alt(0,'pulse',[],r=>r.available[0].some(v=>v.proof.decision==='pass'))
  const b=alt(1,'neon',[a],r=>r.available[0].some(v=>v.engine!==r.engine)&&r.available[1].length>=2)
  const c=alt(2,'weight',[a,b],r=>expected(r,2,'weight').tempo==='think')
  const keys=[]
  keys.push(await choose(0,a,'pulse',true))
  await layout(1,'secondary')
  await search(a.title)
  obs.duplicate=await text('#found')
  check(!await show(result(a)),'repeated title offered')
  await search('')
  keys.push(await choose(1,b,'neon',true))
  await layout(2,'secondary')
  await filter('weight')
  await search(c.title)
  obs.candidate={card:await text(result(c)),via:await text('#picked')}
  await snap('tempo')
  await hit('#prior')
  obs.prior={step:await text('#choose-title'),picked:await text('#picked'),active:await text('#filters [aria-pressed=true]')}
  await choose(1,b,'neon',true)
  keys.push(await choose(2,c,'weight',true))
  const original=await receipt('three-secondary',keys,true)
  obs.afterTempo=original.visible
  await take('#roles','roles')
  await p.reload()
  await ready()
  await receipt('refresh',keys)
  await trait(1)
  const altLook=b.available[1].find(v=>v.key!==keys[1])
  await hit('[data-trait="'+altLook.key+'"]')
  const changed=keys.with(1,altLook.key)
  await receipt('switch-art',changed)
  await hit('#undo')
  await receipt('undo-art',keys)
  await hit('#redo')
  await receipt('redo-art',changed)
  await hit('#undo')
  await ready()
  const swap=b.available[0].find(v=>v.engine!==b.engine)
  await role(0)
  await filter(swap.engine)
  await search(b.title)
  obs.swapCard=await text(result(b))
  await hit(result(b))
  obs.swapText=await text('#swap p')
  await snap('swap')
  await hit('#cancel-swap')
  await hit('#choose [data-close]')
  await receipt('cancel-swap',keys)
  await choose(0,b,swap.engine)
  await hit('#confirm-swap')
  const swapKeys=[swap.key,a.available[1][0].key,keys[2]]
  const shifted=await receipt('swap',swapKeys,true)
  check(same(shifted.names,[b.title,a.title,c.title]),'swap order')
  await hit('#undo')
  await receipt('undo-swap',keys)
  await hit('#redo')
  await receipt('redo-swap',swapKeys)
  await el('#file').setInputFiles({name:'origin.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(original.data))})
  await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('还原'))
  await receipt('reimport',keys)
  const holes=[0,1,2].map(i=>profiles.find(r=>!r.available[i].length&&r.available.every((a,j)=>j===i||a.length)&&question(r,i)))
  await guide(holes)
  const replies=[],answers=[]
  for(let i=0;i<3;i++){
    const r=holes[i],q=question(r,i)
    const panel=el('.missing details')
    await panel.waitFor()
    const title=await panel.locator('p').innerText()
    const labels=await panel.locator('[data-answer]').evaluateAll(bs=>bs.map(b=>b.dataset.answer))
    check(title.includes(r.title)&&same(labels,q.choices.map(x=>x.value)),'wrong question',{i,title})
    replies.push({i,title,labels,open:await panel.evaluate(e=>e.open)})
    const [x,y]=q.choices
    const pick=i===0?(q.choices.find(v=>v.value.endsWith('switch'))||y):y
    answers.push('?'+pick.value)
    if(i===0)await take('.missing details','required')
    await hit('.missing [data-answer="'+pick.value+'"]')
  }
  obs.questions=replies
  const picked=await receipt('three-answers',answers,true)
  obs.answered=picked.visible
  check(same(picked.names,holes.map(r=>r.title)),'lost title after questions')
  await hit('#undo')
  check((await text('.missing details p')).includes(holes[2].title),'undo answer went to wrong question')
  await hit('#redo')
  await receipt('redo-answer',answers)
  obs.answeredTraits=[]
  for(const i of [0,1,2]){
    await trait(i)
    const marked=await p.locator('#trait-list [aria-pressed=true]').count()
    const choices=await p.locator('#trait-list button').evaluateAll(bs=>bs.map(b=>b.dataset.trait))
    obs.answeredTraits.push({i,answer:answers[i],marked,choices,intro:await text('#trait-intro')})
    if(i===2)await snap('no-current')
    await hit('#trait [data-close]')
  }
  await p.reload()
  await receipt('refresh-answers',answers)
}

async function desktop(){
  await hit('#guide')
  await layout(0,'initial')
  const term=labels.traverse
  await search(term)
  const any=await listing()
  const mismatch=any.find(x=>x.key&&!x.key.startsWith('traverse.')&&expected(byId.get(x.id),0,'traverse'))
  obs.search={query:term,total:await text('#found'),first:any.length,others:any.filter(x=>!x.key.startsWith('traverse.')).length}
  const r=byId.get((mismatch||any.find(x=>x.key!==byId.get(x.id).available[0][0].key)||any[0]).id)
  obs.search.example={title:r.title,result:await text(result(r))}
  await take('#choose','all-search')
  await hit(result(r))
  await hit('#prior')
  obs.returned={filter:await text('#filters [aria-pressed=true]'),query:await el('#query').inputValue()}
  await filter('traverse')
  await search(term)
  const actual=await listing()
  obs.search.classified={total:await text('#found'),first:actual.length,other:actual.filter(x=>!x.key.startsWith('traverse.')).length}
  await take('#choose','filtered-search')
  await search(r.title)
  obs.search.example.withCategory=await text(result(r))
  await hit(result(r))
  await filter('ink')
  obs.ink={before:await text('#found')}
  await search(labels.ink)
  obs.ink.after=await text('#found')
  await take('#choose','ink-search')
  await hit('#choose [data-close]')
  const safe=profiles.filter(r=>r.available.every(a=>a[0]?.mode==='dossier'))
  const fixed=safe.slice(0,3)
  const absent=profiles.find(r=>!r.available[0].length&&r.available[1].length&&r.available[2].length)
  await hit('#guide')
  await filter('grounded')
  await search(absent.title)
  obs.notInFilter={search:await el('#query').inputValue(),found:await text('#found'),clear:await text('#clear')}
  await hit('#clear')
  obs.notInFilter.result=await text(result(absent))
  check(await el('#query').inputValue()===absent.title,'lost name removing filter')
  await hit(result(absent))
  await choose(1,fixed[1],'',true)
  await choose(2,fixed[2],'',true)
  const missingPanel=await text('.missing details p')
  obs.order={before:missingPanel}
  if(await show('[data-reorder]')){
    const exp=plan([absent.id,fixed[1].id,fixed[2].id]).alternatives[0]
    obs.order.button=await text('[data-reorder]')
    await hit('[data-reorder]')
    const after=await receipt('reorder')
    obs.order.after=after.names
    check(same(after.data.ids,exp),'wrong reorder')
    await hit('#undo')
    check(await text('.missing details p')===missingPanel,'undo reorder lost question')
    await hit('#redo')
    await receipt('redo-reorder',after.got)
  }
  const sameGroup=profiles.find(r=>!fixed.includes(r)&&r.available[0].some((v,j)=>j&&r.available[0].slice(0,j).some(w=>w.engine===v.engine)))
  const v2=sameGroup.available[0].find((v,j,vs)=>vs.slice(0,j).some(w=>w.engine===v.engine))
  const three=[sameGroup,...fixed.slice(1)]
  const keys=await guide(three,[v2.engine,'',''],{prev:true,exclusion:true})
  await receipt('intersection',keys)
  await trait(0)
  obs.multi={title:sameGroup.title,primary:keys[0],next:v2.key,pressed:await el('#trait-list [aria-pressed=true]').getAttribute('data-trait')}
  await hit('[data-trait="'+v2.key+'"]')
  const switched=keys.with(0,v2.key)
  await receipt('intersection-next',switched,true)
  await trait(0)
  obs.multi.reopened=await el('#trait-list [aria-pressed=true]').getAttribute('data-trait')
  check(obs.multi.reopened===v2.key,'trait not remembered')
  await hit('#trait [data-close]')
  await role(0)
  await filter(v2.engine)
  await search(sameGroup.title)
  obs.multi.again=await text(result(sameGroup))
  await hit('#choose [data-close]')
  const weak=profiles.find(r=>question(r,0)&&r.available[0][0]?.proof.decision==='confirm'&&question(r,0).choices.every(c=>r.available[0].every(v=>v.engine!==c.value.split('.')[0])))
  const weakArt=profiles.find(r=>r!==weak&&r.available[1].length===1&&r.available[1][0].proof.decision==='confirm'&&question(r,1))
  const weakFeel=profiles.find(r=>r!==weak&&r!==weakArt&&r.available[2].length===1&&r.available[2][0].proof.decision==='confirm'&&question(r,2))
  const allWeak=[weak,weakArt,weakFeel]
  const before=await guide(allWeak)
  await receipt('all-weak',before)
  obs.weak={titles:allWeak.map(r=>r.title),before,questions:[],visiblePrompts:await p.locator('#consult details').count()}
  const afterKeys=before.slice()
  for(const [i,row] of allWeak.entries()){
    await hit('#consult summary')
    const q=question(row,i),x=q.choices.at(-1),copy=await text('#consult details p')
    check(copy.includes(row.title),'optional question wrong role',copy)
    obs.weak.questions.push({copy,reply:x.value})
    await hit('#consult [data-answer="'+x.value+'"]')
    afterKeys[i]='?'+x.value
    await receipt('answer-'+i,afterKeys)
  }
  obs.weak.after=await selected()
  obs.weak.promptAfter=await show('#consult details')
  await take('#roles','author-roles')
  await trait(0)
  obs.weak.choices=await p.locator('#trait-list button').evaluateAll(bs=>bs.map(b=>[b.dataset.trait,b.getAttribute('aria-pressed')]))
  obs.weak.intro=await text('#trait-intro')
  await take('#trait','author-lost')
  await hit('#trait [data-close]')
  await hit('#undo')
  await receipt('undo-optional',afterKeys.with(2,before[2]))
  await hit('#redo')
  await receipt('redo-optional',afterKeys)
  const recent=await selected()
  await hit('#guide')
  await filter('grounded')
  await hit('#list .show-more')
  obs.more=await p.locator('#list [data-choice]').count()
  await hit('#choose [data-close]')
  check(same(await selected(),recent),'guide cancel discarded edits')
  const pilot=profiles.find(x=>x.available[0].some(v=>v.engine==='drive'&&v.proof.decision==='pass'&&v.origin==='百科动作'&&!v.cues.some(c=>/驾驶|过弯|车辆|赛车/.test(c))))
  if(pilot){
    await role(0);await filter('drive');await search(pilot.title)
    const v=expected(pilot,0,'drive')
    obs.semantic={...short(pilot,0,v),cues:v.cues,decision:v.proof.decision,card:await text(result(pilot))}
    await take('#choose','semantic')
    await hit('#choose [data-close]')
  }
}

async function edges(){
  const pool=profiles.filter(r=>r.available.every(a=>a.length))
  const fixed=pool.filter(r=>r.available.every(a=>a[0].mode==='dossier'))
  await hit('#guide')
  await layout(0,'fresh')
  await search(labels.traverse)
  const before=(await listing()).find(x=>x.key&&!x.key.startsWith('traverse.')&&expected(byId.get(x.id),0,'traverse'))
  const target=before||(await listing()).find(x=>x.key!==byId.get(x.id).available[0][0].key)|| (await listing())[0]
  const a=byId.get(target.id)
  const b=pool.find(r=>r!==a&&r.available[0].some(v=>v.engine!==r.engine)&&r.available[1].some(v=>v.world!==r.world))
  const c=fixed.find(r=>r!==a&&r!==b)
  const world=b.available[1].find(v=>v.world!==b.world).world
  const direction=b.available[0].find(v=>v.engine!==b.engine).engine
  await hit(result(a))
  const second=await choose(1,b,world,true)
  const third=await choose(2,c,'',true)
  await receipt('search-only',[target.key,second,third])
  const first=expected(a,0,'traverse').key
  await role(0)
  await filter('traverse')
  await search(a.title)
  if(await el(result(a)).isDisabled())await hit('#choose [data-close]')
  else await hit(result(a))
  const original=[first,second,third]
  await receipt('search-filtered',original)
  const incoming=await choose(0,b,direction)
  obs.swap1=await text('#swap p')
  await hit('#confirm-swap')
  const reversed=[incoming,a.available[1][0].key,third]
  await receipt('reverse',reversed)
  await choose(0,a,'traverse')
  obs.swap2=await text('#swap p')
  await snap('swap-back')
  await hit('#confirm-swap')
  const again=await receipt('again')
  obs.roundtrip={sameTitles:same(again.names,[a.title,b.title,c.title]),before:original,again:again.got,primaryOfB:b.available[1][0].key}
  await hit('#undo')
  await receipt('undo-again',reversed)
  await hit('#undo')
  await receipt('undo-reverse',original)
  await hit('#guide')
  await choose(0,a,'traverse',true)
  await choose(1,b,world,true)
  await hit('#prior')
  obs.prior={title:await text('#choose-title'),picked:await text('#picked'),active:await text('#filters [aria-pressed=true]')}
  await hit('#prior')
  obs.prior.empty=await el('#query').inputValue()
  await search(a.title)
  obs.prior.cardAfter=await text(result(a))
  await hit(result(a))
  await choose(1,b,world,true)
  await choose(2,c,'',true)
  const againGuide=await receipt('prior-reselect')
  obs.prior.result=againGuide.got
  const go=async ids=>{
    await p.goto(url+'?ids='+ids.join(','),{waitUntil:'domcontentloaded'})
    await el('.missing').waitFor()
    await p.waitForTimeout(450)
  }
  await go([a.id,a.id,c.id])
  obs.duplicateLink={notice:await text('#notice'),reason:await text('.missing p'),actualArt:a.available[1][0]?.key}
  await take('.missing','duplicate')
  await choose(1,b,world)
  await receipt('filled-duplicate',[a.available[0][0].key,second,third])
  await go(['',b.id,c.id])
  obs.empty={notice:await text('#notice'),reason:await text('.missing p')}
  await choose(0,a,'traverse')
  await receipt('filled-null',[first,b.available[1][0].key,third])
  await hit('#undo')
  obs.empty.undo=await text('.missing p')
  await hit('#redo')
  await receipt('redo-null',[first,b.available[1][0].key,third])
  const r=profiles.find(row=>row.available.every(a=>!a.length))
  if(r){
    await guide([r,b,c],['',world,''])
    await hit('.missing [data-answer]')
    const answer=await receipt('manual-before-swap')
    await choose(0,b,direction)
    obs.swapWithMissing={warning:await text('#swap p'),old:answer.got}
    await hit('#confirm-swap')
    obs.swapWithMissing.now=await text('.missing details p')
    check(obs.swapWithMissing.now.includes(r.title),'question after manual swap')
    await hit('#undo')
    await receipt('undo-manual-swap',answer.got)
  }
}

async function mobileTest(){
  await hit('#guide')
  await filter('traverse')
  await search(labels.traverse)
  await hit('#list .show-more')
  const list=await listing()
  const card=list.find((x,j)=>j>=56&&byId.get(x.id).engine!=='traverse')
  const r=byId.get(card.id)
  const state=()=>p.evaluate(()=>({
    left:document.querySelector('#filters').scrollLeft,top:document.querySelector('#list').scrollTop,
    filter:document.querySelector('#filters [aria-pressed=true]').innerText,query:document.querySelector('#query').value,
    count:document.querySelectorAll('#list [data-choice]').length
  }))
  await el(result(r)).scrollIntoViewIfNeeded()
  const before=await state()
  await hit(result(r))
  await hit('#prior')
  await p.waitForTimeout(100)
  const after=await state()
  obs.scroll={before,after,card:await text(result(r))}
  check(before.top>0&&same(before,after)&&obs.scroll.card.includes('上次选择'),'scroll/filter/selection not restored',obs.scroll)
  await snap('back')
  await hit(result(r))
  await search(labels.traverse)
  obs.cross=await text('#found')
  check(obs.cross.includes(roles[0])&&obs.cross.includes(roles[1]),'cross-role search not labelled',obs.cross)
  await search('街机像素')
  const pixel=(await listing()).find(x=>byId.get(x.id).available[1][0]?.key!==x.key)
  check(pixel.key.endsWith('.pixel'),'specific look missed')
  await hit(result(byId.get(pixel.id)))
  await search('留白')
  const slow=(await listing()).find(x=>byId.get(x.id).available[2][0]?.key!==x.key)
  check(slow.key.endsWith('.think'),'specific tempo missed')
  await hit(result(byId.get(slow.id)))
  await receipt('look-and-tempo',[card.key,pixel.key,slow.key],true)
  const weak=[]
  for(const i of [0,1,2])weak.push(profiles.find(x=>!weak.includes(x)&&question(x,i)&&x.available[i][0]?.proof.decision==='confirm'&&(i===0||x.available[i].length===1)))
  await guide(weak)
  const answers=[]
  for(const [i,row] of weak.entries()){
    await hit('#consult summary')
    const value=question(row,i).choices[0].value
    await hit('#consult [data-answer="'+value+'"]')
    answers.push('?'+value)
    await ready()
  }
  const own=await receipt('authored',answers)
  check(readRecipe(own.data).coverage==='custom','author choice promoted')
  const keys=answers.slice()
  for(const [i,row] of weak.entries()){
    await trait(i)
    check(await el('#trait-list [aria-pressed=true]').getAttribute('data-trait')===answers[i],'answer unmarked',i)
    const changed='?'+question(row,i).choices.at(-1).value
    await hit('[data-trait="'+changed+'"]')
    keys[i]=changed
    const next=await receipt('reanswer-'+i,keys)
    check(next.visible[i].tag.includes('自定')&&readRecipe(next.data).selections[i].mode==='custom','answer promoted',i)
  }
  await p.reload()
  await receipt('after-reload',keys)
  await hit('#undo')
  await receipt('reanswer-undo',keys.with(2,answers[2]))
  await hit('#redo')
  await receipt('reanswer-redo',keys)
  await trait(1)
  await hit('[data-trait="'+weak[1].available[1][0].key+'"]')
  const old=await receipt('return-to-weak',keys.with(1,weak[1].available[1][0].key))
  check(old.visible[1].tag.includes('联想')&&readRecipe(old.data).tentative.includes(1),'weak promoted',old.visible)
  await take('#roles','weak')
  const holes=[]
  for(const i of [0,1,2])holes.push(profiles.find(x=>!holes.includes(x)&&!x.available[i].length))
  const oldKeys=['@jump.sweep','@neon','@snap']
  const legacy={version:1,ids:holes.map(r=>r.id),options:{difficulty:'easy',target:3,seed:7,picks:oldKeys}}
  await el('#file').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))})
  await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('还原'))
  const restored=await receipt('legacy-manual',oldKeys)
  for(const i of [0,1,2]){
    await trait(i)
    check(await el('#trait-list [aria-pressed=true]').getAttribute('data-trait')===oldKeys[i],'legacy key missing',i)
    await hit('#trait [data-close]')
  }
  check(restored.data.applied.seed===7&&restored.data.applied.target===3,'legacy metadata changed')
}


async function integration(){
  const initial=await receipt('initial')
  await hit('#compare')
  await el('#compare-dialog[open]').waitFor()
  await hit('#compare-dialog [data-compare-slot="1"]')
  check(await p.locator('#compare-dialog canvas').count()===2,'comparison canvases absent')
  await hit('#compare-dialog [data-adopt]')
  const adopted=await receipt('adopt-art')
  check(adopted.got[0]===initial.got[0]&&adopted.got[2]===initial.got[2]&&adopted.names[1]!==initial.names[1],'compare changed wrong role')
  await hit('#undo')
  await receipt('undo-adopt',initial.got)

  // Launch only public product samples, in isolated session history.
  const {samples}=await import('../../../../studio/highlights/tasting/launch.mjs')
  const slug=samples.keys().next().value
  await p.goto(url+'?sample='+slug,{waitUntil:'domcontentloaded'})
  await ready()
  check(await show('#sample-panel'),'missing sample panel')
  await hit('#route')
  const sample=await receipt('sample-edited')
  await p.reload()
  const resumed=await receipt('sample-refreshed',sample.got)
  check(same(sample.data.applied,resumed.data.applied)&&await show('#sample-panel'),'sample lost')
  obs.sampleState=await text('#save-state')
  await Promise.all([p.waitForEvent('domcontentloaded'),hit('#sample-panel a[href="/studio/forge/"]')])
  await ready()
  obs.returnedSample={panel:await show('#sample-panel'),save:await text('#save-state')}
  const own=await receipt('return-main',initial.got)
  check(same(own.data.applied,initial.data.applied)&&!await el('#redo').isDisabled()&&!await show('#sample-panel'),'sample overwrote main')
  await hit('#redo')
  await receipt('redo-adopt',adopted.got)
  const {feed,toPath}=await import('../../../../studio/highlights/model.mjs')
  const post=feed[0]
  await p.goto(origin+toPath(post.recipe,post.id),{waitUntil:'domcontentloaded'})
  await ready()
  check(await show('#remix-panel'),'remix not opened')
  const source=await receipt('source')
  await hit('#looks [data-quick="world"]')
  const remix=await receipt('remix')
  check(remix.data.applied.world!==source.data.applied.world&&remix.got[0]===source.got[0],'bad remix')
  await hit('#undo')
  await receipt('undo-remix',source.got)
  await hit('#redo')
  await hit('[data-independent]')
  await ready()
  check(!await show('#remix-panel'),'source not detached')
  await receipt('detached',remix.got)
  const portable=await download('portable')
  const disk=temp+'portable.html'
  const {writeFileSync}=await import('node:fs')
  writeFileSync(disk,portable)
  const offline=await browser.newContext({offline:true,acceptDownloads:true,viewport:{width:390,height:844}})
  try{
    const q=await offline.newPage()
    q.setDefaultTimeout(5000)
    await q.goto(pathToFileURL(disk).href)
    const diff=q.locator('[data-change=difficulty]')
    await diff.selectOption('hard')
    const [dl]=await Promise.all([q.waitForEvent('download'),q.locator('#download').click()])
    const config=JSON.parse(readFileSync(await dl.path(),'utf8').match(/id="zc-config">(.+?)<\/script>/)[1])
    obs.offlineEditor=config
    check(config.difficulty==='hard'&&config.engine===remix.data.applied.engine,'offline editor did not apply change')
  }finally{await offline.close()}
}

