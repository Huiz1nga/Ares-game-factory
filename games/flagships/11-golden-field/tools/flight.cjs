const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const base='release/GoldenField.html',folder='review/'+(process.argv[2]||'hf-b')
;(async()=>{
 const b=await require('./browser.cjs').launch()
 try{
 const p=await b.newPage({viewport:{width:1440,height:810},offline:true})
 p.on('pageerror',e=>{console.error(e);process.exitCode=1});p.setDefaultTimeout(3500)
 const epoch=Date.UTC(2026,11,16,4,41,0)
 await p.clock.install({time:new Date(epoch)})
 await p.clock.pauseAt(new Date(epoch+1200))
 const click=async name=>{const a=await p.locator('#'+name).boundingBox();await p.mouse.click(a.x+a.width/2,a.y+a.height/2)}
 const step=async(ms,n)=>{await p.clock.runFor(ms);if(n)await p.screenshot({path:folder+'/'+n+'.jpg',type:'jpeg',quality:96})}
 await p.goto(pathToFileURL(path.resolve(base)).href)
 await step(125,'start')
 if(process.argv.includes('--bay')){
  await click('inspect');await step(416,'bay');await click('rigNext');await step(433,'bay2')
  await click('rigNext');await step(460,'bay3')
  for(let i=4;i<=6;i++){await click('rigNext');await step(192,'bay'+i)}
  await p.mouse.move(970,391);await p.mouse.down();await p.mouse.move(660,391,{steps:5});await p.mouse.up();await step(80,'turned')
  await click('exitBay')
 }
 await click('start')
 await p.keyboard.press('e');await step(285,'charge');await step(105,'beam')
 await p.keyboard.press('q');await step(259,'rack');await step(275,'launch');await step(260,'arc');await step(314,'impact')
 await p.keyboard.down('j');await p.keyboard.down('d');await step(238,'run')
 await p.keyboard.down('Space');await step(125,'dash')
 await p.keyboard.up('Space');await p.keyboard.up('d')
 for(let i=0;i<9;i++)await step(85,'strike-'+i)
 console.log(await p.innerText('body'))
 }finally{await b.close()}
})()
