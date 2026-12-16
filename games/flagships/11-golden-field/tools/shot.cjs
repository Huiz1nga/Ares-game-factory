const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',args:['--mute-audio']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720},offline:true})
 p.on('console',msg=>console.log(msg.text().slice(0,400)));p.on('pageerror',e=>console.log(e))
 await p.goto(pathToFileURL(path.resolve('release/GoldenField.html')).href)
 const shot=async(name)=>p.screenshot({path:'review/'+(process.argv[2]||'v1')+'/'+name+'.png'})
 await p.waitForTimeout(550)
 await shot('start')
 await p.click('#start',{timeout:3000})
 await p.keyboard.down('j');await p.keyboard.down('d')
 await p.waitForTimeout(330);await shot('run')
 await p.keyboard.down('Space');await p.waitForTimeout(270);await shot('boost')
 await p.keyboard.up('Space');await p.keyboard.up('d')
 await p.waitForTimeout(1450);await shot('hit')
 console.log(await p.evaluate(()=>{let g=document.querySelector('#world').getContext('webgl2');return [g.getError(),g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),document.body.innerText]}))
 }finally{await b.close()}
})()
