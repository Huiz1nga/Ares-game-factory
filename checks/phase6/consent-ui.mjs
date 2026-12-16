import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const offline=!!process.argv[2]
const site=offline?pathToFileURL(resolve(process.argv[2])).href:new URL('/studio/forge/',process.env.ZC_BASE||'http://127.0.0.1:47361').href
const root='.local/weave/explicit-trade/'+(offline?'offline':'web')
await mkdir(root,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
const rows=[],issues=[]
try{
  for(const [width,height] of [[1366,848],[390,844],[320,658]]){
    const small=width<720,p=await browser.newPage({viewport:{width,height},offline,hasTouch:small,isMobile:small})
    p.setDefaultTimeout(6500)
    p.on('pageerror',e=>issues.push(e.message))
    if(offline)p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('external resource')})
    const tap=s=>p.locator(s).first()[small?'tap':'click']()
    const pick=async(t,id)=>{await p.fill('#mix-q',t);await tap('[data-pick-title="'+id+'"]')}
    const key=()=>p.getAttribute('#mix-preview','data-order')
    const shot=n=>p.screenshot({path:root+'/'+width+'-'+n+'.jpg',type:'jpeg',quality:94})
    const roles=async()=>p.innerText('#roles')
    const notice=()=>p.innerText('#mix-play-message')
    await p.goto(site+'?mode=drive')
    await p.waitForSelector('.zcplay')
    const before=await roles(),url=p.url()
    async function preview(near){
      await tap('#free-pick')
      if(near)await pick('超级六边形','phase4d-super-hexagon')
      else await pick('蔚蓝','A1')
      await pick('空洞骑士','A3')
      await pick('光遇','SKY')
      await tap('[data-play-source="0"]')
      assert.equal(await key(),'012')
      if(near)assert.match(await p.innerText('#mix-adopt'),/相近动作/)
      await tap('#mix-next')
      assert.equal(await key(),'021')
      assert.match(await notice(),/画面改用 C，手感改用 B/)
      if(near)assert.match(await notice(),/相近动作/)
      assert.equal(await p.innerText('#mix-adopt'),'同意互换并试玩')
      assert.equal(await p.innerText('[data-pin="1"]'),'固定 B 画面')
      assert.equal(await p.innerText('[data-pin="2"]'),'固定 C 手感')
      await p.waitForTimeout(260)
      await shot(near?'near':'trade')
      assert.equal(await roles(),before)
      assert.equal(p.url(),url)
      const fits=await p.evaluate(()=>{const el=document.querySelector('#mix-adopt').getBoundingClientRect()
        return document.documentElement.scrollWidth<=innerWidth+1&&el.left>=0&&el.right<=innerWidth+1&&el.bottom<=innerHeight+1&&el.top>0})
      assert(fits, 'layout '+width)
    }
    await preview(true)
    await tap('#mix-first');assert.equal(await key(),'012')
    assert.doesNotMatch(await notice(),/画面改用 C/)
    await tap('#pairing [data-close]')
    assert.equal(await roles(),before)
    assert.equal(p.url(),url)
    await preview(false)
    await tap('#mix-adopt')
    await p.waitForSelector('.zcplay')
    await p.waitForFunction(()=>document.querySelector('#roles').textContent.includes('蔚蓝'))
    const committed=await roles()
    assert(committed.indexOf('蔚蓝')>=0&&committed.indexOf('光遇')>committed.indexOf('蔚蓝')&&committed.indexOf('空洞骑士')>committed.indexOf('光遇'),committed)
    await tap('#undo')
    await p.waitForFunction(()=>!document.querySelector('#roles').textContent.includes('蔚蓝'))
    assert.equal(await roles(),before)
    rows.push({width,offline,compare:'021',decline:true,consent:true,analogy:true,retainedA:true,undo:true})
    await p.context().close()
  }
  assert.deepEqual(issues,[])
  console.log('PASS',...rows.map(x=>x.width),offline?'offline':'web','swap shown, decline, confirm, undo')
}finally{
  await writeFile(root+'/results.json',JSON.stringify({rows,issues},null,2))
  await browser.close()
}
