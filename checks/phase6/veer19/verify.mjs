// node verify.mjs [--draw]   Recompute from live production modules, never restore a snapshot.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {readRecipe,validatePicks} from '../../../studio/forge/all.mjs'
import {factory,buttons,apply} from '../../phase5c/playback.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {render} from './canvas.mjs'

const file=name=>new URL(name,import.meta.url)
const sha=b=>createHash('sha256').update(b).digest('hex')
const read=name=>readFile(file(name))
const write=(name,b)=>writeFile(file(name),b,{flag:'wx'})
const record=process.argv.includes('--record')
const bytes=await read('case.json'),data=JSON.parse(bytes)
const {recipe,title,question,lead,choices}=data
const exact=(obj,names)=>assert.deepEqual(Object.keys(obj).sort(),names.split(' ').sort())
const short=(s,max)=>assert.ok(typeof s==='string'&&s.trim()===s&&s.length>0&&[...s].length<=max)
exact(data,'recipe title question lead choices')
exact(recipe,'version ids options')
exact(recipe.options,'difficulty seed target picks')
assert.equal(recipe.version,1)
assert.equal(recipe.ids.length,3)
assert.equal(new Set(recipe.ids).size,3)
assert.ok(recipe.options.picks.every(k=>typeof k==='string'&&k.length))
assert.ok(validatePicks(recipe.ids,recipe.options.picks))
const plan=readRecipe(recipe),{config}=plan
assert.equal(plan.status,'ready')
assert.deepEqual(plan.selections.map(v=>v.key),recipe.options.picks)
assert.deepEqual([config.engine,config.world,config.difficulty,config.target],['survive','neon','normal',5])
short(title,8);short(question,26);assert.equal(choices.length,2)
const create=await factory(config),kit=batonKit()
const scripts=[lead,...choices.map(c=>c.runs)]
const durations=scripts.map(seq=>kit.valid(seq))
assert.ok(durations.every(t=>t>0)&&durations.reduce((a,b)=>a+b,0)<=3600)
assert.equal(durations[1],durations[2])
for(const c of choices){
  exact(c,'label runs result')
  short(c.label,7);short(c.result,33)
  assert.ok(kit.valid([...lead,...c.runs])>0)
}
const [a,b]=choices.map(c=>c.runs)
assert.deepEqual(a.slice(1),b.slice(1))
assert.equal(a[0][1],b[0][1])
assert.deepEqual([a[0][0],b[0][0]],[4,8])

function state(s){
  const {x,y,hp,score,wind,gold,hits,blocks,shield,speed,radius,event,status}=s
  return {x,y,hp,score,wind,gold,hits,blocks,shield,speed,radius,event,status}
}
function follow(scene,runs){
  const events=[]
  let step=0,s=scene.snapshot()
  for(const [mask,n] of runs){
    for(let i=0;i<n;i++){
      assert.equal(s.status,'playing')
      scene.step(1/60,buttons(mask))
      const next=scene.snapshot()
      step++
      if(next.serial!==s.serial)events.push([step,next.event])
      s=next
    }
  }
  return {events,state:state(s)}
}
function neutral(scene){
  const before=scene.snapshot()
  const result=follow(scene,[[0,54]])
  assert.equal(result.state.status,'playing')
  assert.deepEqual([result.state.hp,result.state.score,result.events],[before.hp,before.score,[]])
  return result.state
}
const point=kit.seal(create,config,lead,54)
assert.ok(point)
const open=()=>kit.open(create,config,point)
assert.equal(kit.open(create,{...config,seed:config.seed+1},point),null)
assert.equal(kit.open(create,config,{...point,runs:[[0,120]]}),null)
const leadScene=create(config),handoff=follow(leadScene,lead)
assert.deepEqual(open().s,leadScene.snapshot())
const from=leadScene.snapshot()
assert.deepEqual([from.score,from.hp,from.shield,from.wind,from.hits,from.dashes],[1,3,0,1,0,0])
assert.ok(from.cores.find(c=>c.kind==='wind').y<from.y&&from.cores.find(c=>c.kind==='gold').y>from.y)
handoff.cores=from.cores
handoff.afterNeutral=neutral(leadScene)
const outcomes=choices.map(({label,runs})=>{
  const full=[...lead,...runs],endPoint=kit.seal(create,config,full,54)
  assert.ok(endPoint)
  const recipient=open().scene,out=follow(recipient,runs)
  const original=create(config)
  apply(original,full)
  assert.deepEqual(original.snapshot(),recipient.snapshot())
  assert.deepEqual(kit.open(create,config,endPoint).s,recipient.snapshot())
  return {label,...out,afterNeutral:neutral(recipient),endPoint}
})
const [up,down]=outcomes.map(x=>x.state)
const facts=s=>[s.hp,s.score,s.wind,s.gold,s.shield,s.hits,s.blocks]
assert.deepEqual(facts(up),[2,2,2,0,0,1,0])
assert.deepEqual(facts(down),[3,2,1,1,0,0,1])
assert.deepEqual(outcomes.map(o=>o.events.map(e=>e[1])),[['wind','hit'],['gold','block']])
assert.ok(up.speed>down.speed&&up.y+150<down.y&&down.radius>up.radius)
// Independent continuation only. Do not append this to the two published choices.
const next=outcomes.map(({endPoint})=>{
  const recipient=kit.open(create,config,endPoint).scene
  const {events,state:s}=follow(recipient,[[2,60]])
  assert.equal(s.score,3)
  return {events,hp:s.hp,shield:s.shield}
})
assert.deepEqual(next,[{events:[[48,'gold']],hp:2,shield:1},{events:[[56,'wind']],hp:3,shield:0}])
console.log('两路从终点各继续按右 60 步',JSON.stringify(next))
const extra=durations[1]
function test(m,n,delay=0){
  return follow(open().scene,[[0,delay],[m,n],[2,extra-n]]).state
}
function matches(n,delay){
  return [4,8].every((m,i)=>facts(test(m,n,delay)).every((v,j)=>v===facts(outcomes[i].state)[j]))
}
const ranges=(limit,ok)=>{
  const pairs=[]
  for(let n=0;n<=limit;n++)if(ok(n)){
    if(pairs.at(-1)?.[1]===n-1)pairs.at(-1)[1]=n
    else pairs.push([n,n])
  }
  return pairs
}
const timing={
  // The total is unchanged when moving the turn, but an initial pause extends the run.
  verticalTicks:ranges(extra,n=>matches(n,0)),
  extraNeutralBeforeChoice:ranges(54,n=>matches(a[0][1],n)),
  idle:follow(open().scene,[[0,extra]]),straight:test(4,0),
  laterTurn:[test(4,45),test(8,45)]
}
assert.equal(timing.idle.state.score,from.score)
assert.equal(timing.straight.score,from.score)
assert.equal(timing.laterTurn[0].hp,3)
assert.equal(timing.laterTurn[1].shield,1)
const proof={caseSha256:sha(bytes),config,durations,point,handoff,outcomes,timing}
const stored=record?null:JSON.parse(await read('evidence.json'))
if(stored)assert.deepEqual(proof,stored.proof,'案例或生产结算已变，请核对后再集成')
const frames=['lead','up','down']
if(record||process.argv.includes('--draw')){
  const refs=stored?await Promise.all(frames.map(async name=>(await read(name+'.png')).toString('base64'))):[]
  const {agent,outputs,differences}=await render(config,point,[a,b],refs)
  const hashes={}
  assert.equal(outputs.length,3)
  for(const [i,{state:observed,png}] of outputs.entries()){
    const expected=[handoff,...outcomes][i].state
    for(const [key,v] of Object.entries(expected)){
      if(typeof v==='number')assert.ok(Math.abs(observed[key]-v)<1e-6)
      else assert.equal(observed[key],v)
    }
    const buffer=Buffer.from(png,'base64'),name=frames[i]+'.png'
    assert.deepEqual([buffer.readUInt32BE(16),buffer.readUInt32BE(20)],[960,540])
    hashes[name]=sha(buffer)
    if(record)await write(name,buffer)
  }
  assert.equal(new Set(Object.values(hashes)).size,3)
  if(record)await write('evidence.json',JSON.stringify({agent,hashes,proof},null,2)+'\n')
  else {
    console.log('浏览器三帧状态核对通过，PNG 字节一致',Object.keys(hashes).every(k=>hashes[k]===stored.hashes[k]))
    console.table(differences.map((stats,i)=>({frame:frames[i],...stats})))
  }
}
if(stored)for(const name of frames)assert.equal(sha(await read(name+'.png')),stored.hashes[name+'.png'])
console.log(title,'通过，时长',durations,'接力点',point.end)
console.table(outcomes.map(({label,state:s})=>({label,hp:s.hp,score:s.score,speed:s.speed.toFixed(2),shield:s.shield,hits:s.hits,blocks:s.blocks,status:s.status})))
console.log('转向区间',timing.verticalTicks,'额外静置区间',timing.extraNeutralBeforeChoice)
