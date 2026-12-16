// Frozen as-chosen rows stay in all public denominators. This is a separate
// hold list for selecting *distinct* demonstrations, not a score correction.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {factory,buttons} from '../../phase5c/playback.mjs'
import {digest,blind} from '../../phase5/common.mjs'
import {byId} from '../../../studio/forge/all.mjs'
const base=new URL('../../../docs/pm/evidence/',import.meta.url)
const read=name=>readFileSync(new URL(name,base),'utf8')
const sha=s=>createHash('sha256').update(s).digest('hex')
const plan=JSON.parse(read('round22/overlap.json')),frozen=blind()
const src={},rounds=[20,21,22],sets=[]
for(const n of rounds){
 const raw=read('round'+n+'/as-chosen.jsonl')
 src[n]=sha(raw)
 const rows=raw.trim().split('\n').map(s=>JSON.parse(s))
 assert.equal(rows.length,100)
 rows.forEach((r,i)=>{assert.equal(r.n,i+1);assert.deepEqual(r.ids,frozen.rows[i].ids)})
 sets.push(rows)
}
assert.equal(src[22],plan.source.fixed)
const get=n=>sets.at(-1)[n-1]
const repeats=plan.partialOrCore.rule.repeats.filter(x=>x.length>plan.partialOrCore.rule.cap)
const pairs=plan.partialOrCore.traceAndEnd.repeats
const groups=[...repeats,...pairs.filter(g=>!repeats.some(c=>g.every(n=>c.includes(n))))]
assert.deepEqual(groups,[[24,32,83,90],[9,48,56],[45,84]])
const labels=['unchanged','skip first confirm','skip first move','reverse first move','skip last confirm','no input']
function predict(make,c,tape,mode){
 const scene=make(c),input=tape.map(a=>[...a])
 const first=input.findIndex(([m])=>m&15)
 const ok=input.findIndex(([m])=>m&16)
 const last=input.findLastIndex(([m])=>m&16)
 assert(first>=0&&ok>=0&&last>ok)
 if(mode===1)input[ok][0]&=15
 if(mode===2)input[first][0]&=16
 if(mode===3){const m=input[first][0];input[first][0]=(m&16)|((m&5)<<1)|((m&10)>>1)}
 if(mode===4)input[last][0]&=15
 const frames=createHash('sha256'),history=[]
 let i=0,prev=-1
 function sample(){
   const v=scene.snapshot()
   if(v.score!==prev){history.push([i,v.score]);prev=v.score}
   frames.update(digest(v))
 }
 sample()
 for(const [mask,n] of input){
  const b=buttons(mode===5?0:mask)
  for(let k=0;k<n;k++){scene.step(1/60,b);i++;sample()}
 }
 const v=scene.snapshot()
 return {n:i,events:history,score:v.score,result:v.status,hp:v.hp??null,money:v.money??null,hash:frames.digest('hex'),end:digest(v)}
}
const report={rounds,src,originalDenominator:100,originalQualifying:23,participants:0,
 note:'Consecutive unchanged records. Withhold repeated decisions from fresh demo claims. Test each group under the same button schedule. Snapshot equality is bounded to the traces below. Different snapshots alone are not evidence of different gameplay.',
 labels,clusters:[],minimumDistinctChanges:plan.partialOrCore.rule.atLeastChanges}
for(const ids of groups){
 const demos=ids.map(n=>get(n)),records=[]
 for(const r of demos){
  const sig=v=>digest([v.n,v.ids,v.roles[0].key,v.input.hash,v.input.tape,v.input.events,v.input.end])
  for(const rows of sets)assert.equal(sig(rows[r.n-1]),sig(r),'changed evidence '+r.n)
  const make=await factory(r.config)
  const baseline=predict(make,r.config,r.input.tape,0)
  assert.equal(baseline.end,r.input.end);assert.deepEqual(baseline.events,r.input.events)
  records.push({n:r.n,title:byId.get(r.ids[0]).title,identity:sig(r),own:baseline,
    matchedInput:labels.map((l,i)=>predict(make,r.config,demos[0].input.tape,i))})
 }
 const identical=labels.map((l,i)=>new Set(records.map(r=>r.matchedInput[i].hash)).size===1)
 const hold=ids.length>plan.partialOrCore.rule.cap
 report.clusters.push({ids,records,hold,rule:demos[0].roles[0].key,identical,minimumChanges:hold?ids.length-plan.partialOrCore.rule.cap:0})
 console.log(ids,hold?'HOLD repeated rule':'PAIR watch','same full trace',identical.filter(Boolean).length,'of',labels.length,'scores',records.map(r=>r.matchedInput.map(p=>p.score).join('')).join('/'))
}
assert.equal(report.clusters.filter(x=>x.hold).length,2)
assert.equal(report.clusters.reduce((a,g)=>a+g.minimumChanges,0),3)
const body=JSON.stringify(report,null,2)+'\n'
if(process.argv.includes('--record'))writeFileSync(new URL('round22/isolation.json',base),body,{flag:'wx'})
assert.equal(read('round22/isolation.json'),body)
