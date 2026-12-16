import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export const dt=1/60
export const demo={engine:'deck',seed:73,pattern:'pulse',target:5,world:'ink',feel:'flow',difficulty:'normal'}
const worlds=['ink','neon','alpine','dusk']
export function account(f){
  const deck=[...f.hand,...f.discard,...f.drawPile]
  assert.equal(f.hand.length,3)
  assert.equal(f.deckSize,6+f.additions)
  assert.equal(deck.length,f.deckSize)
  assert.equal(new Set(deck.map(c=>c.id)).size,deck.length)
  assert.equal(f.initialEnergy+f.recovered-f.spent,f.energy)
  assert.ok(f.energy>=0&&f.energy<=f.cap)
  assert.ok(f.light>=0&&f.light<f.need)
  assert.equal(f.phase==='draft'?3:0,f.offers.length)
}
export function replay(config,inputs=null){
  const scene=createScene(config),drive=makeDriver(config)
  const initial=scene.snapshot(),trace=[],times=[],keys=inputs||[]
  let state=initial,used=0,tick=0
  while(state.status==='playing'&&tick<60*initial.seconds+3){
    const key=inputs?inputs[tick]:drive(state,tick)
    if(!inputs)keys.push(key)
    assert.ok(key)
    scene.step(dt,key)
    tick++
    const after=scene.snapshot()
    if(state.serial!==after.serial){
      const a=after.last
      account(after)
      assert.equal(after.score-state.score,Number(Boolean(a.lit)))
      if(a.lit){used+=a.goal;times.push(tick)}
      assert.equal(after.generated,used+after.light+after.overflow)
      trace.push([tick,after.event,a.name,after.energy,after.light,after.score,after.deckSize,after.chain,after.bonus])
    }
    state=after
  }
  assert.equal(state.status,'won',JSON.stringify({config,tick,tail:trace.slice(-6)}))
  assert.equal(state.score,config.target)
  for(let i=0;i<60;i++)scene.step(dt,{action:true,left:true})
  assert.deepEqual(scene.snapshot(),state)
  scene.reset()
  assert.deepEqual(scene.snapshot(),initial)
  return {trace,keys,tick,times,state}
}
export function matrix(){
  let wins=0,idleLosses=0
  const examples=[],rows=[],ranges={}
  for(const pattern of ['pulse','switch','sweep'])for(const feel of ['flow','snap','weight'])
    for(const target of [3,5,7])for(const difficulty of ['easy','normal','hard'])
      for(const seed of [1,73,9999]){
        const cfg={...demo,pattern,feel,target,difficulty,seed}
        const run=replay(cfg),{state}=run
        wins++
        for(const world of worlds.slice(1)){
          const other=replay({...cfg,world},run.keys)
          assert.deepEqual(other.trace,run.trace)
          assert.deepEqual(other.state,{...state,world})
          wins++
        }
        const idle=createScene(cfg),first=idle.snapshot()
        for(let i=0;i<first.seconds*60;i++)idle.step(dt,{})
        const end=idle.snapshot()
        assert.equal(end.status,'lost')
        assert.equal(end.score,0)
        assert.equal(end.plays,0)
        assert.deepEqual(end.hand,first.hand)
        idle.reset()
        assert.deepEqual(idle.snapshot(),first)
        idleLosses++
        rows.push([pattern,feel,target,difficulty,seed,run.tick,state.plays,state.swaps,state.additions,
          state.chains,state.refunds,state.bursts,end.status,end.score])
        if(target===5&&difficulty==='normal'){
          ranges[pattern]??={min:Infinity,max:0}
          ranges[pattern].max=Math.max(ranges[pattern].max,run.tick)
          ranges[pattern].min=Math.min(ranges[pattern].min,run.tick)
          if(feel==='flow'&&seed===73)examples.push({cfg,status:state.status,trace:run.trace,times:run.times,
            idle:{status:end.status,seconds:end.seconds,score:end.score}})
        }
      }
  return {synthetic:true,human:false,source:createHash('sha256').update(readFileSync(new URL('../index.mjs',import.meta.url))).digest('hex'),
    worlds,wins,idleLosses,ranges,examples,traceFields:['tick','event','name','energy','light','score','deckSize','chain','bonus'],
    fields:['pattern','feel','target','difficulty','seed','tick','plays','swaps','additions','chains','refunds','bursts','idleStatus','idleScore'],rows}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const r=matrix()
  if(process.argv.includes('--record'))writeFileSync(new URL('../evidence/matrix.json',import.meta.url),JSON.stringify(r)+'\n')
  console.log({wins:r.wins,idleLosses:r.idleLosses,ranges:r.ranges})
}
