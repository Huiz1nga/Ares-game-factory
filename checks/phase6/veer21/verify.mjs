import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {plan,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {factory,apply,buttons} from '../../phase5c/playback.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import * as module from './explain.mjs'

const path=name=>new URL(name,import.meta.url)
const read=name=>readFile(path(name),'utf8')
const sha=async name=>createHash('sha256').update(await read(name)).digest('hex')
const example=JSON.parse(await read('example.json'))
const {recipe,lead,clip,alternative}=example
assert.deepEqual(Object.keys(example).sort(),['alternative','clip','lead','recipe'])
assert.equal(new Set(recipe.ids).size,3)
const built=plan(recipe.ids,recipe.options)
assert.equal(built.status,'ready')
assert.deepEqual(compact(built),recipe)
const {config}=readRecipe(recipe)
assert.deepEqual(built.config,config)
assert.equal(config.engine,'survive')
const kit=batonKit(),create=await factory(config),dt=1/60
const length=kit.valid(clip)
assert.ok(length>=180&&length<=360)
assert.equal(kit.valid(alternative),length)
assert.ok(kit.valid(lead)>0&&kit.valid(lead)+length*2<=3600)
for(const seq of [clip,alternative])assert.ok(kit.valid([...lead,...seq]))
const expand=runs=>runs.flatMap(([m,n])=>Array(n).fill(m))
const ref=expand(alternative)
const diff=expand(clip).flatMap((m,i)=>m===ref[i]?[]:[[i+1,m^ref[i]]])
assert.deepEqual(diff,Array.from({length:6},(_,i)=>[46+i,16]))
const point=kit.seal(create,config,lead,54)
assert.ok(point)
const open=()=>kit.open(create,config,point)
const before=open().s
assert.deepEqual([before.hp,before.shield,before.score,before.cooldown],[3,1,2,0])
const fromStart=runs=>{
  const scene=create(config)
  apply(scene,runs)
  return scene.snapshot()
}
assert.deepEqual(fromStart(lead),before)
assert.equal(kit.open(create,{...config,seed:config.seed+1},point),null)

assert.deepEqual(Object.keys(module),['explain'])
const {explain}=module
// Only the local function source is serialized, never any external JSON or replay.
const standalone=await import('data:text/javascript;base64,'+Buffer.from('export '+explain.toString()).toString('base64'))
function message(a,b,c=config){
  const data=JSON.stringify([c,a,b])
  const result=explain(c,a,b)
  assert.deepEqual(standalone.explain(...JSON.parse(data)),result)
  assert.equal(JSON.stringify([c,a,b]),data)
  if(result){
    assert.deepEqual(Object.keys(result).sort(),['detail','headline'])
    assert.ok(result.headline&&result.detail)
  }
  return result
}
const keys=Array.from({length:32},(_,i)=>buttons(i))
const counters=['dashes','dodges','wind','gold','blocks','hits']
const events=(s,t)=>counters.filter(k=>t[k]!==s[k])
const state=s=>Object.fromEntries(['status','hp','shield','score','target',...counters,'x','y'].map(k=>[k,s[k]]))
function follow(scene,runs){
  let s=scene.snapshot(),tick=0
  const log=[]
  for(const [m,n] of runs)for(let i=0;i<n&&s.status==='playing';i++){
    scene.step(dt,keys[m]);tick++
    const t=scene.snapshot(),change=events(s,t)
    if(change.length)log.push([tick,...change])
    s=t
  }
  return {tick,s,log}
}
function observe(runs,guard=false){
  const {scene}=open()
  const {tick,s,log}=follow(scene,runs)
  assert.deepEqual(fromStart([...lead,...runs]),s)
  const result={runs,tick,log,end:state(s),explanation:message(before,s)}
  if(guard){
    assert.equal(tick,length)
    const sealed=kit.seal(create,config,[...lead,...runs],54)
    assert.ok(sealed)
    assert.deepEqual(kit.open(create,config,sealed).s,s)
    const still=follow(scene,[[0,54]])
    assert.deepEqual(still.log,[])
    assert.equal(still.s.status,'playing')
    result.neutralTicks=still.tick
  }
  return result
}
const main=observe(clip,true),other=observe(alternative,true)
assert.deepEqual(main.log,[[46,'dashes'],[49,'dodges'],[99,'wind'],[194,'gold']])
assert.deepEqual(other.log,[[55,'blocks'],[131,'hits']])
assert.deepEqual([main.end.hp,main.end.shield,main.end.score],[3,1,4])
assert.deepEqual([other.end.hp,other.end.shield,other.end.score],[2,0,2])
assert.match(main.explanation.headline,/躲过1次/)
assert.match(other.explanation.headline,/挡了1次，掉了1颗心/)
const neutral=observe([[0,54]]),idle=observe([[0,length]]),dashOnly=observe([[18,6]])
assert.equal(neutral.explanation,null)
assert.equal(dashOnly.end.dashes,1)
assert.equal(dashOnly.end.dodges,0)
assert.equal(dashOnly.explanation,null)
assert.equal(idle.end.score,before.score)
assert.match(idle.explanation.headline,/掉了2颗心/)
const late=observe([[2,55],[18,6],[2,41],[5,114]])
assert.deepEqual([late.end.hp,late.end.shield,late.end.score],[3,1,4])
assert.equal(late.end.blocks,1)
assert.equal(late.end.dodges,0)
assert.match(late.explanation.headline,/护盾挡了1次/)
assert.match(late.explanation.detail,/当前有盾/)
const guarded=observe([[2,55]])
assert.deepEqual([guarded.end.shield,guarded.end.hp],[0,3])
assert.match(guarded.explanation.headline,/没掉心/)
const win=observe([...clip,[9,15],[1,119]])
const loss=observe([[0,420]])
assert.equal(win.end.status,'won')
assert.equal(loss.end.status,'lost')
assert.match(win.explanation.headline,/集齐5枚光团/)
assert.match(loss.explanation.headline,/心数归零/)
const moved=observe([[2,30]])
assert.equal(moved.explanation,null)
const a=fromStart([...lead,...clip]),b=fromStart([...lead,...alternative])
assert.equal(message(before,before),null)
assert.equal(message(a,before),null)
assert.equal(message(a,b),null)
assert.equal(message(before,a,{...config,engine:'fly'}),null)
assert.equal(message(before,a,{...config,target:7}),null)
assert.equal(message(before,{score:4}),null)
assert.equal(explain(config,null,b),null)
assert.equal(explain(config,b,{}),null)
// A dodge may be registered after the dash key is released. Check that the
// summary describes the observed encounter without inventing a second press.
const startDash=fromStart([...lead,[2,45],[18,1]])
const contact=fromStart([...lead,[2,45],[18,1],[2,3]])
assert.equal(contact.dashes,startDash.dashes)
assert.equal(contact.dodges,startDash.dodges+1)
const carried=message(startDash,contact)
assert.match(carried.headline,/躲过1次/)
assert.doesNotMatch(carried.headline+carried.detail,/按下|发动/)
const picked=message(fromStart(lead.slice(0,2)),before)
assert.match(picked.detail,/当前有盾/)

// Vary the action start without changing directions or the length.
const avoids=[]
for(let gap=1;gap<96;gap++){
  const s=fromStart([...lead,[2,gap],[18,6],[2,96-gap],[5,114]])
  if(s.dodges===1&&s.blocks===0&&s.hits===0&&s.score===4&&s.shield===1)avoids.push(gap)
}
const windows=[]
for(const gap of avoids){
  if(windows.at(-1)?.[1]===gap-1)windows.at(-1)[1]=gap
  else windows.push([gap,gap])
}
assert.ok(avoids.includes(45)&&!avoids.includes(55))
// Self-generated combinations, no named examples or external logs.
let pairs=0,positive=0
for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7])
for(const feel of ['flow','snap','weight'])for(const pattern of ['switch','sweep','pulse']){
  const c={...config,difficulty,target,feel,pattern,seed:701+pairs}
  const g=create(c)
  for(const piece of [lead,clip,[[0,150]],[[1,60],[4,30]]]){
    const old=g.snapshot()
    if(old.status!=='playing')break
    const {s}=follow(g,piece)
    const words=message(old,s,c)
    const change=events(old,s).some(k=>k!=='dashes')
    assert.equal(Boolean(words),change)
    if(words)positive++
    pairs++
  }
}
const evidence={
  hashes:{example:await sha('example.json'),explain:await sha('explain.mjs'),engine:await sha('../../../production/forge/survive/index.mjs')},
  config,point,before:state(before),actionOnlyDifference:diff,main,other,
  controls:{neutral,idle,moved,dashOnly,guarded,late,win,loss,carried,picked},windows,pairs,positive
}
if(process.argv.includes('--record'))await writeFile(path('evidence.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'})
assert.deepEqual(JSON.parse(await read('evidence.json')),evidence)
console.log({point:point.end,ticks:[kit.valid(lead),length],main:main.explanation,other:other.explanation,late:late.explanation,windows,pairs,positive})
