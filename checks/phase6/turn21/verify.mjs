import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {plan,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {factory,apply,buttons} from '../../phase5c/playback.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import * as module from './explain.mjs'

const {explain}=module
assert.deepEqual(Object.keys(module),['explain'])
// Load the exported function alone, using only our local module's own source.
const source='export '+explain.toString()
const isolated=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).explain
const file=name=>new URL(name,import.meta.url)
const read=async name=>JSON.parse(await readFile(file(name),'utf8'))
const example=await read('example.json')
const {recipe,lead,clip,alternative}=example
assert.deepEqual(Object.keys(example).sort(),['alternative','clip','lead','recipe'])
const p=plan(recipe.ids,recipe.options),c=p.config
assert.equal(p.status,'ready')
assert.equal(c.engine,'traverse')
assert.equal(new Set(recipe.ids).size,3)
assert.deepEqual(p.tentative,[])
assert.deepEqual(compact(p),recipe)
assert.deepEqual(readRecipe(recipe).config,c)
const kit=batonKit(),make=await factory(c)
const point=kit.seal(make,c,lead,54)
assert.ok(point)
const start=kit.open(make,c,point).s
const steps=s=>s.reduce((n,r)=>n+r[1],0)
assert.equal(kit.valid(lead),start.tick)
assert.equal(steps(clip),steps(alternative))
assert.ok(steps(lead)+steps(clip)+steps(alternative)<=3600)
assert.equal(start.status,'playing')
assert.equal(start.score,1)
assert.equal(start.speed,0)
assert.equal(start.branches[1],'')
const freeze=v=>{
  if(v&&typeof v==='object'){
    Object.values(v).forEach(freeze)
    Object.freeze(v)
  }
  return v
}
function message(a,b,config=c){
  const args=freeze(JSON.parse(JSON.stringify([config,a,b])))
  const result=explain(...args)
  assert.deepEqual(isolated(...args),result)
  if(result){
    assert.deepEqual(Object.keys(result).sort(),['detail','headline'])
    assert.ok(result.headline.length&&result.detail.length)
  }
  return result
}
function run(scene,runs){
  apply(scene,runs)
  return scene.snapshot()
}
function resume(runs){return run(kit.open(make,c,point).scene,runs)}
function branch(script){
  const n=kit.valid(script)
  assert.ok(n>=180&&n<=360)
  assert.equal(kit.valid([...lead,...script]),start.tick+n)
  const scene=kit.open(make,c,point).scene,events={}
  for(const [mask,duration] of script){
    for(let i=0;i<duration;i++){
      scene.step(1/60,buttons(mask))
      const s=scene.snapshot(),t=s.tick-start.tick
      if(s.dashes>start.dashes)events.dash??=t
      if(s.visited>start.visited)events.spring??=t
      if(s.branches[start.score])events.fork??=t
      if(s.score>start.score)events.light??=t
    }
  }
  const end=scene.snapshot()
  assert.equal(end.status,'playing')
  assert.equal(end.tick,start.tick+n)
  assert.deepEqual(run(make(c),[...lead,...script]),end)
  const seal=kit.seal(make,c,[...lead,...script],54)
  assert.deepEqual(kit.open(make,c,seal).s,end)
  const waiting=run(scene,[[0,54]])
  assert.equal(waiting.status,'playing')
  assert.equal(waiting.score,end.score)
  scene.reset()
  assert.deepEqual(run(scene,lead),start)
  assert.deepEqual(run(scene,script),end)
  return {events,end,explanation:message(start,end),afterPause:{score:waiting.score,speed:waiting.speed}}
}
const fast=branch(clip),spring=branch(alternative)
assert.deepEqual(fast.events,{dash:56,fork:122,light:298})
assert.deepEqual(spring.events,{spring:158,fork:181})
assert.equal(fast.end.branches[1],'near')
assert.equal(spring.end.branches[1],'spring')
assert.equal(fast.end.score,2)
assert.equal(spring.end.score,1)
assert.ok(fast.end.fuel<start.fuel&&start.fuel<spring.end.fuel)
assert.deepEqual(fast.explanation,{headline:'点亮第 2 盏灯',detail:'经过近路一侧，冲刺 1 次，灯油 51 → 33。'})
assert.deepEqual(spring.explanation,{headline:'蓝泉补给 1 次',detail:'灯油 51 → 57，进度仍是 1/5，距下一盏灯约 2.3 米。'})

// Input contrasts are test evidence. The two-snapshot explanation never sees them.
const controls={
  noDash:clip.map(([m,n])=>[m&15,n]),
  walkLonger:[[5,55],[4,170],[6,75],[0,45]],
  missSpring:[[6,105],[4,90]],
  recover:[...alternative,[0,54],[5,36],[0,54]],
  idle:[[0,steps(clip)]]
}
const contrasts=Object.fromEntries(Object.entries(controls).map(([name,runs])=>{
  const s=resume(runs)
  return [name,{runs,tick:s.tick,score:s.score,visited:s.visited,side:s.branches[1],fuel:s.fuel,
    dashes:s.dashes,explanation:message(start,s)}]
}))
const {noDash,walkLonger,missSpring,recover,idle}=contrasts
assert.equal(noDash.score,1)
assert.equal(noDash.dashes,0)
assert.doesNotMatch(noDash.explanation.detail,/冲刺/)
assert.equal(walkLonger.score,2)
assert.equal(walkLonger.dashes,0)
assert.ok(walkLonger.fuel>fast.end.fuel)
assert.equal(missSpring.side,'spring')
assert.equal(missSpring.visited,0)
assert.match(missSpring.explanation.detail,/没补到油/)
assert.equal(recover.score,2)
assert.ok(recover.fuel>fast.end.fuel)
assert.equal(idle.explanation,null)
assert.equal(idle.fuel,start.fuel)
assert.equal(message(start,resume([[4,1]])),null)
assert.deepEqual(message({...start,hint:'无关文字'},{...fast.end,hint:'已补灯油'}),fast.explanation)
assert.equal(message(start,fast.end,{...c,engine:'drive'}),null)
for(const invalid of [null,{},start,{...fast.end,tick:0},{...fast.end,fuel:null},
   {...fast.end,target:7},{...fast.end,travel:0},{...spring.end,visited:0},
   {...spring.end,springs:[]},{...spring.end,next:null},{...spring.end,branches:['near']}])
  assert.equal(message(start,invalid),null)
assert.equal(message(fast.end,start),null)
assert.equal(message(start,run(make({...c,seed:c.seed+1}),lead.concat([[0,90]]))),null)

// Remaining in the circle and leaving it are not the same as earning a light.
const inside=resume(clip.slice(0,3)),outside=resume([...clip.slice(0,3),[6,85]])
const approach=resume([clip[0],clip[1],[6,20]])
assert.equal(inside.score,1)
assert.equal(outside.score,1)
assert.match(message(approach,inside).headline,/进入/)
assert.match(message(inside,outside).headline,/离开/)
assert.match(message(start,resume([[4,64]])).headline,/更近/)
assert.match(message(start,resume([[8,130]])).headline,/更远/)

const finishConfig={...c,target:3},lastGoal=make(finishConfig)
const preWin=run(lastGoal,[...lead,...clip])
const won=run(lastGoal,[[6,126],[4,66],[5,136],[0,45]])
assert.equal(won.status,'won')
assert.match(message(preWin,won,finishConfig).headline,/全部/)
const tired=make(c),toggles=Array.from({length:10},(_,i)=>[i%2?1:2,120])
const low=run(tired,toggles.slice(0,8)),lost=run(tired,toggles.slice(8))
assert.equal(lost.status,'lost')
assert.match(message(low,lost).headline,/用尽/)
assert.equal(message(lost,lost),null)

// Sanity-check the distance fallback away from the authored example.
// These are short movement probes, not claims that the fork works on other maps.
let probes=0
for(const world of ['alpine','ink','neon','dusk'])for(const pattern of ['pulse','sweep','switch'])
for(const feel of ['snap','weight','flow'])for(const difficulty of ['easy','normal','hard']){
  const cfg={...c,seed:731,world,pattern,feel,difficulty}
  const sc=make(cfg),initial=sc.snapshot()
  assert.match(message(initial,run(sc,[[4,65],[0,115]]),cfg).headline,/更近/)
  sc.reset()
  assert.match(message(initial,run(sc,[[8,120],[0,60]]),cfg).headline,/更远/)
  sc.reset()
  assert.equal(message(initial,run(sc,[[0,180]]),cfg),null)
  probes++
}
const evidence={config:c,point,start,fast,spring,contrasts,probes}
if(process.argv.includes('--write'))await writeFile(file('evidence.json'),JSON.stringify(evidence,null,2)+'\n')
else assert.deepEqual(evidence,await read('evidence.json'))
console.log('OK',point.end,start.tick,'+',steps(clip),'steps',fast.explanation,spring.explanation)
console.log('No dash / walk longer / spring missed / recovery / idle',
  Object.values(contrasts).map(s=>[s.score,+s.fuel.toFixed(2)]))
