import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const edition=Number(process.env.ZC_REVIEW_EDITION||'15')
assert([15,16,17,18,19,20,21,22].includes(edition),'Choose a known edition for this review')
const next=edition>=16
const root=resolve('.local/weave/review'+edition),path=process.argv[2]?resolve(process.argv[2]):join(root,'index.html')
const hash=data=>createHash('sha256').update(data).digest('hex')
const html=await readFile(path,'utf8'),receipt=JSON.parse(await readFile(join(root,'receipt.json'),'utf8'))
assert.equal(hash(html),receipt.sha256)
const data=JSON.parse(html.match(/<script type="application\/json" id="payload">([^<]+)<\/script>/)[1])
assert.equal(data.drawHash,receipt.drawHash)
assert.equal(data.books.length,4)
const expected=edition>=19?[[100,88,56,23,0,0],[100,93,68,26,0,0],[100,100,90,50,5,49],[25,25,25,18,1,0]]:edition===18?[[100,88,56,22,0,0],[100,93,68,25,0,0],[100,100,90,50,5,50],[25,25,24,17,1,0]]:edition===17?[[100,87,53,18,0,0],[100,92,65,21,0,0],[100,100,90,47,5,53],[25,25,24,17,1,0]]:next?[[100,87,49,15,0,0],[100,92,61,18,0,0],[100,100,90,47,5,55],[25,25,23,17,1,0]]:[[100,87,49,14,0,0],[100,92,61,17,0,0],[100,100,90,47,5,56],[25,25,23,17,1,0]]
const used=new Set([data.market])
if(next){assert.notEqual(data.price,null);used.add(data.price)}
let paths=0
for(const [i,book] of data.books.entries()){
  const s=book.summary
  assert.deepEqual([s.total,s.played,s.primary,s.partial,s.core,s.changed],expected[i])
  for(const r of book.cards){
    if(!r.played){assert(!r.views);continue}
    if(r.trySwitch!=null){
      assert.equal(i,0)
      assert(!r.good&&!r.changed)
      assert(data.files[r.trySwitch])
      used.add(r.trySwitch)
    }
    assert.equal(r.views.length,4)
    for(const num of r.views){
      assert(data.files[num])
      used.add(num)
      paths++
    }
  }
}
if(next)assert.deepEqual(data.books[0].cards.filter(x=>x.trySwitch!=null).map(r=>r.n),[35,58])
assert.equal(used.size,data.files.length)
for(const f of data.files){
  const text=f.segments.map(n=>data.fragments[n]).join('')
  assert.equal(hash(text),f.sha)
  assert.match(text,/^<!doctype html>/i)
  assert(!text.includes('http://')&&!text.includes('https://'))
}
console.log('verified',paths,'references and',used.size,'distinct files')
const browser=await chromium.launch({channel:'msedge',headless:true})
const dir=join(root,'evidence')
await mkdir(dir,{recursive:true})
const runs=[],errors=[],external=[]
try{
  for(const width of [1366,390,320]){
    const phone=width<600
    const c=await browser.newContext({viewport:{width,height:phone?(width===320?706:844):926},isMobile:phone,hasTouch:phone,offline:true,acceptDownloads:true})
    await c.route(/^https?:/,r=>{external.push('nonlocal');return r.abort()})
    const p=await c.newPage()
    p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
    p.setDefaultTimeout(9600)
    const tap=q=>p.locator(q).first()[phone?'tap':'click']()
    const fit=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)),'overflow '+width)
    const snap=async name=>{await fit();await p.screenshot({path:join(dir,width+'-'+name+'.jpg'),type:'jpeg',quality:92})}
    const save=async (trigger,file)=>{
      const [dl]=await Promise.all([p.waitForEvent('download'),trigger()])
      const dest=join(dir,width+'-'+file)
      await dl.saveAs(dest)
      return dest
    }
    await p.goto(pathToFileURL(path).href)
    await p.waitForSelector('#cells [data-n]')
    await snap('intro')
    const previous=await p.innerText('#counts')
    assert.equal(await p.locator('#cells button').count(),100)
    await p.fill('#search','002')
    await tap('#cells button')
    assert(!await p.isVisible('#actions'))
    assert(await p.isVisible('#clarify'))
    await snap('clarify')
    await tap('#answers button')
    assert.match(await p.innerText('#outcome'),/换人/)
    await p.fill('#text','测试批注，勿计为作者或真人样本')
    assert.equal(await p.innerText('#counts'),previous)
    await tap('[data-mode="lock-a"]')
    assert(!await p.isVisible('#actions'))
    assert.equal(await p.inputValue('#text'),'')
    await tap('[data-mode="all-roles"]')
    assert(await p.isVisible('#actions'))
    assert(await p.isVisible('#warning'))
    assert(!await p.isVisible('#clarify'))
    await p.selectOption('#filter','changed')
    assert.equal(await p.locator('#cells button').count(),expected[2][5])
    await p.selectOption('#filter','core')
    assert.equal(await p.locator('#cells button').count(),5)
    await tap('[data-mode="as-chosen"]')
    await p.selectOption('#filter','marked')
    assert.equal(await p.locator('#cells button').count(),1)
    assert.match(await p.inputValue('#text'),/勿计为/)
    const notes=JSON.parse(await readFile(await save(()=>tap('#export'),'notes.json'),'utf8'))
    assert.deepEqual([notes.humanEvidence,notes.notes.length,notes.notes[0].case,notes.notes[0].choice],[false,1,2,0])
    await p.selectOption('#filter','all')
    await p.fill('#search','049')
    await tap('#cells button')
    await tap('#answers button:nth-child(2)')
    await p.locator('#clarify').scrollIntoViewIfNeeded()
    await snap('stock')
    await tap('#market')
    const frame=p.frameLocator('#screen iframe')
    const hit=s=>frame.locator(s).first()[phone?'tap':'click']()
    await frame.locator('[data-key=a]').waitFor()
    for(const k of 'a2-s-2---')await hit('[data-key="'+k+'"]')
    await frame.locator('[data-do=reset]').waitFor()
    assert.match(await frame.locator('body').innerText(),/准时 5 单.*余额 18 币/)
    await snap('stock-win')
    await tap('#close')
    if(next){
      await tap('#price')
      await hit('[data-mark="2"]')
      await hit('[data-key="a"]')
      await hit('[data-key="2"]')
      assert.equal(await frame.locator('[data-mark="2"]').getAttribute('aria-pressed'),'true')
      await snap('price-live')
      await tap('#close')
      const unchanged=await p.innerText('#counts')
      await p.fill('#search','035')
      await tap('#cells button')
      assert(!await p.isVisible('#switch-try'))
      await tap('#answers button:nth-child(1)')
      assert(!await p.isVisible('#switch-try'))
      await tap('#answers button:nth-child(2)')
      await tap('#switch-try')
      await frame.locator('.zcplay[data-state=ready]').waitFor()
      assert.match(await frame.locator('body').innerText(),/换人|踏板|踩盘/)
      await hit('[data-start]')
      await frame.locator('.zcplay').focus()
      await p.keyboard.press('ArrowRight',{delay:46})
      await p.waitForTimeout(220)
      await p.keyboard.press('Space',{delay:46})
      await p.waitForTimeout(200)
      await snap('team-choice')
      await tap('#close')
      await tap('#answers button:nth-child(2)')
      assert(!await p.isVisible('#switch-try'))
      assert.equal(await p.innerText('#counts'),unchanged)
    }
    await p.fill('#search','001')
    await tap('#cells button')
    await tap('#play')
    const turn=async i=>{
      if(i)await tap('#modes button:nth-child('+(i+1)+')')
      await frame.locator('canvas').waitFor()
      assert.match(await p.innerText('#status'),/核对/)
      if(i===0||i===1)await snap('contrast-'+i)
      await hit('[data-start]')
      await frame.locator('[data-state=playing]').waitFor()
      await p.keyboard.press('ArrowDown',{delay:90})
      await hit('[data-pause]')
      await frame.locator('[data-state=paused]').waitFor()
      if(i<3){
        const filename=await save(()=>tap('#save-game'),'mode-'+i+'.html')
        assert.equal(hash(await readFile(filename)),data.files[data.books[0].cards[0].views[i]].sha)
      }
    }
    for(const i of [0,1,2,3])await turn(i)
    await hit('[data-target="3"]')
    await hit('#carry')
    await snap('make')
    const edit=await save(()=>hit('#download'),'my-game.html')
    await tap('#close')
    assert.equal(await p.locator('iframe').count(),0)
    await tap('[data-mode="official"]')
    assert.equal(await p.locator('#cells button').count(),25)
    await tap('#next')
    assert.match(await p.innerText('#num'),/002/)
    assert(!await p.isVisible('#clarify'))
    await p.fill('#search','查无此游戏')
    assert(await p.isVisible('#empty'))
    await tap('#reset')
    await tap('#pick')
    assert(await p.isVisible('#play'))
    await c.close()
    const other=await browser.newPage({offline:true,viewport:{width,height:880},isMobile:phone,hasTouch:phone})
    await other.route(/^https?:/,r=>{external.push('nonlocal');return r.abort()})
    await other.goto(pathToFileURL(edit).href)
    await other.waitForSelector('#game canvas')
    assert.match(await other.innerText('#compare-info'),/5 → 3/)
    await other.click('#compare-switch')
    assert.match(await other.innerText('#objective'),/5/)
    await other.context().close()
    runs.push({width,phone,ledger:[5,18],case2Blocked:true,alternativeFlag:true,notes:1,modes:4,recipient:true})
    console.log('OK',width,'roles, notes, queue, verified output, art, handling, revision, offline handoff')
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(external,[])
}finally{
  await browser.close()
  await writeFile(join(dir,'verified.json'),JSON.stringify({humanEvidence:false,sha256:receipt.sha256,paths,distinct:used.size,runs,errors,external},null,2)+'\n')
}
