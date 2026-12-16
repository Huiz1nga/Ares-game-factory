import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createScene} from '../../production/forge/jump/index.mjs'
import {landingChoice} from './author.mjs'
import {records} from '../live-catalog.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'

test('只能自定，三种按法在三分支和三难度下均有实测，故障时不给问题',()=>{
  const patterns=['sweep','switch','pulse']
  const cfg={engine:'jump',pattern:'pulse',world:'ink',difficulty:'normal',seed:29,target:5}
  const empty=()=>({step(){},snapshot:()=>({status:'playing'})})
  assert.equal(landingChoice(empty,cfg),null)
  for(const fault of [{engine:'drive'},{pattern:'custom'},{seed:0},{target:4},{challenge:'guest'},{composition:true},{tempo:'think'}]){
    assert.equal(landingChoice(()=>assert.fail(),{...cfg,...fault}),null)
  }
  let pairs=0
  for(const [i,seed] of [1,13,29,47,312,944,5317,9999].entries())for(const difficulty of ['easy','normal','hard'])for(const pattern of patterns){
    const local=Object.freeze({engine:'jump',pattern,seed,difficulty,target:[3,5,7][i%3],world:['ink','alpine','dusk','neon'][i%4]})
    const choice=landingChoice(createScene,local)
    assert.ok(choice.needsConfirmation&&choice.kind==='author')
    for(const k of ['proof','grade','rule','source','witness','confidence'])assert.ok(!(k in choice))
    assert.deepEqual(choice.trials.map(t=>t.tap),[36,39,45])
    assert.deepEqual(choice.trials.map(t=>t.outcomes.map(x=>x.jumps)),[[1,1],[2,1],[2,2]])
    for(const {tap,outcomes} of choice.trials){
      pairs++
      for(const result of outcomes){
        const s=createScene({...local,feel:result.feel,tempo:'steady'})
        // 独立重跑一次松按序列。帧序从 1 起。
        for(const [n,action] of [[17,true],[tap-18,false],[1,true],[49-tap,false]]){
          for(let k=0;k<n;k++)s.step(1/60,{action})
        }
        assert.equal(s.snapshot().jumps,result.jumps)
        assert.equal(s.snapshot().jumpKind==='buffer',result.buffered)
      }
    }
  }
  assert.equal(pairs,216)
  const pool={sweep:0,switch:0,pulse:0},prior=v=>v?.proof?.decision==='pass'
  for(const r of records){
    const [a,b,c]=byId.get(r.id).available
    if(prior(a[0])&&a[0].engine==='jump'&&patterns.includes(a[0].pattern)&&b.some(prior)&&!c.some(prior))pool[a[0].pattern]++
  }
  console.log('作者自定的可询问范围，正式覆盖增量为零',pool,'对照次数',pairs)
})
