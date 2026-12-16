// One public first-use journey at a time. Fresh, isolated browser. Local GET only.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {draw,specs,sha,population} from '../trio-lab/roles.mjs'
import {records} from '../../../library/live-catalog.mjs'
const publicRows=new Map(records.map(x=>[x.id,x]))
import {readRecipe} from '../../../studio/forge/all.mjs'
const name=process.argv[2]||'fix'
if(!Object.hasOwn(specs,name))throw Error('Use direct, fix, check, double or mixed')
const seed=Number(process.argv[3]||20261215+Object.keys(specs).indexOf(name))
const example=draw(name,seed),{rows,width,height}=example,mobile=width<800
const path=s=>fileURLToPath(new URL(s,import.meta.url))
const temp=path('../../../.local/trio-retest/')
mkdirSync(temp,{recursive:true})
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const files=['studio/index.html','studio/studio.mjs','studio/atlas.css','studio/forge/atlas.css','studio/forge/atlas.mjs',
  'studio/forge/index.html','studio/forge/forge.css','studio/forge/all.mjs','studio/forge/app.mjs','studio/forge/intent.mjs',
  'studio/forge/runtime.mjs','studio/forge/picker.mjs','studio/forge/resume.mjs','studio/forge/brief-ui.mjs','studio/forge/brief.mjs','fusion/weave/catalog.mjs','fusion/questions/index.mjs']
const versions=()=>Object.fromEntries(files.map(file=>[file,sha(readFileSync(path('../../../'+file)))]))
const data={example,name,started:new Date().toISOString(),catalog:population().checksum,versions:versions(),observed:{},
  aliases:[],actions:[],states:{},receipts:{},offline:{},errors:[],limits:[],pictures:[]}
const origin='http://127.0.0.1:47361'
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',downloadsPath:temp,
  args:['--disable-background-networking','--no-first-run','--disable-sync','--mute-audio']})
data.chrome=browser.version()
const device={isMobile:mobile,hasTouch:mobile,viewport:{width,height},locale:'zh-CN',serviceWorkers:'block',deviceScaleFactor:1}
const context=await browser.newContext({...device,acceptDownloads:true})
await context.route('**/*',route=>{
  const u=new URL(route.request().url())
  if(u.origin===origin&&/^\/(studio|library|production|fusion|media|covers|research|lab|api)\//.test(u.pathname)&&
      !/(?:\/\.|checks|benchm|aud[i]t|reserved|blind|private)/i.test(u.pathname)&&/^(?:GET|HEAD)$/.test(route.request().method()))return route.continue()
  if(['data:','blob:'].includes(u.protocol))return route.continue()
  return route.abort()
})
const page=await context.newPage()
page.setDefaultTimeout(5500)
page.on('pageerror',e=>data.errors.push(e.message))
page.on('response',async r=>{
  const u=new URL(r.url()),file=u.pathname.slice(1).replace(/\/$/,'/index.html')
  if(u.origin!==origin||!files.includes(file)||!r.ok())return
  try{const digest=sha(await r.body());data.observed[file]??=[];if(!data.observed[file].includes(digest))data.observed[file].push(digest)}catch{}
})
const wait=async(ms=126)=>page.waitForTimeout(ms)
const loc=(s,p=page)=>typeof s==='string'?p.locator(s).first():s
const visible=async s=>loc(s).isVisible()
const shot=async (id,p=page)=>{
  const file=name+'-'+id+'.jpg'
  await p.screenshot({path:path(file),animations:'disabled',quality:83})
  data.pictures.push(file)
}
async function position(el){
  return el.evaluate(e=>{
    const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
    const top=document.elementFromPoint(x,y)
    return {x:Math.round(x),y:Math.round(y),w:Math.round(b.width),h:Math.round(b.height),
      inView:y>=0&&y<innerHeight&&x>=0&&x<innerWidth,clear:!!top&&e.contains(top),
      covered:top&&!e.contains(top)?(top.closest('#weave-dock,.dock')?'dock':top.closest('header,dialog,.sheet-bottom')?.className||top.id||top.localName):null}
  })
}
async function hit(s,action,p=page){
  const el=loc(s,p)
  await el.waitFor({state:'visible'})
  const before=await position(el)
  if(!before.clear){
    await el.evaluate(e=>e.scrollIntoView({block:'center',inline:'center',behavior:'instant'}));await p.waitForTimeout(85)
  }
  const at=await position(el)
  const point=await el.evaluate(e=>{
    const r=e.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2)
    return {x,y,hit:e.contains(document.elementFromPoint(x,y)),label:(e.getAttribute('aria-label')||e.innerText).slice(0,86)}
  })
  data.actions.push({action,before,at,point})
  if(action==='repair.confirm')await shot('submit')
  if(mobile)await el.tap()
  else await el.click()
  await p.waitForTimeout(73)
}
async function record(label,photo=false){
  await wait()
  const state=await page.evaluate(()=>{
    const el=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
    const val=e=>e?.getClientRects().length?e.innerText.trim():''
    const info=e=>{
      if(!e?.getClientRects().length||e.closest('details:not([open])')&&e.localName!=='summary')return null
      const b=e.getBoundingClientRect()
      return {text:val(e).slice(0,320),top:Math.round(b.top),bottom:Math.round(b.bottom),full:b.top>=0&&b.bottom<=innerHeight,
        h:Math.round(b.height),cut:e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1}
    }
    const each=s=>all(s).map(info).filter(Boolean)
    const one=s=>info(el(s))
    return {path:location.pathname,width:document.documentElement.scrollWidth,y:Math.round(scrollY),pageHeight:document.documentElement.scrollHeight,
      title:val(el('#name')),outside:one('#outside-match'),sample:one('#sample-panel'),copy:one('#copy-original'),
      canRedo:el('#redo')?!el('#redo').disabled:null,canUndo:el('#undo')?!el('#undo').disabled:null,
      dockAction:one('#weave-dock .primary'),sourceTag:each('#sheet .weave-picks .origin'),
      active:val(el('#active')),dock:one('#weave-dock'),dockNames:each('#weave-dock .tray b'),
      roles:each('#roles .reference'),scope:one('#scope'),notice:one('#notice'),missing:one('.missing'),answer:each('[data-answer]'),groups:each('.role-question .question-heading'),asked:each('.role-question p'),commit:one('[data-commit-answers]'),readyToApply:el('[data-commit-answers]')?.disabled===false,filled:each('[data-answer][aria-pressed=true]'),
      help:one('#consult'),details:one('#explain'),start:one('[data-start]'),undo:one('#undo'),export:one('#html'),
      play:el('.zcplay')?.dataset.state||'',saved:val(el('#save-state')),firstPrompt:one('.missing summary'),
      exportEnabled:el('#html')?!el('#html').disabled:null,search:one('#total'),activeFilters:one('#active-filters'),
      entry:el('#weave-dock .primary')?.getAttribute('href'),assign:each('#sheet [data-do=use-forge]'),
      clippedNotes:each('#sheet .weave-picks button span small:last-child').filter(v=>v.cut),
      dialog:one('dialog[open] h2'),ctas:each('.missing button:not([data-answer]),#consult summary,#explain summary')}
  })
  data.states[label]=state
  if(photo)await shot(label)
  console.log(label,state.title,state.play,state.saved,state.answer.length)
  return state
}
async function atlas(){
  await page.goto(origin+'/studio/',{waitUntil:'domcontentloaded'})
  await hit('nav [data-do="browse"]','atlas.open')
  await loc('#weave-dock .tray').waitFor()
  await record('start',mobile)
  for(const r of rows){
    const {slot:i,title,id}=r
    if(name==='fix'||name==='double')await hit('#weave-dock [data-do="find-role"][data-i="'+i+'"]','atlas.focus'+i)
    await hit('#query','atlas.search'+i)
    const g=publicRows.get(id)
    // Test a known exact title and any matching public alternate names, in the real filter.
    if(r.tier==='missing'&&['fix','double'].includes(name)){
      const matches=Array.from(new Set([g.en,...g.aliases||[],title])).filter(Boolean)
      const latin=matches.find(x=>/^[a-z0-9 ]{2,6}$/i.test(x)&&x!==g.en)
      const han=matches.find(x=>/[\u3400-\u9fff]/.test(x)&&x!==title&&x!==g.en)
      const probes=[g.en,latin,han]
      for(const probe of new Set(probes.filter(x=>x&&x!==title))){
        await loc('#query').fill(probe);await wait(210)
        const box='#outside-match [data-do="detail"][data-id="'+id+'"]'
        const j=data.aliases.length
        const a={slot:i,title,probe,button:await visible(box),message:await visible('#outside-match')?await loc('#outside-match').innerText():'',opened:null}
        data.aliases.push(a)
        if(a.button){
          await hit(box,'alias.open'+j)
          await loc('#sheet[open]').waitFor()
          a.opened=(await loc('#sheet-title').innerText()).trim()
          await hit('#sheet [data-do="close"]','alias.close'+j)
          await loc('#sheet').waitFor({state:'hidden'})
        }else await shot('aliasMissing'+j)
      }
    }
    await loc('#query').fill(title)
    await wait(225)
    const outside='#outside-match [data-do="detail"][data-id="'+id+'"]'
    const named=await visible(outside)
    const key=named?outside:'#results [data-do="detail"][data-id="'+id+'"]'
    if(named)await record('exact'+i,true)
    if(!await visible(key)&&await visible('#results [data-do="keyword-only"]')){
      await record('filter'+i,true)
      await hit('#results [data-do="keyword-only"]','atlas.cancelFilter'+i)
    }
    if(!await visible(key)&&await visible('[data-do="clear"]')){
      await record('noExact'+i,true)
      await hit('[data-do="clear"]','atlas.clear'+i)
      await loc('#query').fill(title);await wait(225)
    }
    await hit(key,named?'atlas.outside'+i:'atlas.result'+i)
    await loc('#sheet[open]').waitFor()
    await record('detail'+i,i===0||r.tier!=='pass')
    await hit('#sheet [data-do="use-forge"][data-i="'+i+'"]','atlas.assign'+i)
    await loc('#sheet').waitFor({state:'hidden'})
  }
  await record('assembled',true)
  await hit('#weave-dock .primary','atlas.go')
  await page.waitForURL('**/studio/forge/**')
}
async function stage(){
  await loc('#player .missing,#player .zcplay').waitFor()
  if(await visible('#player .zcplay'))await loc('#html:enabled').waitFor()
}
async function repair(){
  await stage()
  await record('arrival',true)
  if(await visible('.missing'))await loc('#roles').screenshot({path:path(name+'-rolesMissing.jpg'),quality:82}).then(async()=>{data.pictures.push(name+'-rolesMissing.jpg');await page.evaluate(()=>window.scrollTo(0,0));await wait()})
  if(await visible('.missing [data-commit-answers]')){
    const panels=page.locator('.missing .role-question')
    const n=await panels.count()
    for(let j=0;j<n;j++){
      const options=panels.nth(j).locator('[data-answer]')
      const keep=panels.nth(j).locator('[data-current-idea]')
      const btn=await keep.count()?keep.first():options.nth(Math.floor(await options.count()/2))
      await hit(btn,'repair.'+await btn.getAttribute('data-answer'))
      await record('replied'+j,true)
    }
    await hit('.missing [data-commit-answers]','repair.confirm')
    await stage();await record('committed',true)
  }
  for(let j=0;j<3&&await visible('#player .missing');j++){
    const replies=page.locator('.missing [data-answer],#consult [data-answer]').filter({visible:true})
    const n=await replies.count()
    if(!n)throw Error('No reply in current missing-role UI. Re-inspect the changed UI.')
    const btn=replies.nth(Math.floor(n/2))
    await hit(btn,'repair.'+await btn.getAttribute('data-answer'))
    await stage()
    await record('replied'+j,true)
  }
  if(await visible('.missing'))throw Error('Still missing')
  if((name==='direct'||name==='check')&&await visible('#consult summary')){
    await hit('#consult summary','check.open');await record('question',true)
    await loc('#consult').screenshot({path:path(name+'-answers.jpg'),quality:83});data.pictures.push(name+'-answers.jpg')
    await hit('#consult summary','check.cancel')
  }
}


async function demo(tag,p=page){
  await hit('[data-start]',tag+'.start',p)
  await p.locator('.zcplay[data-state=playing]').waitFor()
  const player=p.locator('.zcplay'),keys=player.locator('[data-key]').filter({visible:true})
  const active=await keys.count()
  if(mobile&&active){
    const btn=keys.nth(Math.min(1,active-1))
    await hit(btn,tag+'.input.'+await btn.getAttribute('data-key'),p)
  }else{
    await p.keyboard.press('ArrowRight',{delay:145})
    data.actions.push({action:tag+'.ArrowRight'})
  }
  await p.waitForTimeout(175)
  const step={state:await player.getAttribute('data-state'),controls:active,instructions:await p.locator('[data-instructions]').innerText()}
  if(p===page)await record(tag,false)
  else await shot(tag,p)
  if(step.state==='playing')await hit('[data-pause]',tag+'.pause',p)
  step.stopped=await player.getAttribute('data-state')
  return step
}
async function fetchDownload(id,label){
  const [d]=await Promise.all([page.waitForEvent('download',{timeout:11000}),hit('#'+id,label)])
  const v=readFileSync(await d.path())
  await d.delete()
  return v
}
async function receipt(tag){
  const r=JSON.parse((await fetchDownload('json','receipt.'+tag)).toString())
  const p=readRecipe(r)
  const receipt={ids:r.ids,picks:r.options.picks,config:r.applied,hash:r.sha256,source:p.selections.map(v=>[v.key,v.rule,v.mode,v.proof?.decision]),status:p.status}
  data.receipts[tag]=receipt
  return receipt
}
async function modify(){
  const current=data.receipts.initial.source[1][0]
  await hit('[data-edit-trait="1"]','change.art')
  await loc('#trait[open]').waitFor()
  const options=page.locator('#trait [data-trait]')
  const values=await options.evaluateAll(xs=>xs.map(e=>[e.dataset.trait,e.innerText.split('\n')[0],e.getAttribute('aria-pressed')]))
  data.art=values
  const available=values.filter(([k])=>k!==current&&!k.startsWith('@')&&!k.startsWith('?'))
  const choice=available.find(([k])=>k.split('.')[0]!==current.split('.')[0])||available[0]||values.find(([k])=>k!==current)
  if(!choice)throw Error('No alternate art offered')
  await hit(options.nth(values.indexOf(choice)),'change.chooseArt')
  await stage();await record('changed',true)
  await receipt('changed')
  await hit('#undo','change.undo');await stage();await record('undone')
  await receipt('undone')
  {
    await hit('#redo','proof.redo');await stage();await receipt('beforeReturnRedo');await hit('#undo','proof.unchange');await stage()
  }
}
async function offline(){
  const bytes=await fetchDownload('html','export.html')
  const disk=temp+name+'-offline.html'
  writeFileSync(disk,bytes)
  const c=await browser.newContext({...device,offline:true})
  try{
    const p=await c.newPage()
    p.setDefaultTimeout(6400)
    p.on('pageerror',e=>data.errors.push('offline '+e.message))
    await p.goto(pathToFileURL(disk).href)
    await p.locator('canvas').waitFor()
    const config=bytes.toString().match(/,createScene,(\{[^<]*\}),createGestures\)/)
    data.offline={config:config&&JSON.parse(config[1]),hash:sha(bytes),...(await demo('offline',p))}
  }finally{await c.close()}
}
async function returnToDesk(prefix){
  await hit('nav a[href*="#browse"]',prefix+'.browse')
  await loc('#weave-dock .tray').waitFor()
  await record(prefix+'Dock',true)
  await hit('#weave-dock .primary',prefix+'.dock')
  await page.waitForURL('**/studio/forge/**')
  await stage();return await record(prefix+'Resume',true)
}
async function copyRoundTrip(){
  const current=await returnToDesk('second')
  if(!current.copy)throw Error('No copy control at second resume')
  await hit('#copy-original','copy.create')
  await loc('#sample-panel').waitFor()
  await stage()
  await record('freshCopy',true)
  // Change the answer in the copy alone. The master retained its earlier choice and redo cursor.
  if(await visible('.missing')){
    await hit('.missing [data-answer]','copy.differentAnswer')
    await stage()
  }
  await receipt('copyBefore')
  await hit('#target [data-value="7"]','copy.target7')
  await stage()
  await hit('#difficulty [data-value="hard"]','copy.hard')
  await stage();await receipt('copyAfter')
  await page.reload({waitUntil:'domcontentloaded'});await stage()
  await record('copyReload',true);await receipt('copyReload')
  await hit('#sample-panel a:last-child','copy.return')
  await loc('#sample-panel').waitFor({state:'hidden'})
  await stage();await record('backMaster',true);await receipt('backMaster')
  await hit('#redo','copy.masterRedo')
  await stage();await record('masterRedo',true);await receipt('masterRedo')
  // Revisit the copy after modifying the master. Change it a second time and check both directions.
  await page.goBack({waitUntil:'domcontentloaded'})
  await loc('#sample-panel').waitFor()
  await stage();await record('copyAgain',true);await receipt('copyAgain')
  await hit('#route','copy.newSeed')
  await stage();await receipt('copyFinal')
  await hit('#sample-panel a:last-child','copy.returnFinal')
  await loc('#sample-panel').waitFor({state:'hidden'})
  await stage();await record('masterFinal',true);await receipt('masterFinal')
  await hit('#undo','copy.masterUndo')
  await stage();await receipt('masterUndo')
}
async function revisit(){
  const res=await returnToDesk('first')
  if(!res.exportEnabled)throw Error('Returned to blocked screen')
  await receipt('resume')
  await hit('#redo','return.redo');await stage();await record('redone',true);await receipt('redone')
  await hit('#undo','return.undo');await stage();await receipt('back')
  if(name==='fix')await copyRoundTrip()
}
try{
  await atlas()
  await repair()
  data.play=await demo('trial')
  await record('paused',true)
  await receipt('initial')
  await modify()
  await offline()
  await revisit()
}catch(e){
  data.limits.push(e.message.slice(0,800))
  console.log('stopped',e.message.slice(0,320))
  await record('stopped',true).catch(()=>{})
  process.exitCode=1
}finally{
  data.ended=new Date().toISOString()
  const last=versions()
  data.editedDuring=files.filter(k=>last[k]!==data.versions[k])
  writeFileSync(path(name+'.json'),JSON.stringify(data,null,2)+'\n')
  await browser.close()
}

