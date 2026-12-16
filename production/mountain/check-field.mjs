// This is a desktop rehearsal only. It never writes a physical-device classification.
import {resolve,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),snow=resolve(root,'../燃雪山脊')
const {session}=await import(pathToFileURL(resolve(snow,'checks/browser.mjs')))
const home=resolve(root,'output/交付/技术对齐-1216/燃雪山脊-设备复测.html')
const gameURL=pathToFileURL(home).href
const [tag='field01',limit='0']=process.argv.slice(2)
process.chdir(snow)
const dpr=Number(process.env.MOUNTAIN_DPR||2)
const q=await session({tag,device:'phone',gameURL,args:['--force-device-scale-factor='+dpr],options:{deviceScaleFactor:dpr}})
const p=q.page,game=p.frameLocator('iframe'),target=Number(limit)
const readInfo=async()=>p.locator('#fps').textContent()
const tap=async (page,sel)=>page.locator(sel).tap({timeout:3200})
const wait=async mode=>game.locator('body[data-state='+mode+']').waitFor({timeout:17000})
const started=Date.now()
const meter=()=>p.locator('#clock').innerText()
const sec=str=>{const [m,s]=str.split(' / ')[0].split(':');return Number(m)*60+Number(s)}
const phase=async()=>game.locator('body').getAttribute('data-state')
const checkTimer=async()=>{
 const a=await meter();await p.waitForTimeout(1260);const b=await meter()
 assert.equal(a,b)
}
try{
 await p.goto(q.url)
 await q.shot('intake')
 await p.selectOption('#device','desktop')
 await p.fill('#model','Windows desktop with emulated touch')
 await tap(p,'#begin')
 await wait('lobby')
 await p.waitForFunction(()=>document.getElementById('fps').textContent.includes('点出发'),null,{timeout:13000})
 const size=await game.locator('body').evaluate(()=>[innerWidth,innerHeight,devicePixelRatio])
 const box=await p.locator('iframe').boundingBox()
 assert.equal(size[2],dpr)
 assert.ok(Math.abs(size[0]-box.width)<1.5&&Math.abs(size[1]-box.height)<1.5)
 await checkTimer()
 assert.equal(await meter(),'00:00 / 10:00')
 await tap(game,'#start')
 await wait('play')
 await p.waitForTimeout(2130)
 await q.shot('riding')
 await tap(game,'#swap')
 await p.waitForTimeout(1360)
 await tap(game,'#pause')
 await wait('paused')
 await p.waitForTimeout(720)
 await checkTimer()
 await p.setViewportSize({width:844,height:390})
 await p.waitForTimeout(360);await q.shot('landscape')
 await game.getByText('继续滑行',{exact:true}).tap()
 await wait('play');await p.waitForTimeout(810)
 await p.setViewportSize({width:390,height:844})
 await tap(game,'#swap')
 await p.waitForTimeout(1200)
 if(target){
   let n=0
   while(sec(await meter())<target){
    assert.ok(Date.now()-started<(target+140)*1000,'rehearsal exceeded timing bound')
    const mode=await phase()
    if(mode==='won'){await game.getByText('再来一局',{exact:true}).tap()}
    else if(mode==='play'&&n++%4===0){
      try{await tap(game,'#swap')}catch(e){if(!['coast','won'].includes(await phase()))throw e}
    }
    if(n%12===1)q.save('progress',{seconds:sec(await meter()),status:await readInfo(),mode})
    await p.waitForTimeout(1880)
   }
 }
 await tap(p,'#end');await p.waitForSelector('#result:visible')
 assert.equal(await p.locator('iframe').count(),0)
 await p.fill('#note','内部演练。使用桌面模拟，未检查实体设备发热。')
 await q.shot('report')
 const [dl]=await Promise.all([p.waitForEvent('download',{timeout:4800}),tap(p,'#export')])
 const out=resolve(q.out,'form.json');await dl.saveAs(out)
 const data=JSON.parse(read(out,'utf8'))
 assert.equal(data.device.selfReported,'desktop')
 assert.ok(data.deviceEvidence.bothOrientations)
 assert.equal(data.deviceEvidence.targetReached,target>=600)
 assert.equal(data.unload,'acknowledged')
 assert.equal(data.measure.errors,0)
 assert.equal(data.measure.webglLoss,0)
 assert.equal(data.measure.pauses,1)
 assert.ok(data.measure.playSec>=Math.max(4,target))
 assert.ok(data.measure.frames>=60&&data.measure.p95Ms>0)
 assert.ok(data.measure.seen.length>=(target>=600?4:3))
 assert.equal(data.observations.heat,'未记录')
 assert.equal(data.observations.note,'内部演练。使用桌面模拟，未检查实体设备发热。')
 assert.ok(data.measure.wallMs>data.measure.playSec*1000+2000)
 assert.ok(data.measure.stages.length>=3)
 if(target>=600)assert.ok(data.measure.completed>=7)
 assert.deepEqual(q.resources,[])
 const details={size,editorSha:createHash('sha256').update(read(home)).digest('hex'),seconds:data.measure.playSec,fps:data.measure.avgFps,frames:data.measure.frames,ms95:data.measure.p95Ms,rounds:data.measure.completed,orientations:data.deviceEvidence.bothOrientations,actual:data.device.selfReported,unload:data.unload,timeMet:data.deviceEvidence.targetReached}
 q.save('proof',details);console.log(JSON.stringify(details))
 await tap(p,'#again')
 await p.waitForSelector('#intro:visible');assert.equal(await p.locator('#note').inputValue(),'')
 await tap(p,'#begin')
 await wait('lobby')
 assert.equal(await meter(),'00:00 / 10:00')
 await tap(p,'#end');await p.waitForSelector('#result:visible')
 assert.equal(await p.locator('#outcome').innerText(),'本轮提前结束')
}finally{await q.finish()}
