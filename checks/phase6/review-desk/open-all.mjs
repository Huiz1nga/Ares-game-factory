// Render every distinct assembled payload through the same picker and sandboxed
// frame used by a reviewer. This is an opening check, not a rating or a win.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const edition=Number(process.env.ZC_REVIEW_EDITION||'15')
assert([15,16,17,18,19,20,21,22].includes(edition))
const dir=resolve('.local/weave/review'+edition)
const file=process.argv[2]?resolve(process.argv[2]):join(dir,'index.html')
const html=await readFile(file,'utf8')
const data=JSON.parse(html.match(/<script type="application\/json" id="payload">([^<]+)<\/script>/)[1])
const browser=await chromium.launch({channel:'msedge',headless:true})
const hash=createHash('sha256').update(html).digest('hex')
const page=await browser.newPage({offline:true,viewport:{width:1280,height:928}})
const captures=[],seen=new Set(),errors=[],external=[]
await page.route(/^https?:/,r=>{external.push('nonlocal');return r.abort()})
page.on('pageerror',e=>errors.push(e.message.slice(0,120)))
page.setDefaultTimeout(6500)
async function click(selector){
  await page.locator(selector).evaluate(b=>{
    if(!b.getClientRects().length||b.disabled)throw Error('control not visible: '+b.id)
    b.click()
  })
}
const child=page.frameLocator('#screen iframe')
async function opened(index,code,n,view){
  const sha=data.files[index].sha
  await page.waitForFunction(tag=>document.querySelector('#status').textContent.includes(tag),sha.slice(0,10))
  if(view===4||view===5)await child.locator('[data-key="a"]').waitFor()
  else{
    const ui=child.locator('.zcplay[data-state=ready]')
    await ui.waitFor()
    const ok=await ui.evaluate(el=>{
      const c=el.querySelector('canvas')
      if(!c?.width||c.width<320||c.height<160||!el.querySelector('[data-start]'))return false
      const ctx=c.getContext('2d'),rgb=new Set()
      for(let y=22;y<c.height;y+=59)for(let x=11;x<c.width;x+=83){
        rgb.add(ctx.getImageData(x,y,1,1).data.slice(0,3).join(','))
        if(rgb.size>=5)return true
      }
      return false
    })
    assert(ok,'empty opening '+code+' '+n+' '+view)
    if(view===3){
      const t=child.locator('[data-target="7"]')
      await t.evaluate(b=>b.click())
      assert.match(await child.locator('[data-score]').innerText(),/^0\s*\/\s*7$/)
    }
  }
  seen.add(index)
  captures.push({index,code,n,view,sha})
  if(seen.size%80===0)console.log('opened',seen.size,'of',data.files.length,'errors',errors.length)
}
try{
  await page.goto(pathToFileURL(file).href)
  for(const book of data.books){
    await click('[data-mode="'+book.code+'"]')
    for(const r of book.cards){
      if(!r.played||r.views.every(x=>seen.has(x)))continue
      await click('#cells [data-n="'+r.n+'"]')
      await click('#play')
      for(const [i,index] of r.views.entries()){
        if(seen.has(index))continue
        if(i!==0)await click('#modes button:nth-child('+(i+1)+')')
        await opened(index,book.code,r.n,i)
      }
      await click('#close')
    }
  }
  await click('[data-mode=as-chosen]')
  const n=Object.entries(data.prompts).find(([,r])=>r.trial)[0]
  await click('#cells [data-n="'+n+'"]')
  await click('#market')
  await opened(data.market,'trial',Number(n),4)
  if(data.price!=null){
    await click('#close')
    await click('#price')
    await opened(data.price,'trial',Number(n),5)
    await child.locator('[data-mark="2"]').waitFor()
  }
  for(const r of data.books[0].cards.filter(x=>x.trySwitch!=null)){
    if(await page.isVisible('#viewer'))await click('#close')
    await click('#cells [data-n="'+r.n+'"]')
    assert(!await page.isVisible('#switch-try'))
    await click('#answers button:nth-child(2)')
    await click('#switch-try')
    await opened(r.trySwitch,'switch-trial',r.n,6)
    await click('#close')
  }
  assert.equal(seen.size,data.files.length)
  assert.deepEqual(errors,[])
  assert.deepEqual(external,[])
  console.log('OK',seen.size,'unique offline openings including all editor targets and independent trials')
}finally{
  await browser.close()
  await writeFile(join(dir,'all-openings.json'),JSON.stringify({sha256:hash,humanEvidence:false,checks:seen.size,expected:data.files.length,errors,external,captures},null,2)+'\n')
}
