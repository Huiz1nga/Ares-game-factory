import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
// Drive the normal RAF loop at an identical 60 Hz on both shipped builds.
// This captures the unmodified game composited by Chromium, no web page filters.
const [source='dist/index.html',folder='qa/look03/after',...views]=process.argv.slice(2)
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
const viewport={width:1920,height:1080}
const p=await browser.newPage({viewport})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
p.on('console',m=>{if(/error|warning/.test(m.type()))console.log(m.text().slice(0,2800));if(m.type()==='error')errors.push(m.text().slice(0,500))})
const log={source,sha256:createHash('sha256').update(readFileSync(source)).digest('hex'),viewport,engine:browser.version(),errors,shots:[]}
await p.addInitScript(()=>{
  const pending=new Map()
  let i=0,clock
  window.requestAnimationFrame=f=>{pending.set(++i,f);return i}
  window.cancelAnimationFrame=i=>pending.delete(i)
  window.stepFrame=()=>{
    if(clock===undefined)clock=performance.now()
    const q=[...pending.values()];pending.clear()
    for(const cb of q)cb(clock)
    clock+=1000/60
  }
})
try{
 for(const shot of views.length?views:['chase','gate','run','hit']){
   const race=shot.startsWith('race-')
   const [mode,angle,time,car]=shot.split('_')
   const alternate=mode==='dock'||mode==='rush'||mode==='mud'
   const q=alternate?mode.replace('mud','race')+'&car='+(car??'')+'&'+(angle==='chase'?'clean':angle==='hud'?'':'shot='+angle):race?'race&'+({'race-grid':'shot=grid','race-map':'shot=bend','race-hud':''}[shot]??'clean'):({chase:'clean',run:'clean',hit:'clean',normal:'',clay:'clay',draft:'draft'})[shot]??'shot='+shot
   await p.goto(pathToFileURL(source).href+'?'+q)
   await p.evaluate(()=>window.stepFrame())
   if(!await p.locator('body[data-ready]').count())throw Error('failed initial render')
   const steps=alternate?+time||0:{run:150,hit:248,'race-water':345,'race-bend':614,'race-gravel':749,'race-sprint':261}[shot]??0
   if(steps)await p.keyboard.down('w')
   for(let j=0;j<steps;j+=6){
     if(j===378&&shot.endsWith('_recover'))await p.keyboard.press('e')
     await p.evaluate(n=>{for(let i=0;i<n;i++)window.stepFrame()},Math.min(6,steps-j))
   }
   if(steps)await p.keyboard.up('w')
   const km=await p.locator('#km').textContent()
   await p.screenshot({path:folder+'/'+shot+'.png',timeout:25000})
   console.log(shot,steps,km)
   log.shots.push({shot,steps,km})
 }
}finally{
 writeFileSync(folder+'/capture.json',JSON.stringify(log,null,2))
 await browser.close()
}
if(errors.length)throw Error('page errors')
