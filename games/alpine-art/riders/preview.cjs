// Only serves the local review page and the game's own rider and Three modules.
const {chromium}=require('node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const base=path.resolve(__dirname,'../..')
const allowed=new Set(['/art/riders/review.html','/game/alpine-rider.js','/game/three.module.min.js','/game/three.core.min.js'])
const server=http.createServer((req,res)=>{
 const url=req.url.split('?')[0]
 if(!allowed.has(url)){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':url.endsWith('html')?'text/html; charset=utf-8':'application/javascript; charset=utf-8','Cache-Control':'no-store'})
 fs.createReadStream(path.join(base,url)).pipe(res)
})
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const origin='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader','--disable-background-networking','--no-first-run']})
 try{
   const page=await browser.newPage({viewport:{width:1680,height:1050},deviceScaleFactor:1})
   page.on('pageerror',e=>console.error(e.message))
   page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
   await page.goto(origin+'/art/riders/review.html')
   await page.waitForFunction(()=>window.ready,null,{timeout:45000})
   const args=process.argv.slice(2)
   for(const tag of args.length?args:['ski','board','bike','wing','board-turns','bike-bike','wing-wing','board-detail','bike-detail','lineup']){
     if(!/^(board|bike|ski|wing|lineup)(-(detail|turns|bike|wing))?$/.test(tag))throw Error('Unexpected review set '+tag)
     const data=await page.evaluate(tag=>window.renderSheet(...tag.split('-')),tag)
     const file=path.join(__dirname,tag)
     await page.screenshot({path:file+'.png'})
     fs.writeFileSync(file+'.json',JSON.stringify(data,null,2))
     console.log('Rendered',tag)
   }
 } finally {await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())