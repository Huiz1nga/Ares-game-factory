import './build.mjs'
import {readFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {createScene} from '../../../production/forge/survive/index.mjs'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {independent,verifyReceipt} from './evidence.mjs'
import {createTrials} from './trial.mjs'
import assert from 'node:assert/strict'
const read=file=>readFile(new URL(file,import.meta.url),'utf8')
const json=async file=>JSON.parse(await read(file))
const sha=s=>createHash('sha256').update(s).digest('hex')
const recipe=await json('../survive-choice17/edited.recipe.json')
const {config}=readRecipe(recipe)
const known=await json('../survive-choice17/facts.json')
const trials=createTrials(createScene,config)
assert.equal(trials.start.x.toFixed(3),String(known.edited.atTurn.x))
assert.equal(trials.start.hp,2)
for(const invalid of [{flash:90,up:1},{flash:-1,up:1},{flash:1,up:91},{flash:null,up:-1},
  {flash:2.4,up:4},{flash:0,up:0,hp:2},{flash:0,up:'12'},null])assert.throws(()=>trials.run(invalid))
const testCases=[
  ['late',16,24,1,2],['rescue',9,24,2,2],['turnTooSoon',9,6,2,1],
  ['holdTooLong',9,42,2,1],['noFlash',null,24,1,1],['lost',null,90,0,1],
  ['lastSafe',13,24,2,2],['oneTickLate',14,24,1,2]
]
for(const [name,flash,up,hp,score] of testCases){
  const t=trials.run({flash,up}),r=t.report()
  const check=independent(r.runs)
  assert.deepEqual(t.state,check.s)
  assert.deepEqual(trials.start,check.start)
  assert.deepEqual(r.events,check.events)
  assert.deepEqual([r.hp,r.score,r.status],[hp,score,hp?'playing':'lost'])
  console.log(name,flash,up,hp,score,r.status)
}
assert.deepEqual(trials.run({flash:16,up:24}).report().runs,known.trials.find(t=>t.id==='delayed').input)
assert.deepEqual(trials.run({flash:9,up:24}).report().runs,known.trials.find(t=>t.id==='recover').input)
const counts={}
for(const up of [0,6,12,15,19,24,30,42,60,89,90]){
  for(const flash of [null,...Array.from({length:90},(_,i)=>i)]){
    const plan={up,flash},take=trials.run(plan)
    const {s,start}=independent(take.report().runs)
    assert.deepEqual(s,take.state)
    assert.deepEqual(start,trials.start)
    const result=s.status==='lost'?'lost':s.hp+'h'+s.score+'p'
    counts[result]=(counts[result]||0)+1
  }
}
console.log('1001 独立输入复演',counts)
if(process.argv[2]){
  const folder=process.argv[2]
  assert.match(folder,/^screens-[a-zA-Z0-9]+$/)
  const report=await json(folder+'/report.json')
  assert.ok(report.complete&&report.sessions.length===4)
  assert.equal(sha(await read('index.html')),report.source)
  for(const s of report.sessions){
    assert.ok(s.passed&&s.fit)
    assert.deepEqual([s.errors,s.blocked],[[],[]])
  }
  for(const [name,index] of [['second',1],['third',2]]){
    const html=await read(folder+'/'+name+'.html')
    assert.equal(sha(html),report.sessions[index].download.sha256)
    const input=JSON.parse(html.match(/<script type="application\/json" id="takes">([^<]*)<\/script>/)[1])
    assert.deepEqual(input,report.sessions[index].takes)
  }
  const traces=(await readdir(new URL(folder+'/',import.meta.url))).filter(n=>n.endsWith('.json')&&n!=='report.json')
  for(const name of traces){
    const record=await json(folder+'/'+name)
    verifyReceipt(record)
    const wrong=structuredClone(record)
    wrong.b.hp+=1
    assert.throws(()=>verifyReceipt(wrong))
  }
  console.log('浏览器证据',traces.length,'份重算通过，虚增一心均未通过')
}
