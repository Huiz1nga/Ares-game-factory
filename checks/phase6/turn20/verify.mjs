import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {factory,buttons,apply} from '../../phase5c/playback.mjs'
import {watchGoal} from './judge.mjs'

const file=name=>new URL(name,import.meta.url)
const json=async name=>JSON.parse(await readFile(file(name),'utf8'))
const {recipe,lead,goals}=await json('goals.json')
const {afterLead:r,fresh}=await json('runs.json')
const previous=await json('../turn19/case.json')
const kit=batonKit(),config=readRecipe(recipe).config,make=await factory(config)
const [light,reserve]=goals
assert.deepEqual(recipe,previous.recipe)
assert.deepEqual(lead,previous.lead)
assert.deepEqual([r.light,r.glide],previous.choices.map(c=>c.runs))
assert.deepEqual(goals.map(g=>[g.score,g.fuelAbove]),[[1,undefined],[2,50]])
assert.equal(config.engine,'traverse')
const point=kit.seal(make,config,lead,54)
assert.deepEqual(point,(await json('../turn19/evidence.json')).point)
const hand=kit.open(make,config,point).s
assert.ok(hand.status==='playing'&&hand.score===0&&hand.tick===360&&hand.speed===0&&hand.visited===0)
const len=runs=>runs.reduce((sum,[,n])=>sum+n,0)
const round=x=>Number(x.toFixed(4))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const brief=s=>({tick:s.tick,score:s.score,fuel:round(s.fuel),visited:s.visited,status:s.status})
const newTry=()=>kit.open(make,config,point).scene
function play(scene,script,list=goals){
  let s=scene.snapshot()
  const tests=list.map(g=>watchGoal(g,s)),results=list.map(()=>null)
  let minSpring=Infinity
  for(const [m,n] of script){
    const input=buttons(m)
    for(let j=0;j<n&&s.status==='playing';j++){
      scene.step(1/60,input)
      s=scene.snapshot()
      if(s.score===1)minSpring=Math.min(minSpring,dist(s,s.next.spring))
      for(let i=0;i<tests.length;i++){
        const hit=tests[i](s)
        if(results[i]) assert.equal(hit,results[i])
        else if(hit) results[i]=hit
      }
    }
  }
  return {s,results,minSpring}
}
function inspect(scene,script){
  const {s,results,minSpring}=play(scene,script)
  const marks=results.map(m=>m?{...m,fuel:round(m.fuel)}:null)
  return {marks,end:brief(s),...(Number.isFinite(minSpring)?{nearestSecondSpring:round(minSpring)}:{})}
}

const examples={}
for(const [name,script] of Object.entries(r)){
  if(name==='idle')assert.deepEqual(script,[[0,len(r.reserve)]])
  else assert.equal(kit.valid([...lead,...script]),len(lead)+len(script))
  const reference=inspect(newTry(),script)
  // No imported state. Play every complete example from the first frame too.
  assert.deepEqual(inspect(make(config),[...lead,...script]),reference,name)
  examples[name]=reference
}
examples.fresh=inspect(make(config),fresh)
const verdict={
  light:[true,null],glide:[null,null],edgeLight:[true,null],missLight:[null,null],
  reserve:[true,true],short:[true,false],edgeReserve:[true,true],missReserve:[true,false],
  recover:[true,true],fixSpring:[true,true],lateRefill:[true,false],
  idle:[null,null],emptyTank:[false,false],fresh:[true,true]
}
for(const [name,want] of Object.entries(verdict)){
  const {marks,end}=examples[name]
  assert.deepEqual(marks.map(m=>m?.met??null),want,name)
  assert.equal(end.status,name==='emptyTank'?'lost':'playing')
}
const {reserve:detour,short,lateRefill,missReserve,edgeReserve}=examples
assert.equal(detour.marks[0].tick,470)
assert.equal(detour.marks[1].tick,916)
assert.equal(detour.marks[1].tick-short.marks[1].tick,48)
assert.ok(short.end.visited===0&&detour.end.visited===1)
assert.ok(lateRefill.end.score===2&&lateRefill.end.fuel>reserve.fuelAbove)
assert.deepEqual(lateRefill.marks,short.marks)
assert.ok(missReserve.nearestSecondSpring>hand.chargeRadius&&edgeReserve.nearestSecondSpring<hand.chargeRadius)
assert.equal(missReserve.end.score,2)
assert.ok(missReserve.end.visited===0&&edgeReserve.end.visited===1)
assert.equal(r.missLight[0][1]-r.edgeLight[0][1],1)
assert.equal(r.edgeReserve[2][1]-r.missReserve[2][1],1)
assert.deepEqual(r.edgeReserve.slice(3),r.missReserve.slice(3))
assert.equal(examples.idle.end.fuel,round(hand.fuel))
const retry=newTry()
assert.equal(play(retry,r.short).results[1].met,false)
assert.throws(()=>watchGoal(reserve,retry.snapshot()),RangeError)
retry.reset()
apply(retry,lead)
assert.deepEqual(retry.snapshot(),hand)
assert.deepEqual(inspect(retry,r.reserve),detour)
for(const script of [r.light,r.reserve]){
  const delayed=play(newTry(),[[0,54],...script])
  const direct=play(newTry(),script)
  assert.deepEqual(delayed.results,direct.results.map(m=>m&&{...m,tick:m.tick+54}))
  const relaxed=play(newTry(),script.map(([mask,n])=>[mask,mask?n:n+60]))
  assert.deepEqual(relaxed.results,direct.results.map((m,i)=>m&&{...m,tick:m.tick+i*60}))
}

// From the same handoff, vary only one press at a time. Neutral tail stays put.
// Report the continuous success interval around the nominated duration.
function windowFor(script,i,goal){
  const [mask,n]=script[i]
  const passes=k=>play(newTry(),script.map((r,j)=>i===j?[mask,k]:r),[goal]).results[0]?.met===true
  let lo=n,hi=n
  assert.ok(passes(n))
  while(lo>1&&passes(lo-1))lo--
  while(hi<360&&passes(hi+1))hi++
  assert.ok(lo>1&&hi<360&&lo<=n-15&&hi>=n+15)
  return {mask,n,lo,hi}
}
const windows={
  light:windowFor(r.light,0,light),
  reserve:[0,2,3,4].map(i=>windowFor(r.reserve,i,reserve))
}
// Multiple timing offsets can compound. Include all failures, never retry a trial.
const offsets=[-15,0,15],jitter={tested:0,met:0,misses:[],savedAfterRefill:[0,0],noRefill:0}
for(const a of offsets)for(const b of offsets)for(const c of offsets)for(const d of offsets){
  const variation=[a,0,b,c,d,0]
  const script=r.reserve.map(([m,n],i)=>[m,n+variation[i]])
  const sc=newTry()
  const {results,s}=play(sc,script)
  jitter.tested++
  if(results[1]?.met){jitter.met++;continue}
  jitter.misses.push([a,b,c,d,s.score,round(s.fuel)])
  if(!s.visited){jitter.noRefill++;continue}
  // Separate follow-up, never change the first result. Nudge along the larger gap.
  let q=s,tries=0
  const followUp=[]
  for(;tries<2&&q.score===1;tries++){
    const dx=q.next.goal.x-q.x,dz=q.next.goal.z-q.z
    const m=Math.abs(dx)>Math.abs(dz)?(dx>0?2:1):(dz>0?4:8)
    const step=[[m,30],[0,54]]
    followUp.push(...step)
    q=apply(sc,step)
  }
  assert.ok(tries>0&&q.score===2&&q.fuel>50)
  assert.equal(play(newTry(),[...script,...followUp]).results[1].met,true)
  jitter.savedAfterRefill[tries-1]++
}

// Last refill can only come from the active leg. Moving a metre costs at least
// one unit. This deliberately optimistic bound ignores turns and sprint costs.
function upperLimit(s0,s1){
  const gap=s=>Math.max(0,dist(s.next.spring,s1.next.goal)-s.chargeRadius-s1.capture)
  return Math.min(s1.capacity,Math.max(s0.fuel+8,s1.capacity+8-gap(s0),s1.capacity+4-gap(s1)))
}
const matrix=[]
for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7]){
  const alt=readRecipe({...recipe,options:{...recipe.options,difficulty,target}}).config
  assert.deepEqual(alt,{...config,difficulty,target})
  const same=target===config.target&&difficulty===config.difficulty
  const sealed=kit.seal(make,alt,lead,54)
  assert.ok(sealed)
  assert.equal(!!kit.open(make,alt,point),same)
  const getScene=()=>kit.open(make,alt,sealed).scene
  const s0=getScene().snapshot()
  const s1=play(getScene(),r.light).s
  assert.equal(s1.score,1)
  const bound=upperLimit(s0,s1)
  const full=play(getScene(),r.reserve)
  const fast=play(getScene(),r.short)
  const repair=play(getScene(),r.recover)
  const springFix=play(getScene(),r.fixSpring)
  const trialThreshold=difficulty==='hard'?38:50
  const proposed={score:2,fuelAbove:trialThreshold}
  for(const script of [r.reserve,r.recover,r.fixSpring,r.short]){
    assert.equal(play(getScene(),script,[proposed]).results[0].met,script!==r.short)
  }
  assert.ok(full.s.fuel<=bound)
  assert.equal(bound>50,difficulty!=='hard')
  for(const test of [full,repair,springFix]){
    assert.equal(test.results[1].met,difficulty!=='hard')
    assert.equal(test.s.score,2)
    assert.ok(test.s.fuel>trialThreshold)
  }
  assert.equal(fast.s.score,2)
  assert.ok(fast.s.fuel<=trialThreshold)
  assert.equal(fast.results[1].met,false)
  assert.equal(play(getScene(),r.idle).s.score,0)
  matrix.push({difficulty,target,acceptsOriginalPoint:same,lit:s1.score,upperLimit:round(bound),
    detour:round(full.s.fuel),short:round(fast.s.fuel),recover:round(repair.s.fuel),
    fixSpring:round(springFix.s.fuel),above50:full.results[1].met,trialThreshold})
}
const evidence={config,point,hand:brief(hand),examples,windows,jitter,matrix}
if(process.argv.includes('--write')){
  await writeFile(file('evidence.json'),JSON.stringify(evidence,null,2).replace(/\[\s+([-0-9.,\s]+)\s+\]/g,(_,a)=>'['+a.replace(/\s/g,'')+']')+'\n')
}else assert.deepEqual(evidence,await json('evidence.json'))
console.log('OK',point.end,Object.keys(examples).length,'paths',matrix.length,'settings')
console.log('First and second light',detour.marks,'shortcut',short.marks[1])
console.log(windows,'multiple offsets',jitter.met,'/',jitter.tested)

