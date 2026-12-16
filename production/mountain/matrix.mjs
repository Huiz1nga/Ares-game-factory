// Deterministic rules coverage. Does not substitute for timed browser sessions or usability tests.
import {resolve,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const base=resolve(dirname(fileURLToPath(import.meta.url)),'../../../燃雪山脊')
const {clamp,courseFor,configure,stampKey}=await import(pathToFileURL(resolve(base,'game/src/course.js')))
const {enter,step,desired,waiting}=await import(pathToFileURL(resolve(base,'game/src/rules.js')))
const studio=readFileSync(new URL('./studio.js',import.meta.url),'utf8')
const profiles=[['轻松',18,13],['标准',22,9],['高手',28,7]]
for(const [title,speed,width] of profiles)assert.ok(studio.includes("'"+title+"',"+speed+','+width+']'))
const records=[]
for(const [level,speed,gateWidth] of profiles)for(const scene of ['sunset','blue']){
 for(const course of ['summit','skyline','free','dash','glide']){
   for(const sport of (course==='glide'?['ski']:['ski','board','bike'])){
     for(const target of course==='dash'?Array.from({length:21},(_,i)=>4+i):[12]){
       const cfg=configure({course,sport,speed,gateWidth,target,scene})
       const c=courseFor(cfg)
       const s=enter(cfg),history=[]
       while(!s.done&&s.tick<12000){
         const x=s.next?.two?s.next.high:desired(s)
         const ax=clamp((x-s.x-s.v*.075)*.65,-1,1)
         if(s.sport!==history.at(-1))history.push(s.sport)
         step(s,ax,!s.wing&&waiting(s)<12)
       }
       assert.ok(s.done&&Number.isFinite(s.elapsed)&&s.passed+s.miss<=c.gates.length)
       assert.equal(history[0],course==='glide'?'wing':sport)
       if(course==='dash')assert.equal(c.gates.length,target)
       records.push({level,...cfg,routeKey:stampKey(cfg),win:s.win,gates:c.gates.length,passed:s.passed,miss:s.miss,elapsed:Number(s.elapsed.toFixed(3)),gear:history})
     }
   }
 }
}
assert.equal(records.length,438)
const unique=new Set(records.map(r=>r.routeKey))
const fails=records.filter(r=>!r.win)
const result={scope:'pure rules; deterministic steering, no screen or human rating; scene pairs share simulation',runs:records.length,uniqueRules:unique.size,won:records.length-fails.length,allGates:records.filter(r=>r.gates===r.passed).length,records}
writeFileSync(resolve(base,'qa/maker03/matrix.json'),JSON.stringify(result,null,2)+'\n')
console.log(result.runs,result.uniqueRules,result.won,result.allGates,JSON.stringify(fails.slice(0,1)))
assert.equal(fails.length,0)
