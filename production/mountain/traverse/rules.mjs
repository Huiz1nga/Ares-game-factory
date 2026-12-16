import {pathToFileURL} from 'node:url'
import {readFileSync, writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=resolve(process.argv[2]||'.local/p22/traverse')
const moduleAt=(d,file)=>import(pathToFileURL(join(d,'game',file)).href)
const old=resolve(process.argv[3]||'.local/p22/traverse-base')
const base=await moduleAt(old,'src/rules.js')
const {enter,step,runReplay}=await moduleAt(dir,'src/rules.js')
const {direct}=await moduleAt(dir,'src/reel.js')
const {cut,contest,comeback,shareReply,teamRun,record}=await moduleAt(dir,'pass.js')
const manifest=JSON.parse(readFileSync(join(dir,'build.json')))
const hash=x=>createHash('sha256').update(x).digest('hex')
assert.equal(manifest.sha256,hash(readFileSync(join(dir,manifest.file))))
assert.equal(JSON.parse(readFileSync(join(old,'build.json'))).sha256,'683f5f5967903e3202d2ebaeb5d3ac6b8744953a2070b6084bd268d5bcf9973d')
const report={human:false,devices:0,simulated:true,sha:manifest.sha256,legacy:0,legacyFrames:0,routes:[],branches:0,restores:0,rejected:0}
const sports=['ski','board','bike'],scenes=['sunset','blue']
const key=s=>[s.tick,s.d,s.x,s.v,s.sport,s.gear,s.passed,s.style,s.penalty,s.marks,s.zone,s.rings,s.perfect]
for(const course of ['summit','dash','skyline','glide','free'])for(const sport of sports)for(const scene of scenes){
 for(const preset of [{},{speed:18,gateWidth:13,target:7},{speed:28,gateWidth:7,target:16}]){
   const cfg={course,sport,scene,...preset}
   const a=base.enter(cfg),b=enter(cfg);assert.deepEqual(a,b)
   while(!a.done){
     const i=a.tick,g=Math.sin(i*.128),q=(i%180)<66
     base.step(a,g,q);step(b,g,q)
     assert.equal(a.d,b.d);assert.equal(a.sport,b.sport);assert.equal(a.passed,b.passed)
     assert.equal(a.x,b.x);assert.equal(a.style,b.style)
     report.legacyFrames++
   }
   assert.deepEqual(a,b);report.legacy++
 }
}
function invalidate(entry){
 const clone=structuredClone(entry)
 for(const bad of [{at:0},{at:9e9},{at:1.1},{version:2},{from:'user string'},{cfg:null},{cfg:{...entry.cfg,speed:64}},{cfg:{...entry.cfg,course:'dash'}},{music:true},{log:[[1,-150,1]]},{log:[[1,68,2]]},{log:[[1,50,0],[1,22,0]]},{log:[[-1,1,0]]},{log:[]},{log:'command'},{log:entry.log.slice().reverse()}]){
   assert.throws(()=>contest({...clone,...bad}));report.rejected++
 }
 assert.deepEqual(clone,entry)
}
for(const sport of sports)for(const scene of scenes){
 const s=teamRun({sport,scene}),idle=enter(s.cfg)
 while(!idle.done)step(idle)
 const replay=runReplay(s.cfg,s.log)
 assert.deepEqual(key(s),key(replay))
 assert(s.t>=65&&s.t<=75&&s.win&&s.passed===36&&s.marks===31)
 assert(!idle.win&&idle.passed===19)
 const edits=direct(s)
 assert.equal(edits.segments.length,9)
 assert.deepEqual([...new Set(s.team)].sort(),['bike','board','ski','wing'])
 const movement=[]
 const marks=[]
 let i=0,ax=0,hold=false
 const full=enter(s.cfg)
 while(!full.done){
   if(s.log[i]?.[0]===full.tick+1){ax=s.log[i][1]/100;hold=!!s.log[i++][2]}
   const before=full.sport,d=full.d,x=full.x
   step(full,ax,hold)
   if(full.sport!==before){
     assert(full.d>d&&full.d-d<1&&Math.abs(x-full.x)<.7)
     movement.push([before,full.sport,full.tick,Number(full.d.toFixed(2))])
   }
   if(full.events.some(e=>e.type==='mark'))marks.push([full.zone,full.sport,full.tick])
 }
 assert.equal(marks.length,5);assert.equal(movement.length,4)
 const shots=[]
 for(const shot of edits.segments){
   const frame=Math.round((shot.first+shot.end)/2),trial=cut(s,frame,'team')
   const prime=comeback(trial)
   if(shot.view!=='finish')assert.equal(frame,prime.tick)
   else assert.equal(prime.index,33)
   assert.equal(trial.opponent.score,3)
   const values=[]
   for(const turn of [0,-1,1]){
     const run=comeback(trial)
     assert.deepEqual(key(run),key(prime));report.restores++
     while(run.index<trial.end)step(run,run.tick-prime.tick<11?turn:0,false)
     const reply=shareReply(trial,run),delivery=contest(JSON.parse(JSON.stringify(reply.entry)))
     assert.deepEqual(key(comeback(delivery)),key(prime))
     assert.deepEqual(delivery.opponent,record(trial.source,run))
     assert(!('samples' in delivery.entry))
     assert(delivery.entry.log.every(([tick])=>tick<=run.tick))
     values.push(delivery.opponent.score)
     const next=comeback(delivery)
     while(next.index<trial.end)step(next,0,true)
     assert.deepEqual(shareReply(delivery,next).source,trial.source)
     report.branches++
   }
   shots.push({shot:shot.label,frame,start:trial.source.tick,sport:prime.sport,gate:prime.index+1,threeGatesIdleLeftRight:values})
 }
 if(sport==='ski'&&scene==='sunset'){
    assert.deepEqual(shots[5].threeGatesIdleLeftRight,[1,3,1])
    invalidate(cut(s,shots[5].frame,'team').entry)
 }
 report.routes.push({sport,scene,team:s.team,movement,marks,seconds:s.t,gates:s.passed,style:s.style,idleGates:idle.passed,highlightSeconds:edits.duration,shots})
}
assert.equal(report.legacy,90);assert.equal(report.routes.length,6)
writeFileSync(join(dir,'rules.json'),JSON.stringify(report,null,2)+'\n')
console.log('legacy:',report.legacy,'steps:',report.legacyFrames,'relays:',report.routes.length,'branches:',report.branches,'rejected:',report.rejected)
