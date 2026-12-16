import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {lookup} from '../../../studio/highlights/model.mjs'
import {moments,momentTime} from '../../../studio/highlights/moments.mjs'
import {takeOver} from '../../../studio/highlights/takeover.mjs'
import {createScene} from '../../../production/forge/survive/index.mjs'
import {assess,attempt,exhaustiveEnd,limits,ranges,replay,summary} from './measure.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const file=path=>new URL(path,import.meta.url)
const p=lookup.get('clip-91'),m=moments.get(p.id)
const archive=JSON.parse(await readFile(file('../../../studio/highlights/'+p.base+'timeline.json'),'utf8'))
const recording=archive[p.id]
const {scene,tick}=takeOver(createScene,p,archive,momentTime(m))
const prefix=[]
const recorded=recording.runs.flatMap(([mask,n])=>Array(n).fill(mask))
let left=tick
for(const [mask,n] of recording.runs){
  if(left===0)break
  prefix.push([mask,Math.min(left,n)])
  left-=Math.min(left,n)
}
assert.equal(left,0)
assert.equal(tick,m.tick)
assert.deepEqual(replay(p.config,prefix),scene.snapshot())
const report={clip:p.id,frame:m.frame,tick,prefix,limits,
  engine:sha(await readFile(file('../../../production/forge/survive/index.mjs'))),
  recording:sha(JSON.stringify(recording)),cases:[]}

function record(config,branch,result){
  // A saved witness must replay from frame zero, including any neutral wait.
  const s=summary(replay(config,[...branch,...result.input]))
  assert.deepEqual(s,result.end)
  return result
}
function sample(config){
  const decision=assess(config,prefix)
  assert.equal(decision.decision,'candidate')
  const {route,through}=decision.best
  const run=(r,d=0,from=prefix)=>record(config,from,attempt(config,from,r,d))
  const bands=[]
  for(const turn of [route.turn-3,route.turn,route.turn+3])for(const gap of [0,...limits.gaps]){
    const success=[],gains=[]
    for(let d=0;d<=decision.idle.elapsed;d++){
      const a=attempt(config,prefix,{...route,turn,gap},d)
      if(a.success)success.push(d)
      if(a.gain!==null)gains.push(d)
    }
    bands.push({turn,gap,scoreAndSurvive:ranges(success),scoreOnly:ranges(gains)})
  }
  const lead=Math.min(...bands.filter(b=>b.gap!==0).map(b=>b.scoreAndSurvive[0]?.[0]===0?b.scoreAndSurvive[0][1]:-1))
  assert.equal(lead,through)
  const safe=run(route,limits.minDelay)
  const last=run({...route,gap:9},through)
  const late=run({...route,gap:9},through+1)
  const wrong=run({...route,second:2},limits.minDelay)
  const earlyDeath=run({...route,turn:33,gap:null})
  assert.ok(safe.success&&last.success&&!late.success&&!wrong.success)
  assert.ok(earlyDeath.gain!==null&&!earlyDeath.success&&earlyDeath.end.status==='lost')

  // Same time budget, different history. A six-frame warning rejects even when
  // an expert can escape instantly. Spending a dash changes the final result.
  const danger=decision.idle.elapsed
  const six=[...prefix,[0,danger-6]]
  const short=assess(config,six)
  assert.equal(short.decision,'tooShort')
  const clutch=run({...route,gap:3},0,six)
  assert.ok(clutch.success)
  const spent=[...prefix,[17,3]] // left + dash for three ticks
  const spentLoss=attempt(config,spent,null).elapsed
  const lock=[...spent,[0,spentLoss-3]]
  const dead=assess(config,lock)
  const proof=exhaustiveEnd(config,lock,3)
  assert.equal(dead.idle.elapsed,3)
  assert.equal(proof.survivors,0)
  const same=[...prefix,[0,danger-3]]
  const free=run({...route,gap:0},0,same)
  assert.equal(attempt(config,same,null).elapsed,3)
  assert.ok(free.success)
  assert.equal(dead.tick,tick+danger-3)

  const shifted=assess(config,[...prefix,[0,through-limits.minDelay+1]])
  assert.equal(shifted.decision,'tight')
  const portable=run({...route,turn:30},limits.minDelay)
  const authored=record(config,prefix,attempt(config,prefix,{first:4,second:1,turn:35,gap:3},41))
  const actual=authored.input.flatMap(([mask,n])=>Array(n).fill(mask))
  assert.deepEqual(actual,recorded.slice(tick,tick+actual.length))
  const neutral=assess(config,[])
  assert.equal(neutral.decision,'noCleanContrast')
  return {config,decision,bands,safe,last,late,wrong,earlyDeath,portable,authored,shifted,
    six:{short,clutch},lastThree:{freePrefix:same,free,spent:dead,proof},opening:neutral.decision}
}
for(const feel of [p.config.feel,'snap']){
  const one=sample({...p.config,feel})
  const {decision,bands,safe,shifted,lastThree}=one
  report.cases.push(one)
  console.log(feel,'idle',decision.idle.elapsed,'pick',decision.best,'gain',safe.gain,
    'next failing cut',shifted.tick,'exhaustive',lastThree.proof)
  console.log(bands.filter(b=>b.turn===decision.best.route.turn).map(b=>[b.gap,b.scoreAndSurvive.flat()]))
}
assert.equal(report.cases[0].authored.success,true)
assert.equal(report.cases[1].authored.success,false)
assert.equal(report.cases[1].portable.success,false)
// Candidate edits on the actual video-frame grid. A longer idle lifetime does
// not imply an easier start, so freshly replay each earlier prefix.
const grid=[]
for(const {config} of report.cases)for(const offset of [-12,-6,0,1]){
  const frame=m.frame+offset
  const {tick:at,scene:official}=takeOver(createScene,p,archive,(frame+.5)/30)
  const runs=[]
  for(const mask of recorded.slice(0,at)){
    if(runs.at(-1)?.[0]===mask)runs.at(-1)[1]++
    else runs.push([mask,1])
  }
  assert.deepEqual(replay(p.config,runs),official.snapshot())
  const {best,decision,idle,cut}=assess(config,runs)
  assert.equal(cut.hp,1)
  assert.equal(cut.score,1)
  grid.push({feel:config.feel,frame,at,runs,idle:idle.elapsed,decision,...best})
}
console.table(grid.map(({runs,route,...row})=>({...row,turn:route.turn})))
const gridFile=file('cut-table.json')
assert.deepEqual(grid,JSON.parse(await readFile(gridFile,'utf8')))
assert.throws(()=>assess(p.config,[[32,1]]))
assert.throws(()=>assess(p.config,[[1,0]]))
assert.throws(()=>assess({...p.config,engine:'other'},prefix))
assert.equal(assess(p.config,[...prefix,[0,60]]).decision,'ended')
const dest=file('evidence.json')
assert.deepEqual(report,JSON.parse(await readFile(dest,'utf8')),'结果与本次证据不同，请确认版本')
console.log('PASS',sha(JSON.stringify(report)))
