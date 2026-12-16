// Browser-only inputs. No private game APIs or state injection.
import fs from 'node:fs'
import {contacts} from './contacts.mjs'
import {measureControls} from './controls.mjs'
import path from 'node:path'
import http from 'node:http'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
import {digest,fileHash,read,write,safeFile} from './content.mjs'
const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',webp:'image/webp',wasm:'application/wasm',woff2:'font/woff2',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',mp4:'video/mp4',glb:'model/gltf-binary'}
function serve(root){
 const s=http.createServer((req,res)=>{
   try{
     const url=decodeURIComponent(req.url.split('?')[0])
     const f=safeFile(root,url==='/'?'index.html':url.slice(1))
     res.setHeader('Content-Type',mime[f.split('.').pop()]||'application/octet-stream')
     res.setHeader('Cache-Control','no-store')
     fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
   }catch{res.statusCode=404;res.end()}
 })
 return new Promise((ok,no)=>s.once('error',no).listen(0,'127.0.0.1',()=>ok(s)))
}
export async function capture(planFile,dir,output,mode,options={}){
 assert(['desktop','phone'].includes(mode))
 const plan=read(planFile),cfg=plan[mode],slug=plan.slug
 assert(/^[a-z0-9-]+$/.test(slug)&&cfg.inputs&&cfg.expect)
 const touch=mode==='phone',size=cfg.size||(touch?{width:844,height:390}:{width:1280,height:720})
 const out=path.resolve(output,mode),root=path.resolve(dir)
 const outside=path.relative(root,out)
 assert(outside.startsWith('..'+path.sep)||path.isAbsolute(outside),'Put evidence outside build')
 fs.mkdirSync(out,{recursive:true})
 const prefix=path.join(out,slug)
 assert(!fs.existsSync(prefix+'.json'),'Preserve the old take. Choose a fresh output.')
 const artifact=digest(root),planHash=fileHash(planFile)
 const errors=[],events=[],shots=[]
 const req=createRequire(path.resolve('package.json'))
 let pw
 try{pw=req.resolve('playwright')}catch{
   try{pw=createRequire(import.meta.url).resolve('playwright')}catch{throw Error('Run npm install --no-save playwright in your working folder, then npx playwright install chromium')}
 }
 const {chromium}=req(pw)
 const browser=await chromium.launch({executablePath:process.env.GAME_CHROME||undefined,args:['--mute-audio','--no-proxy-server']})
 let server,ctx,page
 try{
   server=await serve(root)
   const originURL='http://127.0.0.1:'+server.address().port
   ctx=await browser.newContext({viewport:size,isMobile:touch,hasTouch:touch,deviceScaleFactor:touch?1.5:1,locale:plan.locale||'zh-CN',serviceWorkers:'block',
      ...(options.film?{recordVideo:{dir:out,size:{width:1152,height:648}}}:{})})
   await ctx.route('**/*',r=>{
     const u=new URL(r.request().url())
     if(u.origin===originURL||['blob:','data:'].includes(u.protocol))return r.continue()
     errors.push('external request '+u.origin);return r.abort()
   })
   page=await ctx.newPage()
   if(options.mix)await (await import('./mix.mjs')).attachMix(page)
   const audio=plan.sound?{contexts:0,voices:0,links:0,early:0}:undefined
   let beganInput=false
   if(audio){
     const meter=await ctx.newCDPSession(page)
     meter.on('WebAudio.contextCreated',()=>{audio.contexts++})
     meter.on('WebAudio.audioNodeCreated',({node})=>{
       if(/^(?:Oscillator|AudioBufferSource)(?:Node)?$/.test(node.nodeType)){
         audio.voices++
         if(!beganInput)audio.early++
       }
     })
     meter.on('WebAudio.nodesConnected',()=>{audio.links++})
     await meter.send('WebAudio.enable')
   }
   page.setDefaultTimeout(36000)
   page.on('pageerror',e=>errors.push(e.message))
   page.on('console',m=>{if(m.type()==='error'&&/Shader Error|WebGLProgram|GL_INVALID|context lost/i.test(m.text()))errors.push(m.text().slice(0,200))})
   page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+new URL(r.url()).pathname)})
   const started=Date.now(),stamp=()=>(Date.now()-started)/1000
   const video=page.video()
   const body=page.locator(plan.hud||'body'), text=async()=> (await body.innerText()).slice(0,2200)
   await page.goto(originURL+'/',{waitUntil:'domcontentloaded'})
   const scene=page.locator(plan.scene||'canvas').first()
   await scene.waitFor({state:'attached'})
   const click=async loc=>touch?loc.tap():loc.click()
   if(plan.wait)await wait(plan.wait)
   for(const label of cfg.start??plan.start??[]){
     const btn=label.startsWith('#')?page.locator(label):page.locator('button:visible:enabled').filter({hasText:label}).first()
     await btn.waitFor({state:'visible'})
     if(plan.settle)await wait(plan.settle)
     beganInput=true;await click(btn)
   }
   if(plan.ready)await page.locator(plan.ready).first().waitFor({state:'visible'})
   const origin=stamp(),before=await text()
   const rect=plan.scene?await scene.boundingBox():{x:0,y:0,...size}
   assert(rect&&rect.width>0&&rect.height>0)
   const point=str=>{const [x,y]=str.split(',').map(Number);assert(x>=0&&x<=1280&&y>=0&&y<=720);return {x:rect.x+x/1280*rect.width,y:rect.y+y/720*rect.height}}
   const cd=touch?await ctx.newCDPSession(page):null
   const frame=async()=>{
     const file=slug+'-'+shots.length+'.jpg',when=stamp(),hud=await text()
     const controls=await page.evaluate(measureControls)
     await page.screenshot({path:path.join(out,file),quality:92,timeout:9000})
     shots.push({file,stamp:when,text:hud,controls,sha256:fileHash(path.join(out,file)),events:events.length})
   }
   const fingers=touch?contacts(cd):new Set()
   async function holdTest(token){
     const id=token.slice(6)
     if(token[0]==='+'){
       const el=page.getByTestId(id)
       await el.waitFor({state:'visible'})
       const box=await el.boundingBox()
       assert(box?.width&&box.height,'invalid control')
       const x=box.x+box.width/2,y=box.y+box.height/2
       if(touch)await fingers.down(id,x,y)
       else{
         assert(!fingers.size,'only one active mouse button')
         await page.mouse.move(x,y);await page.mouse.down()
         fingers.add(id)
       }
     }else if(touch)await fingers.up(id)
     else{
       assert(fingers.delete(id),'inactive control')
       await page.mouse.up()
     }
   }
   const held=new Set()
   for(const token of cfg.inputs.trim().split(/\s+/)){
     if(token==='!'){await frame();continue}
     if(/^\d{2,}$/.test(token)){await wait(+token);continue}
     if(token.startsWith('until=')){
       const condition=new RegExp(token.slice(6),'iu')
       const deadline=Date.now()+12000
       while(!condition.test(await text())){assert(Date.now()<deadline,'Timed out waiting for '+token);await wait(24)}
       continue
     }
     beganInput=true
     const at=stamp()
     if(/^[+-]test=/.test(token))await holdTest(token)
     else if(fingers.size)throw Error('Release held controls before ordinary input, or hold a second test control')
     else if(token.startsWith('test='))await click(page.getByTestId(token.slice(5)))
     else if(token.startsWith('button='))await click(page.locator('button:visible:enabled').filter({hasText:token.slice(7)}).first())
     else if(token.includes(',')){
       const [str,ms]=token.replace(/^@/,'').split(':'),coords=str.split('>').map(point)
       if(token.startsWith('@')){assert(!touch);await page.mouse.move(coords[0].x,coords[0].y,{steps:4})}
       else if(touch){
         for(const [i,p] of coords.entries()){
           await cd.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[p]});await wait(98)
         }
         if(ms)await wait(+ms)
         await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
       }else{
         await page.mouse.move(coords[0].x,coords[0].y)
         await page.mouse.down()
         for(const p of coords.slice(1))await page.mouse.move(p.x,p.y,{steps:6})
         if(ms)await wait(+ms)
         await page.mouse.up()
       }
     }else{
       assert(!touch,'Phone requires a touch gesture')
       if(token.startsWith('+')){await page.keyboard.down(token.slice(1));held.add(token.slice(1))}
       else if(token.startsWith('-')){assert(held.delete(token.slice(1)));await page.keyboard.up(token.slice(1))}
       else await page.keyboard.press(token,{delay:57})
     }
     events.push({token,at,end:stamp()})
   }
   assert(!held.size&&!fingers.size,'Sticky input')
   if(video)await wait(Math.max(0,(origin+(plan.filmSeconds||10)-stamp())*1000))
   const readings=await page.evaluate(()=>new Promise(resolve=>{
     const series=[],tick=t=>{
       series.push(t)
       if(series.length<31)return requestAnimationFrame(tick)
       const times=series.slice(1).map((v,i)=>v-series[i]).sort((a,b)=>a-b)
       resolve({rafMedianMs:+times[14].toFixed(2),rafP95Ms:+times[28].toFixed(2),canvases:[...document.querySelectorAll('canvas')].slice(0,4).map(c=>[c.width,c.height]),overflow:document.documentElement.scrollWidth-innerWidth})
     };requestAnimationFrame(tick)
   }))
   const mix=options.mix?await (await import('./mix.mjs')).exportMix(page,prefix):undefined
   const end=stamp()
   await ctx.close();ctx=null
   if(video){await video.saveAs(prefix+'.webm');await video.delete()}
   assert.equal(artifact,digest(root),'Build changed during play')
   assert.equal(planHash,fileHash(planFile),'Plan changed during play')
   const report={schema:1,slug,mode,artifact,planHash,origin,end,before,inputs:cfg.inputs,events,shots,readings,errors,size,audio,mix,film:video?fileHash(prefix+'.webm'):null}
   write(prefix+'.json',report)
   assert.equal(errors.length,0,errors.join(' | '))
   assert(shots.some(s=>new RegExp(cfg.expect,'iu').test(s.text)),'Missing visible outcome '+cfg.expect)
   console.log(slug,mode,shots.length,'input events',events.length,readings.rafP95Ms)
   return report
 }catch(e){if(page&&!page.isClosed())await page.screenshot({path:prefix+'-error.jpg'}).catch(()=>{});throw e}
 finally{await ctx?.close().catch(()=>{});await browser.close();if(server){server.closeAllConnections();server.close()}}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [plan,dir,out]=process.argv.slice(2)
 for(const mode of ['desktop','phone'])await capture(plan,dir,out,mode,{film:mode==='desktop'&&process.argv.includes('--film'),mix:mode==='desktop'&&process.argv.includes('--mix')})
}
