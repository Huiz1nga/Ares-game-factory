// Synthetic QA, real browser inputs. No storage writes or page modifications by the harness.
import {createRequire} from 'node:module'
import {mkdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {feed,toPath} from '../../../studio/highlights/model.mjs'
import {readRecipe,presets,profiles} from '../../../studio/forge/all.mjs'
import {samples} from '../../../studio/highlights/tasting/launch.mjs'
const path=s=>fileURLToPath(new URL(s,import.meta.url)), temp=path('./temporary/')
mkdirSync(temp,{recursive:true})
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const origin='http://127.0.0.1:47361',url=origin+'/studio/forge/'
const suite=process.argv[2],mobile=suite!=='share',width=({phone:390,tiny:320,share:1366,sample:360})[suite]
if(!width)throw Error('phone | tiny | share | sample')
const hash=b=>createHash('sha256').update(b).digest('hex')
const version=()=>Object.fromEntries(['studio/forge/app.mjs','studio/forge/intent.mjs','studio/forge/forge.css','studio/forge/all.mjs','studio/forge/compare.mjs','studio/highlights/share/index.mjs','fusion/weave/intent.mjs','studio/forge/runtime.mjs','studio/forge/index.html','studio/highlights/portable/editor.mjs'].map(s=>[s,hash(readFileSync(path('../../../'+s)))]))
const report={suite,start:new Date().toISOString(),versions:version(),viewport:{width,height:width===320?640:width===360?740:width===390?844:850},steps:{},receipts:{},extra:{},pageErrors:[],issues:[]}
const {steps,receipts,extra}=report
report.served={}
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-background-networking','--no-first-run','--disable-sync','--mute-audio'],downloadsPath:temp})
const context=await browser.newContext({acceptDownloads:true,viewport:report.viewport,locale:'zh-CN',deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'})
await context.route('**/*',r=>{
  const u=new URL(r.request().url())
  if(u.origin===origin&&!/^\/(?:checks|\.|private|scratch|vault)/i.test(u.pathname)&&['GET','HEAD'].includes(r.request().method()))return r.continue()
  if(['blob:','data:'].includes(u.protocol))return r.continue()
  return r.abort()
})
const page=await context.newPage()
page.setDefaultTimeout(10500)
report.browser=browser.version()
page.on('response',async r=>{
  const u=new URL(r.url())
  if(u.origin!==origin)return
  const name=u.pathname==='/studio/forge/'?'studio/forge/index.html':u.pathname.slice(1)
  if(!Object.hasOwn(report.versions,name)||!r.ok())return
  try{report.served[name]=hash(await r.body())}catch{}
})
page.on('pageerror',e=>report.pageErrors.push(e.message))
const q=s=>page.locator(s).first(),hit=async s=>mobile?q(s).tap():q(s).click()
const text=async s=>(await q(s).innerText()).trim(),shown=async s=>q(s).isVisible()
const shot=async name=>page.screenshot({path:path(suite+'-'+name+'.jpg'),quality:86,animations:'disabled'})
const center=async s=>q(s).evaluate(el=>el.scrollIntoView({block:'center'}))
const pause=async()=>page.waitForTimeout(140)
const ready=async()=>{await q('#player canvas').waitFor({state:'attached'});await q('#json:enabled').waitFor({state:'attached'});await pause()}
async function open(query=''){await page.goto(url+query,{waitUntil:'domcontentloaded'});await ready()}
async function check(name,picture){
  await pause()
  const s=await page.evaluate(()=>{
    const v=sel=>document.querySelector(sel),val=sel=>{const el=v(sel);return el&&el.getClientRects().length?el.innerText.trim():''}
    // A browser may round page scrolling to whole pixels. Measure the visible status text
    // itself, recording the outer box independently to expose any sub-pixel clipping.
    const notice=v('#notice'),box=notice.getBoundingClientRect(),range=document.createRange()
    range.selectNodeContents(notice)
    const messages=notice.getClientRects().length?[...range.getClientRects()].map(r=>[r.left,r.top,r.right,r.bottom]):[]
    const clip=[...document.querySelectorAll('button,summary,select,.ref-top span, .ref small,.ref b,h2,#scope,#notice,#trait-list,.author-design,dialog[open],#change,#active')].filter(el=>el.getClientRects().length&&el.clientWidth&&el.scrollWidth>el.clientWidth+1)
    return {viewport:[innerWidth,innerHeight,document.documentElement.scrollWidth],title:val('#name'),status:val('#active'),summary:val('#scope'),notice:val('#notice'),visibleNotice:messages.length>0&&messages.every(([x,y,r,b])=>x>=0&&y>=0&&r<=innerWidth&&b<=innerHeight),
      noticeBox:[box.top,box.bottom],noticeText:messages,
      noticeUncovered:(()=>{const e=v('#notice'),r=e.getBoundingClientRect();return !!r.height&&[r.top+2,r.bottom-2].every(y=>e.contains(document.elementFromPoint(r.left+r.width/2,y)))})(),
      rects:Object.fromEntries(['#notice','#read','#trait[open] [data-apply-design]','#scope','#keep','#player canvas'].map(sel=>[sel,v(sel)?.getClientRects().length?['top','bottom'].map(k=>Math.round(v(sel).getBoundingClientRect()[k])):null])),
      canSaveRemix:!v('#keep').disabled,history:val('#save-state'),change:val('#change'),version:val('#edit-label'),
      roles:[...document.querySelectorAll('#roles .reference')].map(r=>r.innerText.trim()),dialog:val('dialog[open] h2'),missing:val('.missing'),sample:val('#sample-panel'),clip:clip.slice(0,10).map(el=>[el.id||el.className||el.localName,el.innerText.slice(0,50),el.clientWidth,el.scrollWidth]),
      viewY:scrollY,editor:val('.author-design'),canExport:!v('#json').disabled,undo:!v('#undo').disabled,redo:!v('#redo').disabled}
  })
  steps[name]=s
  if(picture)await shot(name)
  console.log(name,s.history,s.dialog||s.title,s.notice?.slice(0,45),s.clip.length)
  return s
}
async function download(id){
  const [dl]=await Promise.all([page.waitForEvent('download',{timeout:12000}),hit('#'+id)])
  const b=readFileSync(await dl.path())
  await dl.delete()
  return b
}
async function receipt(name){
  await ready()
  const data=JSON.parse((await download('json')).toString())
  const p=readRecipe(data)
  receipts[name]={ids:data.ids,picks:data.options.picks,config:data.applied,sha256:data.sha256,keys:p.selections.map(v=>v.key),rules:p.selections.map(v=>v.rule),coverage:p.coverage}
  return data
}
async function reload(){await page.reload({waitUntil:'domcontentloaded'});await ready()}
async function edit(slot,code,name,pre=false,apply=true){
  await hit('[data-edit-trait="'+slot+'"]')
  const panel='#trait[open] .author-design',list=panel+' select'
  await q(panel).waitFor({state:'attached'})
  await pause()
  if(pre)await check(name+'-entry',true)
  if(!await q(panel).evaluate(e=>e.open))await hit(panel+' summary')
  const [base,key]=code.split('.')
  await page.locator(list).nth(0).selectOption(base)
  if(key&&!await page.locator(list).nth(1).isDisabled())await page.locator(list).nth(1).selectOption(key)
  await pause()
  extra[name+'-panel']=await q(panel).evaluate(el=>({
    selects:[...el.querySelectorAll('select')].map(s=>[s.value,s.selectedOptions[0].textContent,s.disabled]),
    label:el.querySelector('button').innerText,copy:el.querySelector('p').innerText,
    intro:document.querySelector('#trait-intro').innerText,pressed:document.querySelectorAll('#trait-list [aria-pressed=true]').length
  }))
  if(pre)await check(name+'-pending',true)
  if(!apply)return
  await hit('[data-apply-design="'+slot+'"]')
  await q('#trait').waitFor({state:'hidden'})
  await check(name+'-applied',pre)
}
async function file(data){
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),hit('#read')])
  await chooser.setFiles({name:'local-qa.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
  await pause()
}
async function viewer(name,id='portable'){
  const b=await download(id)
  const disk=temp+suite+'-'+name+'.html'
  writeFileSync(disk,b)
  const c=await browser.newContext({offline:true,viewport:report.viewport,hasTouch:mobile,isMobile:mobile})
  try{
    const p=await c.newPage();p.on('pageerror',e=>report.pageErrors.push('offline '+e.message));p.setDefaultTimeout(6000)
    await p.goto(pathToFileURL(disk).href)
    await p.locator('canvas').first().waitFor()
    const raw=await p.locator('body').innerText()
    const cfg=b.toString().match(/id="zc-config">([^<]*)</)?.[1]||b.toString().match(/,createScene,(\{[^<]*\}),createGestures\)/)?.[1]
    extra[name]={sha256:hash(b),cfg:cfg&&JSON.parse(cfg),text:raw.slice(0,420)}
    await p.screenshot({path:path(suite+'-'+name+'.jpg'),quality:83})
  }finally{await c.close();unlinkSync(disk)}
}

async function phone(){
  await open('?mode=drive')
  await receipt('before')
  await edit(0,'deduce.switch','play',true)
  await receipt('play')
  await edit(1,'ink.paper','art')
  await receipt('art')
  await edit(2,'weight.relaxed','feel')
  await ready();await center('#roles');await check('all',true)
  const saved=await receipt('all')
  await hit('#explain details:last-child summary');await center('#explain details:last-child')
  extra.explain=await text('#explain details:last-child');await shot('explain')
  await hit('#undo');await ready();await check('undo');await receipt('undo')
  await reload();await check('reloadUndo');await hit('#redo');await ready();await receipt('redo')
  await edit(0,'jump.switch','cancel',true,false)
  await hit('#trait [data-close]');await ready();await check('cancelled');await receipt('cancelled')
  await hit('#compare');await q('#compare-dialog[open]').waitFor()
  extra.comparison=await text('#compare-dialog')
  await shot('compare')
  await hit('#compare-dialog [data-close]');await ready();await receipt('afterCompare')
  await center('#read')
  await file({...saved,options:{...saved.options,picks:['~missing.no',...saved.options.picks.slice(1)]}})
  await page.waitForTimeout(1100)
  await check('invalid',true)
  // Record the actual post-import viewport without bringing messages into view ourselves.
  await receipt('invalid')
  await hit('#undo');await ready();await center('#read');await file(saved)
  await q('#notice').filter({hasText:/还原|有更新/}).waitFor()
  await ready();await check('imported',true);await receipt('imported')
  await viewer('offline','html')
}
async function tiny(){
  await open('?mode=drive')
  await edit(2,'flow.quick','quick',true)
  await receipt('quick')
  await edit(0,'pulse.switch','beat',true)
  await ready();await center('#roles');await check('afterBeat',true)
  await receipt('beat')
  await hit('[data-edit-trait="2"]')
  await q('#trait[open] .author-design[open]').waitFor()
  extra.untouched=await q('.author-design').evaluate(el=>({text:el.innerText,disabled:el.querySelector('button').disabled,values:[...el.querySelectorAll('select')].map(s=>s.value)}))
  await check('untouched',true)
  if(!extra.untouched.disabled){
    await hit('[data-apply-design="2"]');await ready()
    await check('noInput',true);await receipt('noInput')
    await edit(0,'jump.switch','latent')
    await ready();await center('#roles');await check('latent',true);await receipt('latent')
    await hit('#undo');await ready();await hit('#undo');await ready()
  }else await hit('#trait [data-close]')
  await ready();await check('unchangedClosed');await receipt('unchangedClosed')
  // Only the feel selector changes. No code writes to the disabled tempo control.
  await edit(2,'weight','newSpeed',true)
  await ready();await receipt('newSpeed')
  await reload();await receipt('newSpeedReload')
  await edit(0,'jump.switch','withNewFeel')
  await ready();await center('#roles');await check('withNewFeel',true);await receipt('withNewFeel')
  await viewer('withNewFeelOffline','html')
  await hit('#undo');await ready();await receipt('backToBeat')
  await hit('#redo');await ready();await receipt('feelRedo')
  await hit('#undo');await ready()
  await hit('#undo');await ready();await receipt('beforeSwap')
  await edit(0,'jump.switch','after')
  await ready();await center('#roles');await check('after',true);await receipt('after')
  await hit('#guide');await q('#choose[open]').waitFor()
  await hit('#list [data-choice]:not([disabled])')
  await check('stepTwo',true)
  await hit('#choose [data-close]');await ready();await check('exitGuide');await receipt('exitGuide')
}
async function share(){
  const item=feed.find(x=>x.config.engine==='drive')
  // Use N's actual public link, not a new encoding generated by the build under test.
  const link=JSON.parse(readFileSync(path('../author-desk/share.json'),'utf8')).extra.path
  if(!/^\/studio\/forge\/\?mix=[A-Za-z0-9_-]+$/.test(link))throw Error('bad local reference link')
  extra.currentEncodingMatches=link===toPath(item.recipe,item.id)
  extra.path=link
  await open(link.slice(link.indexOf('?')))
  await check('old',true);await receipt('old')
  await hit('#route');await ready();await center('#change');await check('onlySeed',true);await receipt('onlySeed')
  await hit('#undo');await ready();await receipt('undoSeed')
  const pattern=item.config.pattern==='sweep'?'switch':'sweep'
  await edit(0,'drive.'+pattern,'sameEngine')
  await ready();await check('sameEngine',true);await receipt('sameEngine')
  await hit('#route');await ready();await center('#change');await check('both',true);await receipt('both')
  await hit('#undo');await ready();await receipt('undoBoth')
  await edit(0,'drive.'+item.config.pattern,'returned')
  await ready();await check('returned',true);await receipt('returned')
  await hit('#undo');await ready()
  await edit(1,'ink.paper','sameArt')
  await ready();await edit(2,'flow.quick','sameTouch')
  await ready();await check('custom',true);await receipt('custom')
  await hit('#keep');await check('saved')
  extra.sheet=(await download('sheet')).toString().slice(0,1450)
  await viewer('portable')
  await hit('#original');await ready();await receipt('original')
  await hit('#undo');await ready();await receipt('undo')
  await hit('#looks a');await page.waitForURL('**/studio/highlights/?kind=mine')
  await q('a[href*="mix="]').waitFor({state:'attached'})
  extra.savedLinks=await page.locator('a[href*="mix="]').evaluateAll(xs=>xs.map(x=>[x.innerText,x.getAttribute('href')]).slice(0,4))
  await hit('a[href*="mix="]');await ready();await check('restored');await receipt('restored')
  await edit(0,'pulse.pulse','deskBeat')
  await ready();await receipt('deskBeat')
  await edit(2,'snap','deskLocked',true)
  await ready();await receipt('deskLocked')
  await edit(0,'drive.'+pattern,'deskReturn')
  await ready();await center('#roles');await check('deskReturn',true);await receipt('deskReturn')
  for(let n=0;n<3;n++){await hit('#undo');await ready()}
  await receipt('afterBeatUndo')
  await open('?mix=invalid')
  await check('badLink',true);await receipt('badLink')
}
async function sample(){
  await open('?mode=drive')
  await edit(0,'jump.pulse','main');await ready()
  await edit(1,'dusk.candy','art');await ready()
  await receipt('toRedo');await hit('#undo');await ready();await receipt('main')
  const key=Array.from(samples.keys()).find(k=>samples.get(k).options.picks?.length)
  extra.key=key
  await open('?sample='+key)
  await check('sample',true);await receipt('sample')
  await edit(0,'deduce.switch','sampleEdit');await ready()
  await receipt('edited');await reload();await receipt('reload')
  await hit('#sample-panel a:last-child');await ready();await check('mainAgain',true);await receipt('mainAgain')
  await hit('#redo');await ready();await receipt('redone')
  await page.goBack();await ready();await check('back',true);await receipt('back')
  await hit('#sample-panel a:last-child');await ready()
  const row=profiles.find(r=>r.genre==='桌面伴侣'&&!r.available[0].length&&!presets.drive.includes(r.id))
  extra.category=[row.title,row.genre,row.id]
  await page.goto(url+'?ids='+[row.id,...presets.drive.slice(1)].join(','))
  await q('.missing').waitFor()
  await check('unsupported',true)
  await edit(0,'settle.switch','free')
  await ready();await receipt('free')
  await page.goto(url+'?ids='+[row.id,'not-a-game-qa',presets.drive[2]].join(','))
  await q('.missing').waitFor()
  await check('absent',true)
  await edit(0,'aim.sweep','whileMissing')
  await check('stillMissing',true)
  await hit('#undo');await check('undoMissing')
  await page.goto(url+'?ids=unavailable-qa,'+presets.drive.slice(1).join(','))
  await q('.missing').waitFor()
  await edit(2,'weight.think','noPlay',true)
  await check('noPlay',true)
  await hit('.missing button');await q('#choose[open]').waitFor()
  await q('#query').fill('不存在的试作档案_QA')
  await check('unknown',true)
  extra.emptyResults=await text('#found')
  await hit('#choose [data-close]');await check('dismissed')
}
try{
  await ({phone,tiny,share,sample})[suite]()
}catch(e){
  report.issues.push(String(e).slice(0,750))
  console.error(e.message.slice(0,520))
  await shot('stopped').catch(()=>{})
  process.exitCode=1
}finally{
  report.end=new Date().toISOString()
  report.unchanged=JSON.stringify(report.versions)===JSON.stringify(version())
  writeFileSync(path(suite+'.json'),JSON.stringify(report,null,2)+'\n')
  await browser.close()
}

