const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']});
 try {
   const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>console.error(e));page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
   await page.goto('http://127.0.0.1:47361/lab/tidebreak/review/field.html');
   await page.waitForFunction(()=>typeof window.look==='function',null,{timeout:7000});
   for(const [v,p]of[['start',[0,2,22,2.9,0,3]],['north',[-3,-3,22,1.9,-4,-3]],['east',[8,-2,22,5.8,8,0]],['south',[-3,10,22,1.2,-3,10]]]){
     await page.evaluate(p=>window.look(...p),p);await page.screenshot({path:__dirname+'/field-'+v+'.png'});
   }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
