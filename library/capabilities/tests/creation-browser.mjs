// 临时浏览器上下文。只走界面和现有本机服务，不注入或读取私人草稿。
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {deckSources,inspectDeck,changes} from '../deck.mjs'
import {loadAtlas} from '../../../production/pipeline/atlas.mjs'
import {verifyEdition} from '../../../production/pipeline/edition.mjs'

const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const origin='http://127.0.0.1:47361'
const home=origin+'/library/capabilities/'
const atlas=await loadAtlas()
const browser=await chromium.launch({channel:process.env.CHANNEL||'msedge',headless:true})

async function exercise(touch,categoryOnly=false){
  const width=touch?390:1440
  const p=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:{width,height:touch?844:960}})
  p.setDefaultTimeout(7000)
  const issues=[]
  p.on('pageerror',e=>issues.push(e.message))
  await p.route('**/*',r=>{
    const url=new URL(r.request().url())
    if(url.origin!==origin){issues.push(url.origin);return r.abort()}
    if(url.pathname.startsWith('/covers/'))return r.fulfill({status:404})
    return r.continue()
  })
  const click=selector=>touch?p.tap(selector):p.click(selector)
  const shot=async name=>{
    if(process.argv.includes('--captures')&&!categoryOnly)
      await p.screenshot({path:fileURLToPath(new URL('phase4-multi-'+width+'-'+name+'.png',import.meta.url))})
  }
  const fit=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)
  const {input,sources,first,second}=inspectDeck()
  const source=deckSources.find(s=>s.gameId==='east-yugioh-master-duel')
  const query=categoryOnly?source.title:touch?'杀戮尖塔':'Ｄ５'
  const destination=touch?'#deckGuide':'#deckCreate'
  async function toGuide(){
    if(touch){
      await click('#deckScope')
      await p.waitForSelector('#deckSource:enabled')
      assert.equal(await p.inputValue('#deckSource'),categoryOnly?source.momentId:input.picks[0].momentId)
    }
    await click(destination)
    await p.waitForURL(origin+'/studio/intake/')
    await p.waitForSelector('#idea')
    assert.equal(await p.inputValue('#idea'),'')
    await fit()
  }
  async function restored(){
    await p.waitForSelector('#game canvas')
    await p.waitForSelector('#deckCreate')
    assert.equal(p.url(),url)
    assert.equal(await p.inputValue('#q'),query)
    assert.equal(await p.inputValue('#category'),'组牌送货')
    assert.equal(await p.isVisible('#details'),false)
    assert.equal(await p.locator('#game canvas').count(),1)
    assert.equal(await p.getAttribute('#game','data-plan'),variant)
    await fit()
  }
  const link=touch?'?tag=neon&variant=grid-neon-brisk-strict-long':'?tag=chain&engine=garden'
  await p.goto(home+link)
  await p.waitForSelector('#game canvas')
  const url=p.url(),variant=await p.getAttribute('#game','data-plan')
  if(touch)await click('#expand')
  await p.fill('#q','边走边改一副牌')
  await click('#ideaTab')
  await p.waitForSelector('#list button:has-text("查看组牌参考")')
  assert.equal(await p.locator('#list [data-entry]').count(),0)
  await p.fill('#q','卡组构筑与卡牌对战')
  await p.waitForSelector('#list [data-entry]')
  await click('#liveTab')
  assert.equal(await p.isVisible('#experiment'),false)
  await p.fill('#q',query)
  await p.selectOption('#category','组牌送货')
  await toGuide()
  await p.goBack()
  await restored()
  await toGuide()

  if(categoryOnly)await click('[data-do="choice"][data-id="deck"]')
  else await p.fill('#idea',input.text)
  await click('[data-do=references]:visible')
  const selected=categoryOnly?[source]:sources
  for(const s of selected){
    await p.fill('#query',s.title)
    const selector='select[data-game="'+s.gameId+'"][data-moment="'+s.momentId+'"]'
    const card='#results details.game:has('+selector+')'
    await p.waitForSelector(card)
    if(!await p.isVisible('#results '+selector))await click(card+' summary')
    if(categoryOnly)console.log('附加参考 · '+s.title+' · '+await p.textContent(card+' .moment:has('+selector+') small'))
    await p.selectOption('#results '+selector,s.priority)
  }
  await click('dialog .primary[data-do=close]')
  await click('[data-do=next]:visible')
  await click('[data-do=next]:visible')
  await p.waitForSelector('#review-picks')
  assert.equal(await p.locator('#review-picks .pick-row').count(),selected.length)
  assert.match(await p.textContent('#plan'),/可试玩组牌投递/)
  await fit()
  await shot('review')
  await click('#send')
  await click('[data-do=check-deck]')
  await p.waitForURL(origin+'/production/deck/?brief=1')
  await p.waitForSelector('#delivery #save:enabled')
  await fit()
  if(!categoryOnly){
    assert.equal(await p.textContent('#note'),first.summary)
    assert.ok(await p.isDisabled('select[name=forgiving]'))
    const dusk=p.locator('select[name=palette] option[value=dusk]')
    assert.equal(await dusk.evaluate(el=>el.disabled),true,await dusk.evaluate(el=>el.outerHTML))
    for(const [key,value] of Object.entries(changes))await p.selectOption('select[name='+key+']',String(value))
    await click('#edit')
    await p.waitForSelector('#edition:has-text("第 2 版")')
    assert.equal(await p.textContent('#note'),second.summary)
  }
  await click('#save')
  await p.waitForURL('**/production/deck/?saved=*')
  await p.reload()
  await p.waitForSelector('#download-html:enabled')
  assert.equal(await p.textContent('#save-state'),'已保存')
  await p.locator('#download-html').scrollIntoViewIfNeeded()
  await fit()
  await shot('saved')
  async function download(kind){
    const waiting=p.waitForEvent('download')
    await click('#download-'+kind)
    const d=await waiting
    const file={name:d.suggestedFilename(),data:await readFile(await d.path())}
    await d.delete()
    return file
  }
  const json=await download('json'),html=await download('html')
  assert.equal(json.name.slice(0,-5),html.name.slice(0,-5))
  const doc=JSON.parse(json.data)
  if(!categoryOnly)assert.deepEqual(doc.original,input)
  else assert.equal(doc.original.picks[0].momentId,source.momentId)
  const report=await verifyEdition(doc,atlas)
  assert.equal(report.humanEvidence,false)
  assert.equal(report.version,categoryOnly?'v1':'v2')
  assert.deepEqual(report.config.params,categoryOnly?{target:5,pace:'calm',palette:'dusk',forgiving:true}:second.params)
  assert.equal(html.data.length,report.standalone.bytes)
  assert.equal(createHash('sha256').update(html.data).digest('hex'),report.standalone.sha256)
  assert.ok(!html.data.includes(doc.original.picks[0].momentId))
  if(!categoryOnly)assert.ok(!html.data.includes(input.text))
  for(let i=0;i<5&&!p.url().startsWith(home);i++)await p.goBack()
  await restored()
  assert.deepEqual(issues,[])
  console.log('通过 · '+width+'px '+(categoryOnly?'分类和组建卡组':'三参考')+' 保存、刷新、下载、edition、返回 '+variant+' · '+report.version+' · '+html.data.length+' 字节 · '+report.standalone.sha256)
  await p.close()
}

try{
  await exercise(false)
  await exercise(true)
  await exercise(true,true)
}finally{await browser.close()}
