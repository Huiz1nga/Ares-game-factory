const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async()=>{
 const args=process.argv.slice(2);
 const mobile=args.includes('lite'),actors=args.includes('actors');
 const viewport=mobile?{width:896,height:414}:{width:1366,height:768};
 const name=(mobile?'m_':'')+(actors?'actors_':'');
 const errors=[];
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 try{
   const page=await browser.newPage({viewport});
   page.on('pageerror',e=>errors.push(e.stack||e.message));
   page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,500));});
   const host=process.env.BAY_PREVIEW_URL||'http://127.0.0.1:47361/lab/tidebreak/review/bay/index.html';
   await page.goto(host+'?'+(mobile?'lite&':'')+(actors?'actors&':'')+'still');
   await page.waitForFunction(()=>window.done===true,null,{timeout:12000});
   const check=await page.evaluate(()=>window.validate());
   assert.ok(check.minimumStructureRadius>17.8&&check.finite&&check.lights===0&&check.deckReceives&&check.dynamic.every(Boolean),JSON.stringify(check));
   const frames=[];
   for(const v of args.filter(s=>s!=='lite'&&s!=='actors')){
     const [id,t]=v.split('@');
     assert.match(v,/^[a-z]+(?:@[0-9.]+)?$/);
     const result=await page.evaluate(([id,t])=>window.shot(id,t?Number(t):4),[id,t]);
     if(!actors)assert.ok(result.calls-1<55);
     const file=name+v+'.jpg';
     await page.screenshot({path:path.join(__dirname,file),type:'jpeg',quality:96});
     frames.push({file,...result});
   }
   assert.ok(!errors.length,errors.join('\n'));
   const report={viewport,actors,mode:mobile?'lite':'desktop',scope:'Edge desktop WebGL, simulated viewport. Counts include the 1-draw, 1088-triangle preview sky. No real handset FPS measured.',check,frames,errors};
   fs.writeFileSync(path.join(__dirname,name+'check.json'),JSON.stringify(report,null,2)+'\n');
   console.log(name||'desktop',frames.map(f=>[f.id,f.calls,f.triangles]),errors);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
