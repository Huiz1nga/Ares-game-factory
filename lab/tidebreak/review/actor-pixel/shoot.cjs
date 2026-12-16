const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-background-networking']});
try{
const page=await browser.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>console.error(e));page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:47361/')?route.continue():route.abort());
const lite=process.argv.includes('lite'),prefix=lite?'lite-':'';
await page.goto('http://127.0.0.1:47361/lab/tidebreak/review/actor-pixel/index.html'+(lite?'?lite':''));await page.waitForFunction(()=>!!window.ready,null,{timeout:3000});
for(const [name,fn] of [['poses',()=>window.show(.2)],['close',()=>window.closeup()],['gait',()=>window.gait()]]){
 await page.evaluate(fn);await page.screenshot({path:path.join(__dirname,prefix+name+'.png')});
}
const report=await page.evaluate(()=>window.report());console.log(report);fs.writeFileSync(path.join(__dirname,prefix+'timing.json'),JSON.stringify(report,null,2));
const audit=await page.evaluate(()=>window.audit());console.log(JSON.stringify(audit));fs.writeFileSync(path.join(__dirname,prefix+'audit.json'),JSON.stringify(audit,null,2));
if(process.argv.includes('terrain')){
 await page.goto('http://127.0.0.1:47361/lab/tidebreak/review/actor-pixel/terrain.html');await page.waitForFunction(()=>!!window.ready,null,{timeout:3000});
 for(const [name,angle] of [['terrain',2.53],['terrain-rear',.25]]){
  await page.evaluate(a=>window.view(a,1.1),angle);
  await page.screenshot({path:path.join(__dirname,name+'.png')});
 }
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
