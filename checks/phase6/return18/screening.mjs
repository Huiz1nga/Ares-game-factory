// Verify the self-contained premiere, including the actual decoded cut, with
// a blank offline profile for every launch. No renderer or game state override.
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const root=resolve(process.argv[2]||'.local/p18/screening-d')
const out=resolve(process.argv[3]||'.local/p18/premiere-d')
await mkdir(out,{recursive:true})
const proof=JSON.parse(await readFile(join(root,'proof.json'),'utf8'))
const home=pathToFileURL(join(root,'index.html')).href
const browser=await chromium.launch({headless:true,executablePath:process.env.GAME_CHROME,args:['--disable-accelerated-2d-canvas']})
const digest=b=>createHash('sha256').update(b).digest('hex')
const errors=[],outside=[],cuts=[],pocket=[]
const report={humanEvidence:false,synthetic:true,device:'Edge viewport simulation',offline:true,sha256:digest(await readFile(join(root,'index.html'))),errors,outside,cuts,pocket}
async function page(url,width,touch=width<600){
  const p=await browser.newPage({viewport:{width,height:width===320?688:touch?844:858},isMobile:touch,hasTouch:touch,acceptDownloads:true,offline:true})
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>errors.push(e.message.slice(0,150)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))})
  await p.route(/^https?:/,r=>{outside.push(r.request().resourceType());return r.abort()})
  await p.goto(url,{waitUntil:'domcontentloaded'})
  return p
}
async function hit(p,loc){await loc[p.viewportSize().width<600?'tap':'click']()}
async function save(p,loc,name){
  const [d]=await Promise.all([p.waitForEvent('download'),hit(p,loc)])
  const dest=join(out,name)
  await d.saveAs(dest)
  return dest
}
const rgb=async loc=>loc.evaluate(element=>{
  const c=document.createElement('canvas')
  c.width=160;c.height=90
  const g=c.getContext('2d')
  g.imageSmoothingQuality='high'
  g.drawImage(element,0,0,c.width,c.height)
  return Array.from(g.getImageData(0,0,c.width,c.height).data).filter((_,i)=>i%4!==3)
})
const shot=(p,name)=>p.screenshot({path:join(out,name+'.jpg'),type:'jpeg',quality:86})
const score=async(p,sel)=>+(await p.locator(sel+' .zcplay [data-score]').textContent()).match(/(\d+)\s*\/\s*5/)?.[1]
const fit=async f=>assert(await f.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow')
async function watch(src,width){
  const p=await page(home,width),i=src.n-101
  const frame=await (await p.waitForSelector('#film-host iframe')).contentFrame()
  await hit(p,frame.locator('#list button').nth(i))
  await hit(p,frame.locator('#freeze:enabled'))
  await frame.waitForFunction(t=>{const v=document.querySelector('video');return !v.seeking&&v.readyState>=2&&v.paused&&Math.abs(v.currentTime-t)<.005},src.time)
  await fit(frame)
  const movie=await rgb(frame.locator('video'))
  const prefix=width+'-'+src.n
  await shot(p,prefix+'-film')
  const path=await save(p,frame.locator('#keep'),prefix+'-cut.html')
  const bytes=await readFile(path)
  assert.equal(digest(bytes),src.game)
  const {config,point}=decodeReturn(bytes.toString('utf8'))
  assert.equal(point.end,src.end)
  assert.deepEqual(config,src.config)
  await hit(p,frame.locator('#enter'))
  await p.waitForSelector('#player [data-baton=send]:visible')
  await p.waitForTimeout(280)
  await fit(p)
  assert.equal(await score(p,'#player'),src.score)
  const play=await rgb(p.locator('#player canvas').first())
  const mae=(a,b)=>a.reduce((n,x,k)=>n+Math.abs(x-b[k]),0)/a.length
  const difference=mae(movie,play)
  assert(difference<12,'decoding drift '+src.n+' '+difference)
  await shot(p,prefix+'-edit')
  await hit(p,p.locator('#player [data-start]'))
  await p.waitForTimeout(210)
  if(i<2){
    for(const a of i===0?['right','action','action','right','action','action']:['left','action']){
      if(width<600)await p.locator('#player [data-key='+a+']').tap()
      else await p.keyboard.press(({right:'ArrowRight',left:'ArrowLeft',action:'Space'})[a],{delay:76})
      await p.waitForTimeout(196)
    }
    assert.equal(await score(p,'#player'),i===0?5:3)
  }else{
    // Real movement, release and re-aim. The precise hit depends on input timing.
    await p.keyboard.press('ArrowRight',{delay:340})
    await p.waitForTimeout(200)
    assert(mae(play,await rgb(p.locator('#player canvas').first()))>0.3)
  }
  await shot(p,prefix+'-move')
  const moved=await score(p,'#player')
  await p.close()
  const receiver=await page(pathToFileURL(path).href,width)
  await receiver.waitForSelector('#game [data-start]')
  await receiver.waitForTimeout(265)
  assert.equal(await score(receiver,'#game'),src.score)
  const copied=await rgb(receiver.locator('#game canvas').first())
  const repeat=mae(play,copied)
  assert(repeat<0.5,'editor/received canvas drift '+repeat)
  await receiver.close()
  cuts.push({width,id:src.n,time:src.time,marker:src.tick,score:src.score,moved,decodedFrameMean:Math.round(difference*100)/100,recipientMean:Math.round(repeat*100)/100,downloadHash:src.game})
  console.log('OK',prefix,'video / workbench / recipient',difference.toFixed(2),repeat.toFixed(2))
}
async function interchange(id,engine,seed,pattern,difficulty,world,feel){
  const p=await page(home+'?workspace=1',390)
  const src={engine,seed,pattern,difficulty,world,feel,target:5}
  const before=join(out,id+'-before.json')
  await writeFile(before,JSON.stringify(src,null,2)+'\n')
  await p.waitForSelector('#receive:enabled')
  await p.locator('#file').setInputFiles(before)
  await p.waitForSelector('#return-copy:enabled')
  const frame=await (await p.waitForSelector('#return-stage iframe')).contentFrame()
  await frame.waitForSelector('#game [data-start]')
  assert.deepEqual(JSON.parse(await frame.locator('#zc-config').textContent()),src)
  await hit(p,frame.locator('[data-target="3"]'))
  await frame.locator('select[data-change=feel]').selectOption(feel==='flow'?'weight':'flow')
  const modified={...src,target:3,feel:feel==='flow'?'weight':'flow'}
  const json=await save(p,frame.locator('#save-settings'),id+'-after.json')
  const html=await save(p,frame.locator('#download'),id+'-edit.html')
  const result=JSON.parse(await readFile(json,'utf8'))
  assert.deepEqual(result,modified)
  assert.deepEqual(decodeReturn(await readFile(html,'utf8')).config,modified)
  await p.close()
  const q=await page(pathToFileURL(html).href,390)
  await q.waitForSelector('#game [data-start]')
  await q.locator('#game [data-start]').tap()
  await q.waitForTimeout(185)
  await q.locator('#game [data-key=right]').tap()
  await q.waitForTimeout(220)
  await shot(q,id+'-playing')
  assert(await q.locator('#game canvas').isVisible())
  await q.close()
  pocket.push({id,before:src,after:result,recipeHash:digest(await readFile(json)),fileHash:digest(await readFile(html))})
  console.log('OK',id,engine,'browser roundtrip only')
}
try{
  for(const w of [320,390,1366]){
    const p=await page(home,w)
    const frame=await (await p.waitForSelector('#film-host iframe')).contentFrame()
    await p.waitForSelector('#receive:enabled',{state:'attached'})
    const [input]=await Promise.all([p.waitForEvent('filechooser'),hit(p,frame.locator('#inbox'))])
    await input.setFiles(resolve('checks/phase6/recipient-review18/decide/zaochang-remix-roster-8bacbeae.html'))
    await p.waitForSelector('#return-copy:enabled')
    assert.match(await p.innerText('#return-hint'),/有接力进度/)
    await fit(p)
    await shot(p,w+'-inbox');await p.close()
  }
  report.directImportWidths=[320,390,1366]
  for(const width of [390,1366,320])for(const src of proof.sources)await watch(src,width)
  for(const args of [['090','traverse',171,'sweep','normal','alpine','flow'],['089','workshop',408,'pulse','normal','dusk','snap'],['041','settle',42,'sweep','normal','ink','flow'],['091','survive',103,'sweep','hard','neon','weight']])await interchange(...args)
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  report.complete=true
}finally{
  await browser.close()
  await writeFile(join(out,'result.json'),JSON.stringify(report,null,2)+'\n')
}
