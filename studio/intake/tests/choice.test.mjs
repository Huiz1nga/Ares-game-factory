import test from 'node:test'
import assert from 'node:assert/strict'
import {chooseGame} from '../../../production/choice.mjs'
import {empty,payload,preview,prompts,handoff,setPick,KEY,DESTINATION} from '../guide.mjs'
import {deck,short,two,mail,either,blocked,online} from './choice-cases.mjs'

function verify(state,kind){
  const before=structuredClone(state)
  const p=preview(state)
  const packet={text:[state.idea,state.notes].filter(Boolean).join('\n'),picks:state.picks}
  const decision=chooseGame(packet)
  assert.equal(decision.kind,kind)
  assert.equal(p.kind,kind)
  assert.equal(decision.choice,null)
  assert.deepEqual(prompts(state),[])
  assert.deepEqual(payload(state),packet)
  const calls=[]
  handoff(state,(k,v)=>calls.push([k,JSON.parse(v)]),url=>calls.push(url))
  assert.deepEqual(calls,[[KEY,packet],DESTINATION])
  assert.deepEqual(state,before)
  return p
}
test('明确组牌只显示共享编译器的投递规则，短句不能降为采收配货',()=>{
  for(const idea of [deck,short,mail]){
    const p=verify({...empty(),idea},'deck')
    assert.equal(p.engine,'deck')
    assert.equal(p.playable,true)
    assert.equal(p.summary,chooseGame({text:idea,picks:[]}).plan.summary)
    assert.equal(p.params.target,idea===mail?5:3)
    assert.match(p.summary,idea===mail?/5 单.*20 金币/:/3 单.*12 金币/)
    assert.doesNotMatch(p.summary,/配货|航线|光环/)
    if(idea===mail)assert.deepEqual(p.params,{palette:'ink',target:5,pace:'brisk',forgiving:false})
  }
})
test('双候选不选择、不生成，交接完整原话与主动参考',()=>{
  for(const idea of [either,two]){
    const p=verify({...empty(),idea},'choice')
    assert.equal(p.playable,false)
    assert.equal(p.engine,null)
    assert.match(p.summary,/组牌投递.*控速穿环/)
    assert.match(p.title,/创作室.*二选一/)
    assert.deepEqual(p.applied,[])
  }
  const s=setPick({...empty(),idea:two,notes:'薄荷绿。'},'E2','E2-mint','must')
  verify(s,'choice')
})
test('多人组牌保留完整缺口，配色冲突不伪装成可试方案',()=>{
  for(const idea of [blocked,online,'组牌，必须暮色，必须薄荷绿。']){
    const p=verify({...empty(),idea},'deck')
    const source=chooseGame({text:idea,picks:[]}).plan
    assert.equal(p.playable,false)
    for(const key of ['gaps','conflicts','questions'])assert.deepEqual(p[key],source[key])
    if(idea.includes('联机'))assert.match(p.gaps.join(''),/联机/)
    else assert.ok(p.conflicts.length)
  }
})
test('组牌参考的优先级不变，追加补充可变成双候选，撤销后恢复原分类',()=>{
  const s=setPick({...empty(),idea:short},'E2','E2-mint','must')
  assert.equal(verify(s,'deck').params.palette,'mint')
  verify({...s,notes:'我想选航道，控制速度。'},'choice')
  assert.equal(verify(s,'deck').params.palette,'mint')
  const refOnly=setPick(empty(),'D5','D5-unsupported','prefer')
  assert.equal(verify(refOnly,'deck').playable,true)
  assert.equal(preview(setPick(refOnly,'D5','D5-unsupported',null)).kind,'standard')
})
