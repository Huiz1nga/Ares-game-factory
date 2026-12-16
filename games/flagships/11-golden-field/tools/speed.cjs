const fs=require('node:fs'),{chromium}=require('playwright')
;(async()=>{
 const bin=await chromium.launch({executablePath:require('./browser.cjs').options().executablePath,headless:true})
 const output=[]
 try{
 for(const [w,h,lite]of [[1280,720,false],[844,390,true],[390,844,true]]){
  let p=await bin.newPage({viewport:{width:w,height:h},hasTouch:lite,isMobile:lite,deviceScaleFactor:1})
  p.on('pageerror',e=>console.error(e.stack))
  await p.goto(new URL('../review/speed.html',process.env.TB_BASE).href)
  let result=await p.evaluate(v=>window.benchmark(v),lite)
  console.log([result.viewport,result.pixel,...['waterGround','plusGrass','plusStack','frame'].map(id=>result[id].workMs.median),result.frame.workMs.p95,result.present.intervalMs.p95,result.duel.workMs.median,result.duel.workMs.p95,result.duelPresent.intervalMs.p95,result.glError])
  output.push(result)
  fs.writeFileSync('review/bench.json',JSON.stringify(output,null,2))
  await p.close()
 }
 }finally{await bin.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
