// Only serves the local review page and the modules required for in-game landscape framing.
const {chromium}=require('node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const base=path.resolve(__dirname,'../..')
const allowed=new Set(['/art/squad/review.html','/game/alpine-rider.js','/game/geology.js','/game/icefall.js','/game/festival.js','/game/effects.js','/game/squad.js','/game/chase.js','/game/src/rules.js','/game/src/course.js','/game/alpine-forest.js','/game/alpine-world.js','/game/alpine-massif.js','/game/venue.js','/game/alpine-crags.jpg','/game/alpine-crags-lite.jpg','/game/three.module.min.js','/game/three.core.min.js'])
const server=http.createServer((req,res)=>{
 const url=req.url.split('?')[0]
 if(!allowed.has(url)&&!/^\/game\/(?:src\/)?[A-Za-z0-9_-]+\.js$/.test(url)){console.warn("Missing preview file",url);res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':url.endsWith('jpg')?'image/jpeg':url.endsWith('html')?'text/html; charset=utf-8':'application/javascript; charset=utf-8','Cache-Control':'no-store'})
 fs.createReadStream(path.join(base,url)).pipe(res)
})
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const origin='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader','--disable-background-networking','--no-first-run']})
 try{
   const mobile=process.argv[2]==='mobile'
   const page=await browser.newPage({viewport:mobile?{width:430,height:848}:{width:1800,height:1014},deviceScaleFactor:1,hasTouch:mobile})
   page.on('pageerror',e=>console.error(e.message))
   page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
   await page.goto(origin+'/art/squad/review.html'+(mobile?'?low':''))
   await page.waitForFunction(()=>window.ready,null,{timeout:13000})
   const args=process.argv.slice(2)
   for(const tag of args.length?args:['start','race','jump','flight','pass','ghost','close','air','pb']){
     if(!/^[a-z]+$/.test(tag))throw Error('Unexpected review set '+tag)
     const code=await page.evaluate(tag=>window.renderSheet(tag),tag)
     if(code)throw Error('WebGL error '+code)
     const file=path.join(__dirname,tag)
     await page.screenshot({path:file+'.png',fullPage:mobile})
     console.log('Rendered',tag)
   }
 } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())