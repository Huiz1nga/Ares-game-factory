const {chromium}=require('playwright');
(async()=>{
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-background-timer-throttling','--disable-background-networking','--enable-unsafe-swiftshader']});
try{
const args=process.argv.slice(2),lite=args.includes('lite'),size=args.includes('sheet')?430:800;
const page=await browser.newPage({viewport:{width:size,height:size}});page.on('pageerror',e=>console.error(e));page.on('console',msg=>{if(msg.type()==='error')console.error(msg.text())});
await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:47361/')? route.continue():route.abort());
await page.goto('http://127.0.0.1:47361/lab/tidebreak/review/actor/stage.html'+(lite?'?lite':''));await page.waitForFunction(()=>!!window.ready,null,{timeout:8000});
const data=await page.evaluate(()=>window.ready);console.log(data);
const path=require('node:path'),fs=require('node:fs');
const poses=args.filter(x=>!['lite','bench','sheet'].includes(x));
if(args.includes('sheet')){
  const pic=await page.evaluate(async poses=>{
    const g=document.createElement('canvas'),w=innerWidth,h=innerHeight;
    g.width=w*3;g.height=h*Math.ceil(poses.length/3);
    const c=g.getContext('2d');const source=document.querySelector('canvas');
    for(let i=0;i<poses.length;i++){window.review(poses[i],72);c.drawImage(source,(i%3)*w,Math.floor(i/3)*h);}
    return g.toDataURL('image/png').split(',')[1];
  },poses);fs.writeFileSync(path.join(__dirname,(lite?'lite-':'')+'poses.png'),Buffer.from(pic,'base64'));
}else for(const pose of poses){
 await page.evaluate(p=>window.review(p,75),pose);
 await page.screenshot({path:path.join(__dirname,(lite?'lite-':'')+pose+'.png')});
}
if(args.includes('bench')){
 const timing=await page.evaluate(()=>window.bench());
 console.log(timing);
 const report={
  scope:'Isolated Petrel rig, grid and contact disc. Draw and triangle totals exclude both helpers. Timings in milliseconds include the scene. GPU timing was not queried.',
  dimensions:[size,size],lite,source:'Local Edge WebGL2, synthetic run for 90 animation frames, first 11 intervals discarded',
  ...data,...timing
 };
 fs.writeFileSync(path.join(__dirname,(lite?'lite-':'')+'timing.json'),JSON.stringify(report,null,2)+'\n');
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
