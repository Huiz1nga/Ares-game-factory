// 请使用项目现有的本机服务。这个检查仅在测试时使用已安装的 Playwright 和 Edge。
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {variants} from '../index.mjs'
import {checkExperiment} from './experiment-browser.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PW || 'playwright')
const home='http://127.0.0.1:47361/library/capabilities/'
const origin=new URL(home).origin
const browser=await chromium.launch({headless:true,channel:process.env.CHANNEL||'msedge'})
const problems=[]
const assets=new Set()
async function open(width,height,touch=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
  p.setDefaultTimeout(6000)
  await p.route('**/*',r=>{
    const url=new URL(r.request().url())
    if(url.origin!==origin){
      problems.push('外部请求 '+url.origin)
      return r.abort()
    }
    if(r.request().resourceType()==='image')assets.add(url.pathname)
    return r.continue()
  })
  p.on('pageerror',e=>problems.push(e.message))
  p.on('response',r=>{if(r.status()>=400)problems.push(r.status()+' '+r.url())})
  await p.goto(home)
  await p.waitForSelector('#game canvas')
  return p
}
async function fit(p){
  const bad=await p.evaluate(()=>['html','#experiment','#deckLink','#controls','.zcp-play','#game','.nav','.zcp-bar','#work']
    .map(s=>document.querySelector(s)).filter(n=>n.scrollWidth>n.clientWidth+1)
    .map(n=>[n.id||n.className,n.scrollWidth,n.clientWidth]))
  assert.deepEqual(bad,[],String(p.viewportSize().width)+'px '+JSON.stringify(bad))
}
try{
  const p=await open(1440,960)
  const content=q=>p.locator(q).textContent()
  const choice=t=>p.click('[data-choice="'+t+'"]')
  const entry=t=>p.click('[data-entry="'+t+'"]')
  await fit(p)
  await p.click('#proof')
  assert.match(await content('#verification'),/216/)
  await p.click('#close')
  await p.fill('#q','护盾')
  await p.press('#q','Enter')
  assert.match(await content('#title'),/航线/)
  await entry('chain')
  await choice('garden')
  assert.equal(await content('#title'),'连胜保护')
  assert.match(await content('#condition'),/最多存一层/)
  assert.match(await content('#timing'),/摘第一颗/)
  await p.focus('.zcp-play')
  for(const key of ['1','2','Space','2','3','3','Space'])await p.keyboard.press(key)
  assert.match(await content('.zcp-retries'),/重试 2 · 护盾 1/)
  await p.keyboard.press('Space')
  assert.match(await content('.zcp-retries'),/重试 2 · 护盾 0/)
  await p.keyboard.press('r')
  assert.match(await content('.zcp-score'),/0/)
  const url=p.url()
  await p.click('#next')
  assert.notEqual(p.url(),url)
  await p.click('#prev')
  assert.equal(p.url(),url)
  await p.click('#reuse')
  await p.click('#bounds summary')
  assert.equal(await p.locator('#limits dt').count(),5)
  assert.match(await content('#limits'),/不能关掉倒计时/)
  assert.match(await content('#limits'),/护盾最多存一层/)
  await p.click('#bounds summary')
  const plan=JSON.parse(await content('#json'))
  assert.deepEqual(plan,variants.find(v=>v.id===new URL(url).searchParams.get('variant')).plan)
  assert.equal(plan.chain,true)
  const waiting=p.waitForEvent('download')
  await p.click('#download')
  const download=await waiting
  assert.deepEqual(JSON.parse(await readFile(await download.path(),'utf8')),plan)
  await download.delete()
  await p.click('#close')
  await choice('strict')
  assert.match(await content('.zcp-retries'),/失误即败/)
  await p.goto(url)
  await p.waitForSelector('#game canvas')
  assert.match(await content('.zcp-retries'),/护盾/)
  await p.fill('#q','开放世界')
  assert.match(await content('#found'),/^0 /)
  await p.click('#ideaTab')
  assert.equal(await p.locator('canvas').count(),0)
  assert.equal(await p.isVisible('#reuse'),false)
  await p.waitForSelector('[data-entry="play 开放世界"]')
  await p.selectOption('#category','玩法')
  await entry('play 开放世界')
  assert.equal(await content('#idea'),'开放世界')
  assert.ok(await p.locator('#examples li').count()>0)
  await p.click('#resume')
  assert.equal(p.url(),url)
  assert.equal(await p.locator('canvas').count(),1)
  console.log('通过 · 检索、键盘配货、护盾、重开、前后变体、下载 JSON、恢复链接、设计标签隔离')
  const ids=[]
  for(const engine of ['route','garden','grid']){
    await entry(engine)
    const batch=await p.evaluate(async()=>{
      const seen=[]
      for(let i=0;i<72;i++){
        const game=document.querySelector('#game')
        if(game.querySelectorAll('canvas').length!==1 || !game.dataset.plan ||
          !document.querySelector('#problem').hidden || document.querySelector('#reuse').disabled)
          throw new Error('试玩未就绪 '+i)
        seen.push(game.dataset.plan)
        document.querySelector('#next').click()
        if(i%6===5)await new Promise(requestAnimationFrame)
      }
      return seen
    })
    ids.push(...batch)
    await fit(p)
  }
  assert.deepEqual(ids.sort(),variants.map(r=>r.id).sort())
  console.log('通过 · 216 组逐一挂载，核对真实参数及单画布')
  await p.goto(home+'?tag=unsupported')
  assert.equal(await p.isVisible('#invalid'),true)
  assert.equal(await p.locator('canvas').count(),0)
  assert.equal(await p.isVisible('#reuse'),false)
  await p.click('#startDefault')
  assert.equal(await p.locator('canvas').count(),1)
  const mobile=await open(390,844,true)
  await mobile.tap('#expand')
  await mobile.tap('[data-entry="garden"]')
  assert.equal(await mobile.getAttribute('#expand','aria-expanded'),'false')
  for(const key of ['berry','pear','ship'])await mobile.tap('[data-zc-action="'+key+'"]')
  assert.match(await mobile.textContent('.zcp-extra'),/^7 /)
  await mobile.tap('[data-choice="chain"]')
  await mobile.tap('[data-choice="long"]')
  for(const width of [320,360,390,768,851,1024,1280]){
    await mobile.setViewportSize({width,height:844})
    for(const engine of ['route','garden','grid']){
      await mobile.tap('[data-choice="'+engine+'"]')
      await fit(mobile)
    }
  }
  await checkExperiment(p,home)
  await mobile.setViewportSize({width:390,height:844})
  await checkExperiment(mobile,home,true)
  assert.deepEqual(problems,[])
  assert.deepEqual([...assets].sort(),['/media/garden.webp','/media/grid.webp','/media/route.webp'])
  console.log('通过 · 模拟触屏发货、320 至 1440 像素布局、无外部请求、仅三幅本地缩略图')
}finally{
  await browser.close()
}
