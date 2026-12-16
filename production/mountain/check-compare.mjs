import {resolve,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..'),snow=resolve(root,'../燃雪山脊')
const {session}=await import(pathToFileURL(resolve(snow,'checks/browser.mjs')))
const dir=resolve(process.argv[2]||resolve(root,'output/交付/技术对齐-1216/山地赛事二创'))
const {serve,pins}=await import(pathToFileURL(resolve(dir,'compare.mjs')))
process.chdir(snow)
const server=await serve()
const q=await session({tag:process.argv[3]||'maker03/compare',gameURL:server.url,size:{width:1436,height:820}})
const p=q.page,game=p.frameLocator('iframe'),test=[]
const read=(sel,root=p)=>root.locator(sel).innerText({timeout:4000})
const tap=(sel,root=p)=>root.locator(sel).click({timeout:4500})
const state=async s=>game.locator('body[data-state='+s+']').waitFor({timeout:15800})
const check=async (version,key)=>{
 await p.waitForFunction(()=>document.getElementById('event').textContent==='待出发'&&!document.getElementById('quit').disabled,null,{timeout:16000})
 await state('lobby')
 await p.waitForTimeout(750)
 const record={key,version,course:await read('#courseName',game),weather:await read('#weather',game),active:await read('#read'),previous:await read('#result')}
 const original=version===0
 assert.equal(record.course,original?'越峰联赛':'山脊闪降')
 assert.equal(record.weather.includes('夜场'),!original)
 assert.equal(record.previous,'')
 assert.ok(record.active.includes('@'+Object.keys(pins)[version]))
 assert.equal(await p.locator('iframe').count(),1)
 assert.equal(await p.locator('iframe').getAttribute('sandbox'),'allow-scripts')
 await q.shot(key)
 await tap('#start',game);await state('play')
 await p.waitForTimeout(520)
 record.speed=Number(await read('#km',game))
 record.gear=await read('#sportLabel',game)
 record.gates=await read('#count',game)
 assert.ok(record.gates.endsWith(original?'/36':'/8'))
 assert.equal(record.gear,original?'双板':'单板')
 if(original)assert.ok(record.speed>=74&&record.speed<=85)
 else{
   assert.ok(record.speed>=106&&record.speed<=116)
   await state('won')
   await p.waitForFunction(()=>document.getElementById('result').textContent.includes('425'),null,{timeout:3300})
   record.result=await read('#result')
   assert.equal(record.result,'9.65 秒　/　通过 8 门　/　花式 425 分')
   await q.shot('finish')
 }
 test.push(record)
}
try{
 await p.addInitScript(()=>{if(parent===window){
   window.acks=[]
   addEventListener('message',e=>{if(e.origin==='null'&&e.source===document.querySelector('iframe')?.contentWindow&&e.data.slug==='alpine-line')window.acks.push(e.data)})
 }})
 await p.goto(server.url)
 await check(0,'original')
 await tap('#remix')
 await check(1,'remix')
 await tap('#original')
 await check(0,'restored')
 await tap('#quit')
 await p.waitForFunction(()=>document.getElementById('event').textContent==='已退出')
 assert.equal(await p.locator('iframe').count(),0)
 const acks=await p.evaluate(()=>window.acks)
 assert.equal(acks.filter(m=>m.type==='ZAOCHANG_DISPOSED').length,3)
 assert.equal(acks.filter(m=>m.type==='ZAOCHANG_END').length,1)
 assert.deepEqual(server.log,[['GET','/',200],...Object.keys(pins).map(id=>['GET','/versions/alpine-line/'+id+'/play.json.gz',200])])
 for(const version of Object.keys(pins)){
   for(const forbidden of ['workspace.tar.gz','full.json.gz']){
     assert.equal((await fetch(server.url+'versions/alpine-line/'+version+'/'+forbidden)).status,404)
   }
 }
 assert.equal((await fetch(server.url+'remix.mjs')).status,404)
 assert.equal((await fetch(server.url+'compare.mjs')).status,404)
 assert.equal((await fetch(server.url,{method:'POST'})).status,405)
 q.save('comparison',{test,acks,log:server.log})
 console.log(JSON.stringify(test),server.log.length)
}finally{await q.finish();await server.close()}
