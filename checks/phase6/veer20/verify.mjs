import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {factory,buttons} from '../../phase5c/playback.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {canOffer,isMet,watch} from './goals.mjs'

const local=name=>new URL(name,import.meta.url)
const raw=name=>readFile(local(name))
const json=async name=>JSON.parse(await raw(name))
const sha=async name=>createHash('sha256').update(await raw(name)).digest('hex')
const pack=await json('challenges.json')
const {recipe,point,goals,hz}=pack
const [{id:wind},{id:guard}]=goals
const rules=Object.fromEntries(goals.map(g=>[g.id,g.rule]))
const previous=await json('../veer19/case.json')
const proved=(await json('../veer19/evidence.json')).proof
const kit=batonKit(),config=readRecipe(recipe).config,create=await factory(config)
const dt=1/hz,count=kit.valid(point.runs)
assert.equal(hz,60)
assert.deepEqual(recipe,previous.recipe)
assert.deepEqual(config,proved.config)
assert.deepEqual(point.runs,previous.lead)
assert.deepEqual(point,proved.point)
assert.deepEqual(kit.seal(create,config,point.runs,54),point)
assert.equal(count,120)
assert.throws(()=>watch({unknown:true}))
for(const g of goals)assert.ok(kit.valid([...point.runs,...g.runs])>count)

function environment(config,point){
  const entry=kit.open(create,config,point)
  assert.ok(entry&&canOffer(entry.s))
  assert.equal(entry.count,count)
  for(const g of goals)assert.ok(!isMet(g.rule,entry.s))
  return {config,point,entry:entry.s}
}
const base=environment(config,point)
const commands=Array.from({length:32},(_,m)=>buttons(m))
const fields=s=>({
  status:s.status,score:s.score,hp:s.hp,maxHp:s.maxHp,wind:s.wind,
  shield:s.shield,gold:s.gold,hits:s.hits,blocks:s.blocks
})
function step(scene,mask){scene.step(dt,commands[mask]);return scene.snapshot()}

// Negative controls include idle-only inputs. They are never saved as a baton.
function attempt(env,id,runs,fresh=false){
  const rule=rules[id],monitor=watch(rule)
  const scene=fresh?create(env.config):kit.open(create,env.config,env.point).scene
  let s=scene.snapshot(),t=fresh?-count:0,first=null,verdict=monitor(s),streak=0
  const events=[]
  assert.equal(verdict,'pending')
  if(fresh)assert.deepEqual([s.score,s.wind,s.shield,s.hp],[0,0,0,s.maxHp])
  const tape=fresh?[...env.point.runs,...runs]:runs
  for(const [m,n] of tape){
    assert.ok(commands[m]&&Number.isInteger(n)&&n>0)
    for(let i=0;i<n&&s.status==='playing';i++){
      const before=s
      s=step(scene,m);t++
      verdict=monitor(s)
      if(t<=0){
        assert.equal(verdict,'pending')
        if(t===0)assert.deepEqual(s,env.entry)
        continue
      }
      // A pickup and collision can occur in one step. Do not rely on s.event.
      for(const k of ['wind','gold','hits','blocks','dashes']){
        if(s[k]>before[k])events.push([t,k,s[k]])
      }
      if(s.status!=='playing')events.push([t,s.status])
      if(!first&&verdict!=='pending')first={tick:t,fromHead:t+count,...fields(s)}
      if(verdict==='met'&&isMet(rule,s)&&t===first.tick+streak)streak++
    }
  }
  return {trace:{runs,ticks:t,verdict,first,initialConsecutiveMet:streak,events,end:fields(s)},s}
}
function fromBoth(env,id,runs){
  const viaPoint=attempt(env,id,runs)
  const fresh=attempt(env,id,runs,true)
  assert.deepEqual(fresh,viaPoint)
  return viaPoint.trace
}
const checks={}
function example(name,id,runs,expected,firstTick){
  const r=fromBoth(base,id,runs)
  assert.equal(r.verdict,expected,name)
  assert.equal(r.first?.tick??null,firstTick,name)
  checks[name]={id,...r}
  return r
}
for(const [i,n] of [21,206].entries()){
  const g=goals[i]
  const r=example(g.id,g.id,g.runs,'met',n)
  assert.ok(r.initialConsecutiveMet>=31)
  const idle=example(g.id+'Idle',g.id,[[0,232]],'retry',g.id===wind?232:90)
  assert.deepEqual([idle.end.status,idle.end.score],['lost',1])
}
// Keep the total lengths equal. Exactly one input frame changes in each pair.
function oneStep(a,b){
  const bits=r=>r.runs.flatMap(([mask,n])=>Array(n).fill(mask))
  const x=bits(a),y=bits(b)
  assert.equal(x.length,y.length)
  assert.equal(x.filter((m,i)=>m!==y[i]).length,1)
}
const windShort=example('windShort',wind,[[4,16],[0,44]],'pending',null)
oneStep(windShort,example('windEdge',wind,[[4,17],[0,43]],'met',25))
example('windRepair',wind,[...windShort.runs,[4,36]],'met',62)
example('windWaitLost',wind,[[4,16],[0,236]],'retry',252)
const wrongCore=example('windOtherCore',wind,previous.choices[1].runs,'pending',null)
assert.deepEqual([wrongCore.end.score,wrongCore.end.wind],[2,1])
example('windOtherRepair',wind,[[8,36],[2,122]],'met',158)
const overshoot=example('guardOvershoot',guard,[[8,72],[2,133],[6,47]],'pending',null)
oneStep(overshoot,example('guardEdge',guard,[[8,72],[2,132],[6,48]],'met',219))
const repaired=example('guardRepair',guard,[...overshoot.runs,[17,3],[1,36]],'met',258)
assert.ok(repaired.initialConsecutiveMet>=31)
// Spending the shield before pickup three still leaves the next gold available.
// Only the hit at 372 makes a full-health finish impossible.
example('guardWaitLost',guard,[...overshoot.runs,[0,262]],'retry',372)
const noHeart=example('oneHeartShort',guard,[[4,36],[2,114]],'retry',96)
const noShield=example('oneShieldShort',guard,[[8,36],[2,122]],'retry',158)
assert.deepEqual([noHeart.end.score,noHeart.end.hp,noHeart.end.shield],[3,2,1])
assert.deepEqual([noShield.end.score,noShield.end.hp,noShield.end.shield],[3,3,0])
// A real one-frame change from no shield at the checkpoint to a short-lived pass.
const collision=[[8,72],[2,93],[6,87]]
const tie=example('sameTickBlock',guard,collision,'retry',203)
const rescued=example('nextTickTurn',guard,[[8,72],[2,94],[6,86]],'met',202)
oneStep(tie,rescued)
assert.equal(rescued.initialConsecutiveMet,2)
assert.equal(rescued.end.shield,0)
assert.equal(tie.first.score,3)
assert.equal(tie.first.blocks,1)
assert.equal(isMet(rules.guard,tie.first),false)
assert.equal(isMet(rules.guard,rescued.end),false)
assert.equal(isMet(rules.guard,{...rescued.first,score:4}),false)
assert.equal(isMet(rules.guard,{...rescued.first,status:'lost'}),false)
assert.equal(isMet(rules.wind,{}),false)

// Sweep input timings independently. No edits to public state at any point.
function ranges(to,ok){
  const spans=[]
  for(let i=0;i<=to;i++)if(ok(i)){
    if(spans.at(-1)?.[1]===i-1)spans.at(-1)[1]=i
    else spans.push([i,i])
  }
  return spans
}
function succeeds(env,id,path){
  const scene=kit.open(create,env.config,env.point).scene
  for(const [mask,n] of path)for(let j=0;j<n;j++){
    const s=step(scene,mask)
    if(isMet(rules[id],s))return true
    if(s.status!=='playing')return false
  }
  return false
}
function windows(env){
  return {
    startDelayWind:ranges(54,n=>succeeds(env,wind,[[0,n],...goals[0].runs])),
    startDelayGuard:ranges(54,n=>succeeds(env,guard,[[0,n],...goals[1].runs])),
    holdUp:ranges(90,n=>succeeds(env,wind,[[4,n]])),
    holdDown:ranges(150,n=>succeeds(env,guard,[[8,n],[2,120],[6,60]])),
    holdRight:ranges(165,n=>succeeds(env,guard,[[8,72],[2,n],[6,60]])),
    holdDiagonal:ranges(90,n=>succeeds(env,guard,[[8,72],[2,120],[6,n]]))
  }
}
const variants=[]
for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7]){
  const c=readRecipe({...recipe,options:{...recipe.options,difficulty,target}}).config
  const resealed=kit.seal(create,c,point.runs,54)
  assert.ok(resealed)
  if(difficulty!=='normal'||target!==5)assert.equal(kit.open(create,c,point),null)
  const env=environment(c,resealed)
  const neutral=kit.open(create,c,resealed).scene
  for(let i=0;i<54;i++)neutral.step(dt,commands[0])
  const after=neutral.snapshot()
  assert.equal(after.status,'playing')
  assert.equal(after.hp===after.maxHp,difficulty!=='hard')
  const trials=goals.map(g=>fromBoth(env,g.id,g.runs))
  assert.ok(trials.every(t=>t.verdict==='met'))
  assert.equal(trials[1].first.status,target===3?'won':'playing')
  const clash=fromBoth(env,guard,collision)
  if(difficulty==='normal')assert.equal(clash.verdict,target===3?'met':'retry')
  const timing=windows(env)
  if(difficulty!=='hard')for(const spans of Object.values(timing))assert.ok(spans.some(([a,b])=>b-a>=30))
  variants.push({difficulty,target,point:resealed.end,health:[env.entry.hp,after.hp],
    attempts:trials.map(r=>[r.first.tick,r.first.status,r.first.hp,r.first.shield]),
    sameTickProbe:[clash.verdict,clash.end.status,clash.end.shield],timing})
}
const evidence={
  hashes:{pack:await sha('challenges.json'),survive:await sha('../../../production/forge/survive/index.mjs'),
    original:await sha('../veer19/case.json')},config,point,start:fields(base.entry),checks,variants
}
assert.equal(evidence.hashes.original,proved.caseSha256)
if(process.argv.includes('--record'))await writeFile(local('evidence.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'})
assert.deepEqual(await json('evidence.json'),evidence)
// Vary both turns together over two closed half-second intervals. Keep the
// third leg constant, including inputs after the checkpoint, to catch cases
// where sampling just the final snapshot would give the wrong verdict.
const grid={met:0,shieldSpentAfterwards:0,latestPickupInDiagonal:0}
for(let down=60;down<=90;down++)for(let right=101;right<=131;right++){
  const trial=attempt(base,guard,[[8,down],[2,right],[6,60]]).trace
  assert.equal(trial.verdict,'met')
  grid.met++
  if(!trial.end.shield)grid.shieldSpentAfterwards++
  grid.latestPickupInDiagonal=Math.max(grid.latestPickupInDiagonal,trial.first.tick-down-right)
}
console.log('普通档双时机扰动',grid)
console.table(Object.fromEntries(Object.entries(checks).map(([key,v])=>[key,{
  result:v.verdict,first:v.first?.tick??'-',score:v.end.score,hp:v.end.hp,shield:v.end.shield,wind:v.end.wind
}])))
console.table(variants.map(v=>({difficulty:v.difficulty,target:v.target,health:v.health.join('→'),
  guardDelay:JSON.stringify(v.timing.startDelayGuard),holdRight:JSON.stringify(v.timing.holdRight),edge:v.sameTickProbe.join('/')})))
console.log('已复核原接力点、从头重演、单步反例、同局纠错和 9 种配置')
