// Tests use the actual file:// handoff, a fresh browser context without networking and normal inputs.
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {feed} from '../../studio/highlights/model.mjs'
import {takeOver} from '../../studio/highlights/takeover.mjs'
import {readPairs} from '../../studio/highlights/story-bank.mjs'
import {samples} from '../../studio/highlights/tasting/launch.mjs'
import {readRecipe,presets,available,plan,compact,byId} from '../../studio/forge/all.mjs'
import {assemble} from '../../studio/forge/export.mjs'
import {makePortable} from '../../studio/highlights/portable/index.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const args=process.argv.slice(2)
const folder=resolve(args.find(x=>!x.startsWith('--'))||'.local/releases/造场-离线创作套件')
const one=pathToFileURL(resolve(process.env.ZC_RELEASE_DIR||'.local/releases','造场-离线工作台.html')).href
const base=pathToFileURL(folder+'/').href,home=base+'index.html',editor=base+'editor.html'
const quick=args.includes('--smoke'),justEditor=args.includes('--editor')
const dir=process.env.ZC_KIT_OUT||'.local/weave/kit/'+(justEditor?'single':quick?'smoke':args.includes('--zip')?'extract':'full')
const at={width:1320,height:920}
const sha=body=>createHash('sha256').update(body).digest('hex')
await mkdir(dir,{recursive:true})
let sum=0
if(!justEditor){
  const entries=(await readFile(folder+'/SHA256SUMS.txt','utf8')).trimEnd().split('\n')
  for(const line of entries){
    const [digest,f]=line.split('  ')
    assert.match(digest,/^[a-f0-9]{64}$/)
    assert(!f.startsWith('.')&&!f.includes('..')&&!/[\\:]/.test(f))
    const file=await readFile(folder+'/'+f)
    assert.equal(sha(file),digest,f)
    sum+=file.length
  }
  console.log(entries.length,'checksums',sum,'bytes')
}
const browser=await chromium.launch({channel:'msedge',headless:true})
const errors=[],requests=[],clips=[],experiments=[],decisions=[],recipes=[]
const page=async(w=1320,h=920)=>{
  const p=await browser.newPage({viewport:{width:w,height:h},isMobile:w<700,hasTouch:w<700,offline:true,acceptDownloads:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(11000)
  p.on('pageerror',e=>{errors.push(e.message);console.error('ERROR',e.message.slice(0,140))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Security Policy'))errors.push(m.text().slice(0,160))})
  return p
}
const shot=async(p,n)=>p.screenshot({path:dir+'/'+n+'.jpg',type:'jpeg',quality:89})
const dl=async(p,selector,save)=>{
  const wait=p.waitForEvent('download')
  await p.click(selector)
  const d=await wait
  await d.saveAs(dir+'/'+save)
  return d.suggestedFilename()
}
const score=p=>p.innerText('#stage [data-score]').then(parseFloat)
const file=n=>pathToFileURL(resolve(dir,n)).href
async function getDesign(p,name='current.json'){
  await dl(p,'#json',name)
  const data=JSON.parse(await readFile(dir+'/'+name,'utf8'))
  assert.deepEqual(readRecipe(data).config,data.applied)
  return data
}
const overflow=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1))
async function verifyPage(p){
  assert.deepEqual(await p.locator('a[href]:not([hidden])').evaluateAll(nodes=>nodes.filter(a=>!a.closest('[hidden]')&&(a.getAttribute('href')||'').startsWith('/')).map(a=>a.getAttribute('href'))),[])
  await overflow(p)
  assert.deepEqual(errors,[])
  assert.deepEqual(requests,[])
}
async function gallery(){
  const p=await page(),q=await page(),r=await page()
  for(const [i,item] of feed.entries()){
    if(quick&&!['clip-01','clip-21','clip-43','clip-52','clip-54','clip-57','clip-62','clip-67','clip-70','clip-71','clip-74','clip-76','clip-77','clip-79','clip-82','clip-83','clip-84','clip-85','clip-86','clip-87','clip-88'].includes(item.id))continue
    await p.goto(home+'?clip='+item.id)
    await p.waitForFunction(()=>document.querySelector('#media')?.readyState>=2)
    const info=await p.locator('#media').evaluate(async v=>{
      await v.play()
      await new Promise(resolve=>v.requestVideoFrameCallback(()=>resolve()))
      v.pause()
      const time=v.duration*.57
      await new Promise(resolve=>{v.addEventListener('seeked',resolve,{once:true});v.currentTime=time})
      return {width:v.videoWidth,height:v.videoHeight,seconds:v.currentTime,src:v.currentSrc}
    })
    assert.ok(info.seconds>.1&&info.width>=960&&info.height>=540&&info.src.endsWith(item.id+'.mp4'),item.id)
    if(item.id==='clip-43')await shot(p,'discovery')
    const {createScene}=await import('../../production/forge/'+item.config.engine+'/index.mjs')
    const timeline=JSON.parse(await readFile('studio/highlights/'+item.base+'timeline.json','utf8'))
    const expected=takeOver(createScene,item,timeline,info.seconds)
    await p.click('#take')
    await p.waitForSelector('#stage [data-start]')
    assert.equal(+(await p.getAttribute('#stage','data-tick')),expected.tick,item.id)
    assert.equal(await score(p),expected.scene.snapshot().score,item.id)
    const points=await score(p)
    await p.click('#stage [data-start]')
    await p.waitForSelector('#stage .zcplay[data-state="playing"]')
    await p.keyboard.press('ArrowRight',{delay:66})
    await p.click('#playbox [data-close]')
    await p.waitForSelector('#playbox',{state:'hidden'})
    const link=await p.locator('#remix').evaluate(a=>a.href)
    assert.ok(link.startsWith(editor+'?mix='))
    await q.goto(link)
    await q.waitForSelector('.zcplay')
    assert.equal(await q.locator('#source-back').evaluate(a=>a.href),home+'?clip='+item.id)
    const edited=await getDesign(q)
    assert.deepEqual(edited.applied,item.config,item.id)
    assert.deepEqual(edited.ids,item.recipe.ids,item.id)
    await verifyPage(q)
    await r.goto(base+'play/'+item.id+'.html')
    await r.waitForSelector('.zcplay')
    assert.deepEqual(JSON.parse(await r.textContent('#zc-config')),item.config)
    await r.click('[data-start]')
    await r.waitForSelector('.zcplay[data-state=playing]')
    await r.keyboard.press('Space',{delay:85})
    await verifyPage(p)
    clips.push({id:item.id,dimensions:[info.width,info.height],tick:expected.tick,score:points})
    if(!i||clips.length%10===0)console.log('Reels',clips.length,item.id,points)
  }
  await Promise.all([p.close(),q.close(),r.close()])
}
async function branchTest(){
  const p=await page(390,844)
  const pairs=await readPairs(async name=>JSON.parse(await readFile('studio/highlights/'+name,'utf8')))
  for(const [i,item] of pairs.entries()){
    if(quick&&i>0)break
    await p.goto(home+'?clip='+item.id)
    await p.tap('#decision')
    await p.tap('[data-path="'+(i%2?'a':'b')+'"]')
    await p.waitForSelector('#repeat-path:visible')
    const endings=await p.locator('.branches video').evaluateAll(v=>v.map(a=>[a.ended,a.videoWidth,a.currentTime]))
    assert.equal(endings.length,2)
    assert.ok(endings.every(([played,w,t])=>played&&w>=960&&t>0))
    if(!i)await shot(p,'two-choices')
    await p.tap('#try-path')
    await p.waitForSelector('#stage [data-start]')
    assert.equal(await score(p),item.score)
    assert.equal(+(await p.getAttribute('#stage','data-tick')),item.tick)
    await p.tap('#stage [data-start]')
    await p.waitForSelector('#stage .zcplay[data-state="playing"]')
    decisions.push(item.id)
    await verifyPage(p)
  }
  console.log('Decisions',decisions.length)
  await p.close()
}
async function theatre(){
  const p=await page(),q=await page(390,844)
  for(const [code,recipe] of samples){
    if(quick&&experiments.length>=2)break
    const num=code.slice(1,3)
    await p.goto(base+'tasting/index.html#taste-'+num)
    const action=p.locator('.create[href$="sample='+code+'"]')
    await action.waitFor()
    const src=await action.evaluate(el=>el.href)
    assert.equal(src,editor+'?sample='+code)
    await q.goto(src)
    await q.waitForSelector('.zcplay')
    assert.ok(await q.isVisible('#sample-panel'))
    assert.deepEqual((await getDesign(q)).applied,readRecipe(recipe).config)
    await verifyPage(q)
    await p.waitForFunction(()=>[...document.querySelectorAll('video')].filter(v=>v.readyState>=2).length>=2)
    experiments.push(code)
  }
  await p.close();await q.close()
  console.log('Studio sample remixes',experiments.length)
}
async function workbench(){
  const p=await page()
  await p.goto(one+'?guide=1')
  await p.waitForSelector('#choose[open]')
  await p.fill('#query','极限竞速 地平线 5')
  await p.click('[data-filter=traverse]')
  await p.click('[data-choice=F2]')
  await p.click('[data-filter=ink]')
  await p.locator('#list .result').first().click()
  await p.click('[data-filter=weight]')
  await p.locator('#list .result').first().click()
  await p.waitForSelector('.zcplay')
  const guide=await getDesign(p,'guided.json')
  assert.deepEqual([guide.applied.engine,guide.applied.world,guide.applied.feel],['traverse','ink','weight'])
  await p.click('#idea')
  await p.fill('#words','画风参考《空洞骑士》，手感参考《光遇》，玩法选《杀戮尖塔》')
  await p.click('#local')
  await p.click('#apply')
  await p.waitForSelector('.zcplay')
  const named=await getDesign(p,'idea.json')
  assert.equal(named.applied.engine,'deck')
  await p.click('#challenge')
  await p.waitForSelector('#challenge[aria-pressed=true]')
  await p.click('#compare')
  await p.waitForSelector('#compare-dialog canvas')
  await p.click('[data-compare-slot="1"]')
  await p.click('[data-adopt]')
  const adopted=await getDesign(p,'selected.json')
  assert.equal(adopted.applied.challenge,'decision')
  assert.notEqual(adopted.ids[1],named.ids[1])
  await p.click('#undo')
  await p.waitForSelector('.zcplay')
  assert.deepEqual((await getDesign(p)).ids,named.ids)
  await p.click('#redo')
  await p.waitForSelector('.zcplay')
  await shot(p,'selected')
  await dl(p,'#sheet','production-note.md')
  assert.match(await readFile(dir+'/production-note.md','utf8'),/改版后再试/)
  await p.click('#blind')
  await p.waitForSelector('.missing,.zcplay')
  await p.setInputFiles('#file',dir+'/selected.json')
  await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('还原'))
  assert.deepEqual(await getDesign(p),adopted)
  await p.goto(one+'?ids=H5,A3,SKY')
  await p.waitForSelector('.missing button[data-answer]')
  await p.locator('.missing button[data-answer]').first().click()
  const answer=await getDesign(p,'choice.json')
  assert.equal(answer.ids[0],'H5')
  assert.ok(answer.options.picks[0].startsWith('?'))
  const r=await page(390,844)
  for(const [e,ids] of Object.entries(presets)){
    if(quick&&!['jump','logic','deck'].includes(e))continue
    await p.click('[data-preset="'+e+'"]')
    await p.waitForSelector('.zcplay')
    const expected=plan(ids)
    const data=await getDesign(p,e+'.json')
    assert.deepEqual(data.applied,expected.config)
    const pack=await assemble(compact(expected),u=>readFile(u,'utf8'))
    assert.equal(pack.recipe.sha256,data.sha256)
    await dl(p,'#html',e+'.html')
    assert.equal(sha(await readFile(dir+'/'+e+'.html')),data.sha256)
    await r.goto(file(e+'.html'))
    await r.tap('[data-start]')
    await r.waitForSelector('.zcplay[data-state=playing]')
    await r.keyboard.press('ArrowRight',{delay:90})
    await verifyPage(r)
    recipes.push(e)
  }
  console.log('Offline engine exports',recipes.length)
  // Use an actual creator file with an art treatment & a score response.
  const chosen=plan(['steam-2390230','B6','steam-2331020'],{picks:['workshop.switch','ink.mono','snap.strike'],seed:42,target:3,difficulty:'normal'})
  const input=compact(chosen)
  await p.setInputFiles('#file',{name:'my-idea.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(input))})
  await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('还原'))
  const first=await dl(p,'#portable','first.html')
  assert.equal(first,(await makePortable(input)).filename)
  await r.goto(file('first.html'))
  await r.waitForSelector('.zcplay')
  assert.deepEqual(JSON.parse(await r.textContent('#zc-config')),chosen.config)
  await r.selectOption('[data-change=world]','neon')
  await r.selectOption('[data-change=feel]','weight')
  await r.selectOption('[data-change=difficulty]','hard')
  await r.uncheck('[data-keep=look]')
  await r.uncheck('[data-keep=tempo]')
  const second=await dl(r,'#download','second.html')
  assert.notEqual(first,second)
  await r.goto(file('second.html'))
  await r.waitForSelector('.zcplay')
  assert.deepEqual(JSON.parse(await r.textContent('#zc-config')),{engine:'workshop',world:'neon',feel:'weight',pattern:'switch',difficulty:'hard',seed:42,target:3})
  assert.equal(await r.locator('.zcplay').count(),1)
  await verifyPage(p);await verifyPage(r)
  await p.close();await r.close()
}
try{
  await workbench()
  if(!justEditor){
    await gallery()
    await theatre()
    await branchTest()
  }
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  console.log('PASS file:// collection, first play, remix and second export. No network requests.')
}finally{
  await writeFile(dir+'/result.json',JSON.stringify({quick,justEditor,humanEvidence:false,filesBytes:sum,clips,experiments,decisions,recipes,errors,requests},null,2)+'\n')
  await browser.close()
}
