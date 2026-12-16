import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

export const dt=1/60
export const demo={engine:'workshop',world:'ink',pattern:'pulse',feel:'flow',difficulty:'normal',seed:73,target:7}
export const worlds=['ink','dusk','neon','alpine']
const hash=src=>createHash('sha256').update(src).digest('hex')
function account(f){
  assert.equal(f.coins,5+f.revenue-f.spent-f.upgrade.invested)
  assert.equal(f.goods,f.produced-f.shipped)
  assert.equal(f.raw,f.picked-f.recipe*f.produced-f.level*f.upgrade.wood)
  assert.ok(f.coins>=0&&f.goods>=0&&f.goods<=f.goodLimit&&f.raw>=0&&f.raw<=f.rawLimit)
  assert.equal(f.upgrade.balance,f.upgrade.bonus-f.upgrade.invested)
  assert.equal(f.upgrade.paidBack,f.upgrade.invested>0&&f.upgrade.balance>=0)
  assert.ok(f.score<=f.target)
}
function row(f,tick){
  return [tick,f.event,f.amount,f.raw,f.goods,f.score,f.coins,f.level,f.upgrade.balance]
}
export function replay(config,inputs=null){
  const game=createScene(config),driver=makeDriver(config),initial=game.snapshot()
  const trace=[],keys=inputs||[]
  let state=initial,tick=0
  while(state.status==='playing'&&tick<initial.seconds*60+2){
    const key=inputs?inputs[tick]:driver(state,tick)
    if(!inputs)keys.push(key)
    assert.ok(key)
    game.step(dt,key)
    tick++
    const next=game.snapshot()
    if(next.serial!==state.serial){
      trace.push(row(next,tick))
      account(next)
      assert.equal(next.score-state.score,Number(next.event==='sold'))
      assert.notEqual(next.event,'blocked',JSON.stringify([config,tick,next.error]))
    }
    state=next
  }
  assert.equal(state.status,'won',JSON.stringify([config,tick,state]))
  assert.equal(state.score,config.target)
  for(let i=0;i<45;i++)game.step(dt,{right:true,action:true})
  assert.deepEqual(game.snapshot(),state)
  game.reset()
  assert.deepEqual(game.snapshot(),initial)
  return {trace,keys,tick,state}
}
export function matrix(){
  const rows=[],examples=[]
  let wins=0,failures=0
  const scores={}
  for(const pattern of ['pulse','switch','sweep'])for(const target of [3,5,7])
    for(const difficulty of ['easy','normal','hard'])for(const feel of ['snap','flow','weight'])
      for(const seed of [1,73,9999]){
        const config={...demo,pattern,target,difficulty,feel,seed}
        const {trace,keys,tick,state}=replay(config)
        wins++
        rows.push([pattern,target,difficulty,feel,seed,tick,state.coins,state.level,state.upgrade.balance])
        if(seed===73&&difficulty==='normal'&&feel==='flow'&&target===7)examples.push({config,trace})
        for(const world of worlds.slice(1)){
          const result=replay({...config,world},keys)
          assert.deepEqual(result.trace,trace)
          assert.deepEqual(result.state,{...state,world})
          wins++
        }
        scores[pattern]??={fastestTick:Infinity,slowestTick:0}
        const stats=scores[pattern]
        stats.fastestTick=Math.min(stats.fastestTick,tick)
        stats.slowestTick=Math.max(stats.slowestTick,tick)
        const empty=createScene(config),first=empty.snapshot()
        for(let f=0;f<first.seconds*60;f++)empty.step(dt,{})
        const end=empty.snapshot()
        assert.equal(end.status,'lost')
        assert.equal(end.remaining,0)
        assert.equal(end.score,0)
        assert.equal(end.coins,5)
        empty.reset()
        assert.deepEqual(empty.snapshot(),first)
        failures++
      }
  return {synthetic:true,human:false,source:hash(readFileSync(new URL('../index.mjs',import.meta.url))),
    rules:rows.length,worlds,wins,idleFailures:failures,scores,
    traceFields:['tick','event','amount','raw','goods','score','coins','level','upgrade.balance'],examples,
    rowFields:['pattern','target','difficulty','feel','seed','tick','coins','level','upgrade.balance'],rows}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const result=matrix()
  if(process.argv.includes('--record'))writeFileSync(new URL('../evidence/matrix.json',import.meta.url),JSON.stringify(result)+'\n')
  console.log({rules:result.rules,wins:result.wins,idleFailures:result.idleFailures,scores:result.scores})
}
