const {chromium}=require('playwright'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),path=require('node:path'),assert=require('node:assert/strict')
const file=path.resolve(process.env.TB_HANGAR||'release/Stacks.html')
const folder=path.resolve('review/hangar')
fs.mkdirSync(folder,{recursive:true})
const summary=[],issues=[]
;(async()=>{
 const browser=await chromium.launch({executablePath:require('./browser.cjs').options().executablePath,headless:true})
 try{
 for(const [width,height]of [[1440,900],[1366,768],[900,723],[844,390],[390,844],[320,568]]){
   const small=width<900
   const p=await browser.newPage({viewport:{width,height},isMobile:small,hasTouch:small,offline:true,reducedMotion:width===320?'reduce':'no-preference'})
   p.setDefaultTimeout(4700)
   p.on('pageerror',e=>issues.push(e.message))
   p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('requests network')})
   const tap=id=>small?p.tap(id):p.click(id)
   await p.goto(pathToFileURL(file).href)
   await p.waitForFunction(()=>document.getElementById('bearing').innerText.includes('°'))
   const stats=()=>p.evaluate(()=>['actor','split','layer'].map(id=>{
     const canvas=document.getElementById(id)
     const a=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
     let count=0,hash=2166136261
     for(let j=0;j<a.length;j+=4)if(a[j+3]){count++;hash=Math.imul(hash^a[j],16777619)}
     return [count,hash]
   }))
   const checkSize=async()=>{assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('button,input,select,a')].every(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.right<=innerWidth+1&&b.left>=-1})),String(width)+' overflow')}
   if(width!==320)await tap('#spin')
   assert.equal(await p.innerText('#layers'),'284')
   const first=await stats()
   assert(first[0][0]>20000)
   await checkSize()
   for(const id of ['petrel','kite']){
     await tap('#'+id);await tap('[data-pose="boost"]')
     assert.equal(await p.innerText('#layers'),id==='kite'?'356':'284')
     for(const part of ['hull','head','shoulder','wing','foot']){
       await p.selectOption('#part',part)
       await tap('#open');await p.waitForTimeout(52)
       const shot=await stats()
       assert(shot[1][0]>45&&shot[2][0]>5,part+' section disappeared')
       await tap('#close');await p.waitForTimeout(52)
       const closed=await stats()
       assert.notEqual(shot[1][1],closed[1][1])
       await checkSize()
     }
   }
   await p.selectOption('#part','hull')
   await tap('#open')
   await tap('#scan')
   const n=await p.innerText('#which')
   await p.waitForTimeout(503)
   const m=await p.innerText('#which')
   assert.notEqual(n,m)
   await tap('#scan')
   const old=await p.innerText('#bearing')
   await p.locator('#actor').press('ArrowRight')
   await p.waitForTimeout(94)
   assert.notEqual(old,await p.innerText('#bearing'))
   await p.screenshot({path:path.join(folder,width+'.jpg'),fullPage:true,type:'jpeg',quality:95})
   await tap('.back')
   await p.waitForSelector('#duel')
   await tap('#duel')
   await p.waitForSelector('#boss')
   assert.match(await p.innerText('#boss'),/绯鸢/)
   summary.push({width,height,offline:true,parts:10,pose:true,spin:true,openClose:true,scan:true,gameLink:true})
   await p.context().close()
 }
 assert.deepEqual(issues,[])
 console.log('PASS hangar 6 viewports, 2 actors, 5 parts, 2 states and booting game')
 }finally{
   await browser.close()
   fs.writeFileSync(path.join(folder,'report.json'),JSON.stringify({summary,issues},null,2))
 }
})().catch(e=>{console.error(e);process.exitCode=1})
