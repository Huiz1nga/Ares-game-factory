const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-background-networking']});
try{
const page=await browser.newPage({viewport:{width:1280,height:720}});
page.on('pageerror',e=>console.error(e));page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:47361/')?route.continue():route.abort());
const url='http://127.0.0.1:47361/lab/tidebreak/review/actor-pixel/rival/';
const before=process.argv.includes('before'),quick=process.argv.includes('quick');
const file=name=>path.join(__dirname,name);
await page.goto(url+'index.html');await page.waitForFunction(()=>!!window.qa,null,{timeout:4000});
async function duo(){
 await page.goto(url+'arena.html');await page.waitForFunction(()=>!!window.ready,null,{timeout:4000});
 for(const [name,mode] of [['duel',0],['together',1]]){
  await page.evaluate(mode=>window.duel(mode,1.2),mode);
  await page.screenshot({path:file(name+'.png')});
 }
}
if(quick){
 await page.evaluate(()=>qa.sheet(true,false));await page.screenshot({path:file('rival.png')});await duo();return;
}
for(const lite of [false,true]){
 const set=lite?'-lite':'',stem='pilot'+set,tag=before?'before':'after';
 if(before&&fs.existsSync(file(stem+'-before.png')))throw Error('Reference already frozen');
 await page.evaluate(lite=>qa.sheet(false,lite),lite);
 let png=await page.evaluate(()=>document.querySelector('canvas').toDataURL().split(',')[1]);
 fs.writeFileSync(file(stem+'-'+tag+'.png'),Buffer.from(png,'base64'));
 const report=await page.evaluate(lite=>qa.verify(false,lite),lite);
 if(!before){
  const base=JSON.parse(fs.readFileSync(file(stem+'-before.json')));
  const compare=await page.evaluate(lite=>qa.compare(lite),lite);
  report.compare={...compare,fullAnimation:report.pixels===base.pixels,socketTrack:report.sockets===base.sockets};
  if(compare.delta||!report.compare.fullAnimation||!report.compare.socketTrack)throw Error('Pilot changed: '+JSON.stringify(report.compare));
  const rival=await page.evaluate(lite=>qa.verify(true,lite),lite);
  await page.evaluate(lite=>qa.sheet(true,lite),lite);
  await page.screenshot({path:file('rival'+set+'.png')});
  fs.writeFileSync(file('rival'+set+'.json'),JSON.stringify(rival,null,2));
  console.log('Rival',rival);
 }
 fs.writeFileSync(file(stem+'-'+tag+'.json'),JSON.stringify(report,null,2));console.log('Pilot',report);
}
if(!before){
 const pairs=await page.evaluate(()=>[qa.pairTiming(false),qa.pairTiming(true)]);
 fs.writeFileSync(file('pairs.json'),JSON.stringify(pairs,null,2));console.log('Pairs',pairs);
 await duo();
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
