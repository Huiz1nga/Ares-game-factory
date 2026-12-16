import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const dir=process.argv[2]||'qa/impact-offline'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
const p=await browser.newPage({viewport:{width:1440,height:810},offline:true})
const log={events:[],errors:[],requests:[]}
p.on('pageerror',e=>log.errors.push(e.message))
p.on('request',r=>{if(/^https?:/.test(r.url()))log.requests.push(r.url())})
const snap=async name=>{
 const hud=(await p.locator('#hud').innerText()).replaceAll('\n',' ')
 log.events.push([name,hud])
 await p.screenshot({path:dir+'/'+name+'.png'})
 return hud
}
try{
 await p.goto(pathToFileURL('exports/Echo-Crash-Impact.html').href)
 await p.locator('body[data-ready]').waitFor()
 await p.locator('#site').filter({hasText:'冲撞'}).waitFor()
 await p.keyboard.down('w')
 await p.locator('#feed').filter({hasText:'腾空'}).waitFor()
 await snap('jump')
 await p.locator('#feed').filter({hasText:'翻滚'}).waitFor()
 await p.keyboard.up('w')
 await snap('roll')
 await p.keyboard.press('v')
 await p.locator('#replay').waitFor()
 await p.waitForTimeout(3180)
 await snap('replay')
 await p.keyboard.press('v')
 await p.keyboard.press('e')
 await p.locator('#feed').filter({hasText:'归位'}).waitFor()
 await p.keyboard.press('k');await p.keyboard.press('k')
 await p.waitForTimeout(650)
 await snap('crushed')
 assert.doesNotMatch(await p.locator('#gear').innerText(),/100%/)
 await p.keyboard.press('r')
 await p.waitForTimeout(450)
 await snap('reset')
 assert.match(await p.locator('#gear').innerText(),/100%/)
 assert.equal(await p.locator('#km').innerText(),'000')
 await p.locator('#rush').click()
 await p.locator('#site').filter({hasText:'泥湾'}).waitFor()
 await p.keyboard.press('t');await p.keyboard.press('f')
 await p.keyboard.down('w');await p.waitForTimeout(2830);await p.keyboard.down('d');await p.keyboard.down('Space')
 await p.waitForTimeout(425);const rwd=await snap('rwd')
 assert.ok(Number(rwd.match(/(\d+)KM\/H/)[1])>5,'check speed during drift, before screenshot latency')
 assert.deepEqual(log.errors,[]);assert.deepEqual(log.requests,[])
 console.log('pass',log.events.map(e=>e[0]),'network',log.requests.length)
}finally{writeFileSync(dir+'/impact.json',JSON.stringify(log,null,2));await browser.close()}
