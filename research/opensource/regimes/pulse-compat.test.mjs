// 只读同工程的自制节奏组件，以公开接口记录本地合成对照，不修改预设或得分。
import test from 'node:test'
import assert from 'node:assert/strict'
import {createScene} from '../../../production/forge/pulse/index.mjs'
import {makeDriver} from '../../../production/forge/pulse/tests/replay.mjs'
import {coachNext,judgePhrase} from './algorithms.mjs'

function play(config, recorded=null) {
  const scene=createScene(config), driver=makeDriver(config), events=[], snapshots=[]
  let before=false
  for(let i=0;i<3600;i++) {
    const now=scene.snapshot()
    if(now.status!=='playing'){
      scene.dispose()
      return {end:now,events,snapshots}
    }
    const input=recorded ? (recorded[i]??{}) : driver(now,i)
    const after=!!input.action
    if(!before&&after)events.push([i+1,null])
    if(before&&!after)events.at(-1)[1]=i+1
    before=after
    snapshots.push({...input})
    scene.step(1/60,input)
  }
  assert.fail('规定时长内无终局')
}
const base={engine:'pulse',world:'ink',feel:'snap',pattern:'sweep',difficulty:'normal',target:3,seed:480}
const ms=pairs=>pairs.map(pair=>pair.map(t=>t==null?null:t*1000/60))
test('实景公开输入的长按复述通过，但整体延后不能替代原有拍点',()=>{
  for(const difficulty of ['easy','normal','hard']){
    for(const feel of ['flow','snap','weight']){
      const config={...base,difficulty,feel}
      const perfect=play(config)
      assert.equal(perfect.end.status,'won')
      assert.equal(perfect.events.length,config.target*2)
      const reference=ms(perfect.events)
      const offset=perfect.end.lateTicks+2
      const shifted=ms(perfect.events.map(pair=>pair.map(t=>t+offset)))
      assert.equal(judgePhrase(reference,shifted).passed,true)
      const late=play(config,[...Array(offset),...perfect.snapshots])
      assert.equal(late.end.status,'lost')
      assert.equal(late.end.hits,0)
      assert.equal(config.difficulty,difficulty)
    }
  }
})
test('按同一配置分桶，公开终局只能给建议，不能覆写原设置',()=>{
  const config=Object.freeze({...base,pattern:'pulse'})
  function summary(end){
    return {finished:end.status!=='playing',won:end.status==='won',accuracy:end.accuracy,
      reason:['early','miss','short','over'].includes(end.last)?'timing':'other'}
  }
  const fail=Array.from({length:2},()=>summary(play(config,[]).end))
  const wins=Array.from({length:4},()=>summary(play(config).end))
  assert.deepEqual(coachNext(fail),{next:0,assist:'示范提前量',requiresConsent:true,observations:2})
  assert.equal(coachNext(wins).next,2)
  assert.equal(coachNext([...fail,...wins],1,true).next,1)
  assert.equal(config.difficulty,'normal')
})
