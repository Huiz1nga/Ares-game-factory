// 在 Edge 断网模式下直接打开 file:，检查同步原速、逐帧读数与离线试玩。
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createRequire} from 'node:module'
import {tastings} from './manifest.mjs'
import {captions} from './captions.mjs'
import {shortCode} from './check-config.mjs'
import {work,root,paths,expand,sha} from './replay.mjs'
import './gallery.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const save=process.argv.includes('--save')
const ledger=JSON.parse(readFileSync(root('./replays.json')))
mkdirSync(work,{recursive:true})
const temp=mkdtempSync(join(work,'preview-'))
process.env.TEMP=process.env.TMP=process.env.TMPDIR=temp
const errors=[],results=[]
let browserUI=0
let browser
async function checkFrame(page,p,n){
  await page.waitForFunction(n=>Array.from(document.querySelectorAll('video')).every(v=>
    v.paused&&!v.seeking&&v.readyState>=2&&Math.floor(v.currentTime*30)===n),n,{timeout:4000})
  const lines=await page.locator('.subtitle').allTextContents()
  assert.deepEqual(lines,paths.map(k=>captions[shortCode(p,k)].findLast(([f])=>f<=n)[1]))
  const data=await page.evaluate(()=>Array.from(document.querySelectorAll('.keys'),row=>({
    mask:[...row.querySelectorAll('kbd')].reduce((v,el,i)=>v+(el.classList.contains('held')?1<<i:0),0),
    score:Number.parseInt(row.querySelector('.score').textContent),
    rate:Number(row.querySelector('.rate').textContent.match(/[0-9.]+/)[0])
  })))
  for(const [i,{video}] of p.takes.entries()){
    const key=expand(video.runs),end=n*2
    assert.deepEqual(data[i],{
      mask:(key[end-2]||0)|(key[end-1]||0),
      score:video.scores.filter(([step])=>step<=end).at(-1)?.[1]||0,
      rate:video.rates.flatMap(([r,n])=>Array(n).fill(r))[Math.max(0,end-1)]
    })
  }
}
async function layout(page){
  const result=await page.evaluate(()=>{
    const selected=document.querySelector('[aria-pressed=true]').getBoundingClientRect()
    const [a,b]=Array.from(document.querySelectorAll('article'),el=>el.getBoundingClientRect())
    return {scrollWidth:document.documentElement.scrollWidth,width:innerWidth,
      selected:selected.left>=0&&selected.right<=innerWidth,stacked:a.bottom<=b.top}
  })
  assert.ok(result.scrollWidth<=result.width&&result.selected)
  return result
}
try{
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-background-networking']})
  const context=await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:1280,height:1024}})
  context.on('weberror',e=>errors.push(e.error().message))
  context.on('request',r=>{
    // 下载面板的本机浏览器资源单列。网页请求仍仅允许本目录和内嵌数据。
    if(r.url().startsWith('edge://')){browserUI++;return}
    if(!r.url().startsWith(root('./').href)&&!r.url().startsWith('data:'))errors.push('非本地请求 '+r.url().slice(0,90))
  })
  const page=await context.newPage()
  page.setDefaultTimeout(6000)
  await page.goto(root('./index.html').href)
  const desktop=await layout(page)
  assert.equal(desktop.stacked,false)
  if(save)await page.screenshot({path:join(temp,'desktop.jpg'),quality:92,fullPage:true})
  for(const [i,item] of tastings.entries()){
    const p=ledger.pairs[i]
    await page.locator('nav button').nth(i).click()
    await page.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.readyState>=2))
    assert.equal(await page.locator('.create,.return-link,a[href^="/studio/"]').count(),0)
    const links=await page.locator('aside a').evaluateAll(els=>els.map(el=>el.href))
    assert.deepEqual(links,paths.flatMap(k=>['game','recipe','video'].map(f=>root(item[k][f]).href)))
    await page.click('#play')
    await page.waitForFunction(()=>document.querySelector('video').currentTime>.25)
    const drift=await page.evaluate(()=>{
      const [a,b]=document.querySelectorAll('video')
      if(a.paused||b.paused||a.playbackRate!==1||b.playbackRate!==1)throw Error(document.querySelector('#error').textContent||'同步未启动')
      return Math.abs(a.currentTime-b.currentTime)
    })
    assert.ok(drift<2/30)
    await page.click('#play')
    await page.click('#hero')
    await checkFrame(page,p,item.posterFrame)
    await page.click('#next')
    await checkFrame(page,p,item.posterFrame+1)
    await page.click('#prev')
    await checkFrame(page,p,item.posterFrame)
    await page.locator('input').press('Home')
    await checkFrame(page,p,0)
    await page.locator('input').press('End')
    await checkFrame(page,p,item.frames-1)
    assert.equal(await page.textContent('#error'),'')
    results.push({id:item.id,drift,frames:[item.posterFrame,item.posterFrame+1,item.posterFrame,0,item.frames-1]})
  }
  await page.setViewportSize({width:390,height:844})
  await page.goto(root('./index.html#taste-08').href)
  await page.waitForSelector('nav button:nth-child(8)[aria-pressed=true]')
  await page.waitForFunction(()=>[...document.querySelectorAll('video')].every(v=>v.readyState>=2))
  await page.evaluate(()=>{document.activeElement.blur();scrollTo(0,0)})
  const mobile=await layout(page)
  assert.equal(mobile.stacked,true)
  if(save)await page.screenshot({path:join(temp,'mobile.jpg'),quality:94})
  await page.click('#play')
  await page.waitForFunction(()=>document.querySelector('#play').textContent==='从头再看',null,{timeout:7500})
  await checkFrame(page,ledger.pairs[7],ledger.pairs[7].frames-1)
  await page.click('#play')
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.1&&document.querySelector('video').currentTime<1)
  await page.click('#play')
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('a[download]').first().click()])
  assert.equal(download.suggestedFilename(),'taste-08-a.json')
  assert.deepEqual(readFileSync(await download.path()),readFileSync(root(tastings[7].a.recipe)))
  const [game]=await Promise.all([context.waitForEvent('page'),page.locator('aside a').first().click()])
  await game.waitForSelector('.zcplay[data-state=ready]')
  await game.click('[data-start]')
  await game.keyboard.down('ArrowRight')
  await game.waitForSelector('.zcplay[data-state=playing]')
  await game.keyboard.up('ArrowRight')
  await game.click('[data-reset]')
  assert.equal(await game.textContent('[data-score]'),'0 / 5')
  await context.close()
  assert.deepEqual(errors,[])
  const report={internal:true,offline:true,externalRequests:0,browserUI,browser:browser.version(),desktop,mobile,results,
    fileModeNoForgeLinks:true,captionChecks:true,mobileReplay:true,recipeDownload:true,gameStartAndReset:true,
    sha256:Object.fromEntries(['index.html','player.js','tasting.css'].map(f=>[f,sha(readFileSync(root(f)))]))}
  if(save){
    for(const f of ['desktop.jpg','mobile.jpg'])writeFileSync(root(f),readFileSync(join(temp,f)))
    writeFileSync(root('./gallery-checks.json'),JSON.stringify(report,null,2)+'\n')
  }
  console.log('PASS',results.length,'pairs, desktop, mobile, replay, export, restart')
}finally{
  await browser?.close()
  assert.ok(temp.startsWith(join(work,'preview-')))
  rmSync(temp,{recursive:true,force:true,maxRetries:3})
}
