const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
 p.on('console',msg=>console.log(msg.text().slice(0,400)));p.on('pageerror',e=>console.log(e))
 await p.goto(pathToFileURL(path.resolve('release/GoldenField.html')).href)
 const shot=async(name)=>p.screenshot({path:'review/'+(process.argv[2]||'v2')+'/'+name+'.png'})
 await p.click('#route');await p.waitForTimeout(470)
 await p.click('#start');let t=performance.now()
 await p.waitForTimeout(1360);await shot('danger')
 await p.keyboard.press('k')
 for(let [n,name] of [[1710,'guard'],[1910,'exchange'],[2170,'cut'],[2460,'rift'],[2960,'restore']]){
  await p.waitForTimeout(Math.max(0,n-performance.now()+t));await shot(name)
  console.log(name,Math.round(performance.now()-t),await p.innerText('#count'))
 }
 await p.keyboard.down('j');await p.keyboard.down('a');await p.waitForTimeout(565);await p.keyboard.up('a')
 await p.waitForTimeout(2100);await shot('resume')
 console.log(await p.innerText('#count'))
 assert.match(await p.innerText('#count'),/击破 [1-9].*反制 [1-9]/)
 }finally{await b.close()}
})()
