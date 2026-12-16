import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

export const dt=1/60
export const demo={engine:'idle',world:'ink',pattern:'sweep',feel:'flow',difficulty:'normal',seed:73,target:5}
const worlds=['ink','dusk','alpine','neon']
const sha=src=>createHash('sha256').update(src).digest('hex')
export function account(s){
  const freight=type=>s.cargo.reduce((n,x)=>n+(x.type===type?x.units:0),0)
  assert.equal(s.mined,s.oreArrived+freight('ore'))
  assert.equal(s.oreArrived,s.ore+2*s.refined)
  assert.equal(s.produced,s.crystalArrived+freight('crystal'))
  assert.equal(s.crystalArrived,s.crystals+s.consumed+s.sold)
  assert.equal(s.coins,5+s.passive+s.income-s.invested-s.builtCost)
  assert.equal(s.consumed,s.score*(s.score+3)/2)
  assert.equal(s.heat,s.bursts-s.warehouse)
  assert.ok(s.ore>=0&&s.ore+freight('ore')<=s.rawLimit)
  assert.ok(s.crystals>=0&&s.crystals+freight('crystal')<=s.capacity)
  assert.ok(s.coins>=0&&s.heat>=0)
}
export function replay(config,keys=null){
  const scene=createScene(config),drive=makeDriver(config)
  const initial=scene.snapshot(),events=[],input=keys||[]
  let f=initial,tick=0
  while(f.status==='playing'&&tick<initial.seconds*60+1){
    const k=keys?input[tick]:drive(f,tick)
    if(!keys)input.push(k)
    assert.ok(k)
    scene.step(dt,k);tick++
    if(keys&&!k.action&&!k.up&&!k.down&&tick<keys.length&&!f.pending&&tick%60)continue
    const next=scene.snapshot()
    if(f.serial!==next.serial){
      assert.equal(next.score-f.score,Number(next.event==='build'))
      events.push([tick,next.event,next.amount,next.coins,next.ore,next.crystals,next.score,next.capacity,next.passive])
    }
    if(f.serial!==next.serial||tick%60===0)account(next)
    f=next
  }
  assert.equal(f.status,'won',JSON.stringify([config,tick,events.slice(-6),f.hint]))
  assert.equal(f.score,config.target)
  for(let n=0;n<42;n++)scene.step(dt,{right:true,action:true})
  assert.deepEqual(scene.snapshot(),f)
  scene.reset()
  assert.deepEqual(scene.snapshot(),initial)
  return {input,events,tick,state:f}
}
export function control(config,kind,keys=[]){
  const scene=createScene(config)
  const initial=scene.snapshot()
  let sample
  for(let i=0;i<initial.seconds*60;i++){
    const key=kind==='idle'?{}:kind==='tap'?{action:i%20===0}:
      kind==='build'?{left:i===0,action:i%20===19}:
      kind==='noDir'?{action:keys[i]?.action}:kind==='noAction'?{...keys[i],action:false}:{action:true}
    scene.step(dt,key)
    if(i===719)sample=scene.snapshot()
  }
  const f=scene.snapshot()
  account(f)
  assert.equal(f.status,'lost',JSON.stringify([config,kind,f.score]))
  assert.ok(f.passive>0&&f.produced>0)
  assert.equal(f.score,kind==='build'?1:0)
  scene.reset()
  assert.deepEqual(scene.snapshot(),initial)
  return {status:f.status,score:f.score,passive:f.passive,mined:f.mined,produced:f.produced,
    at12s:{coins:sample.coins,ore:sample.ore,crystals:sample.crystals,score:sample.score}}
}
export function matrix(){
  const rows=[],examples=[],stats={},controls=['idle','tap','build','noDir','noAction','hold']
  let wins=0,losses=0
  for(const pattern of ['sweep','switch','pulse'])for(const difficulty of ['easy','normal','hard'])
    for(const target of [3,5,7])for(const feel of ['weight','flow','snap'])for(const seed of [1,73,9999]){
      const config={...demo,pattern,feel,target,difficulty,seed}
      const {input,events,tick,state}=replay(config)
      wins++
      for(const world of worlds.slice(1)){
        const other=replay({...config,world},input)
        assert.deepEqual(other.events,events)
        assert.deepEqual(other.state,{...state,world})
        wins++
      }
      const checks={}
      for(const c of controls){checks[c]=control(config,c,input);losses++}
      rows.push([pattern,difficulty,target,feel,seed,tick,state.passive,state.sold,state.bursts,state.double,state.coins,events.filter(e=>e[1]==='blocked').length])
      if(difficulty==='normal'&&target===5){
        stats[pattern]??={fastest:Infinity,slowest:0}
        stats[pattern].fastest=Math.min(tick,stats[pattern].fastest)
        stats[pattern].slowest=Math.max(tick,stats[pattern].slowest)
        if(feel==='flow'&&seed===73)examples.push({config,tick,events,checks})
      }
    }
  return {synthetic:true,human:false,source:sha(readFileSync(new URL('../index.mjs',import.meta.url))),
    worlds,controls,wins,losses,stats,examples,
    eventFields:['tick','event','amount','coins','ore','crystals','score','capacity','passive'],
    fields:['pattern','difficulty','target','feel','seed','tick','passive','sold','bursts','double','coins','blocked'],rows}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const r=matrix()
  if(process.argv.includes('--record'))writeFileSync(new URL('../evidence/matrix.json',import.meta.url),JSON.stringify(r)+'\n')
  console.log({wins:r.wins,losses:r.losses,stats:r.stats,maxBlocked:Math.max(...r.rows.map(x=>x.at(-1)))})
}
