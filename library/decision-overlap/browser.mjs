// Optional isolated offline UI regression, no local server or reused profile.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const file=p=>new URL(p,import.meta.url),save=process.argv.includes('--save')
process.env.TEMP=process.env.TMP=process.env.TMPDIR=fileURLToPath(file('./'))
const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:['--disable-background-networking','--disable-sync','--mute-audio','--no-first-run']})
const report={time:new Date().toISOString(),version:browser.version(),hash:createHash('sha256').update(readFileSync(file('demo.html'))).digest('hex'),pages:[]}
try{
 for(const [width,height] of [[1280,900],[352,800]]){
   const mobile=width<720
   const c=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,offline:true,serviceWorkers:'block'})
   const p=await c.newPage(),errors=[],external=[]
   p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)})
   p.on('request',r=>{if(!r.url().startsWith('file:'))external.push(r.url())})
   p.setDefaultTimeout(4000)
   await p.goto(file('demo.html').href)
   const click=selector=>mobile?p.locator(selector).tap():p.locator(selector).click()
   const read=async()=>p.locator('output').allTextContents()
   const rows=[]
   for(const id of ['reinvest','neighbor','bridge']){
     await click('[data-case="'+id+'"]')
     const before=await read()
     assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
     assert.equal(await p.locator('canvas').count(),2)
     const distinct=await p.evaluate(()=>Array.from(document.querySelectorAll('canvas'),el=>{
       const arr=el.getContext('2d').getImageData(0,0,960,540).data
       return new Set(Array.from(new Uint32Array(arr.buffer)).filter((_,i)=>i%500===0)).size
     }))
     assert.ok(distinct.every(n=>n>16))
     await click('#same')
     const after=await read()
     assert.ok(await p.locator('#same').isDisabled())
     assert.match(after[0],({reinvest:/已添炉/,neighbor:/已达标/,bridge:/已通过/})[id])
     assert.match(after[1],({reinvest:/未添炉/,neighbor:/超支失败/,bridge:/被拦住/})[id])
     if(save&&((!mobile&&id==='neighbor')||(mobile&&id==='bridge'))){
       writeFileSync(file(mobile?'phone.png':'desktop.png'),await p.screenshot({fullPage:true}),{flag:'wx'})
     }
     await click('#before')
     assert.deepEqual(await read(),before)
     let ordinary=null
     if(id!=='bridge'){
       await click('#ordinary');await click('#same')
       ordinary=await read()
       for(const side of ordinary)assert.match(side,id==='neighbor'?/已达标/:/已添炉/)
     }else assert.equal(await p.locator('#ordinary').isVisible(),false)
     rows.push({id,before,after,ordinary,distinct})
   }
   await click('#swap')
   assert.ok(await p.locator('#open').isHidden())
   assert.match(await p.locator('#status').innerText(),/先确认顺序/)
   for(const [a,b,label] of [['deck.switch','workshop.switch','需要补做'],['drive.pulse','aim.sweep','分关'],['jump.switch','jump.switch','重复'],['workshop.switch','idle.switch','可以借']]){
     await p.selectOption('#first',a);await p.selectOption('#second',b)
     assert.ok((await p.locator('#status').innerText()).includes(label))
   }
   await click('#open')
   assert.match(await p.locator('#title').innerText(),/添炉/)
   assert.deepEqual(errors,[])
   assert.deepEqual(external,[])
   report.pages.push({width,height,rows,errors,external})
   await c.close()
 }
 if(save)writeFileSync(file('browser.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
 console.log('Offline interaction passed',report.pages.map(x=>x.width))
}finally{await browser.close()}
