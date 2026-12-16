const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
(async()=>{
const lite=process.argv.includes('lite'),prefix=lite?'m_':'';
const browser=await chromium.launch({channel:'msedge',headless:true});
const errors=[];
try{
const page=await browser.newPage({viewport:{width:1440,height:780}});
page.on('pageerror',e=>{errors.push(e.message);console.error(e)});page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text())}});
await page.goto('http://127.0.0.1:47361/lab/tidebreak/review/grove/index.html?still'+(lite?'&lite':''));
await page.waitForFunction(()=>window.done===true,null,{timeout:9000});
const report=await page.evaluate(()=>window.metrics());
for(const v of process.argv.slice(2).filter(n=>n!=='lite')){
 const [mode,t]=v.split('@');
 const {w,h}=await page.evaluate(([mode,t])=>window.shot(mode,t?Number(t):4),[mode,t]);
 await page.screenshot({path:path.join(__dirname,prefix+v+'.png'),clip:{x:0,y:0,width:w,height:h}});
}
console.log(JSON.stringify({...report,errors}));fs.writeFileSync(path.join(__dirname,prefix+'metrics.json'),JSON.stringify({...report,errors},null,2)+'\n');
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});


