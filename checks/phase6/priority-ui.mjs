import {createRequire} from 'node:module'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const file=process.argv[2],offline=!!file
const base=offline?pathToFileURL(resolve(file)).href:new URL('/studio/forge/',process.env.ZC_BASE||'http://127.0.0.1:47361').href
const root=resolve('.local/weave/priority-seats/'+(offline?'offline':'web'))
await mkdir(root,{recursive:true})
const browser=await chromium.launch({channel:'msedge',headless:true})
const problems=[],rows=[]
try{
 for(const [width,height] of [[1366,848],[390,844],[320,658]]){
  const touch=width<680
  const p=await browser.newPage({viewport:{width,height},offline,hasTouch:touch,isMobile:touch})
  p.setDefaultTimeout(7200)
  p.on('pageerror',e=>problems.push(e.message))
  p.on('request',q=>{if(/^https?:/.test(q.url())&&(offline||!q.url().startsWith(new URL(base).origin+'/')))problems.push('external')})
  const tap=async sel=>p.locator(sel).first()[touch?'tap':'click']()
  const pick=async(t,id)=>{await p.fill('#mix-q',t);await tap('[data-pick-title="'+id+'"]')}
  const selected=async i=>p.getAttribute('#mix-slots [data-play-source="'+i+'"]','aria-pressed')
  const shot=async n=>p.screenshot({path:root+'/'+width+'-'+n+'.jpg',type:'jpeg',quality:91})
  const order=()=>p.getAttribute('#mix-preview','data-order')
  await p.goto(base+'?mode=drive');await p.waitForSelector('.zcplay')
  await tap('#free-pick');await pick('蔚蓝','A1');await pick('空洞骑士','A3');await pick('光遇','SKY')
  await p.waitForSelector('#mix-slots [data-play-source="1"]')
  await tap('#mix-slots [data-play-source="1"]')
  const before=await order();assert.equal(before[0],'1');assert.equal(await selected(1),'true')
  await tap('#mix-next');const other=await order();assert.equal(other[0],'1');assert.notEqual(before,other)
  await tap('#mix-next');assert.equal(await order(),before)
  await shot('source-b')
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)
  await tap('#mix-adopt');await p.waitForSelector('.zcplay')
  await p.reload();await p.waitForSelector('.zcplay');await tap('#arrange')
  assert.equal(await selected(0),'true')
  await shot('restored')
  await tap('#pairing [data-close]');await tap('#undo')
  await p.waitForSelector('.zcplay');await tap('#arrange')
  assert.equal(await selected(0),'false')
  await tap('#pairing [data-close]');await tap('#redo');await tap('#arrange')
  assert.equal(await selected(0),'true')
  await tap('#mix-slots [data-play-source="0"]')
  await tap('#mix-slots [data-play-source="2"]')
  assert.equal((await order())[0],'2')
  await tap('#mix-next');assert.equal((await order())[0],'2')
  rows.push({width,offline,before,other,restored:true,undoRedo:true,third:true})
  await p.close()
 }
 assert.deepEqual(problems,[])
 console.log('PASS',rows)
}finally{
 await writeFile(root+'/results.json',JSON.stringify({rows,problems},null,2))
 await browser.close()
}
