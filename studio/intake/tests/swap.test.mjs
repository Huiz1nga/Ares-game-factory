import test from 'node:test'
import assert from 'node:assert/strict'
import {getPick,preview} from '../guide.mjs'
import {alternativeFor,replaceReference} from '../references.mjs'

const raw=[
  ['steam-3219180','play-1u33fut','grid','must'],
  ['steam-1622130','art-z89hcn','mint','prefer'],
  ['steam-3257490','play-zd1ucg','calm','must']
]
const picks=raw.map(([gameId,id,,priority])=>({gameId,momentId:gameId+'-'+id,priority}))
const state={idea:'林中的冒险',notes:'目标 3 个。',picks}
const changes=picks.map((p,i)=>({...p,target:p.gameId+'-option-'+raw[i][2]}))
test('原标签只记需求，作者逐项确认后方格、薄荷、舒缓同时生效',()=>{
  const original=structuredClone(state)
  assert.equal(preview(state).playable,false)
  let current=state
  for(const [i,change] of changes.entries()){
    const {game,moment}=getPick(change)
    assert.equal(alternativeFor(game,moment).id,change.target)
    const next=replaceReference(current,change)
    assert.deepEqual(next,{...current,picks:current.picks.map((p,j)=>i===j?{...p,momentId:change.target}:p)})
    current=next
  }
  const plan=preview(current)
  assert.equal(plan.engine,'grid')
  assert.deepEqual(plan.params,{target:3,forgiving:true,palette:'mint',pace:'calm'})
  assert.match(plan.gaps.join(''),/林中的冒险/)
  const onlyRefs=preview({...current,idea:'',notes:''})
  assert.equal(onlyRefs.playable,true)
  assert.deepEqual(onlyRefs.gaps,[])
  assert.deepEqual(state,original)
})
test('已有必须、偏好、排除项均不合并，排除原项、失效确认和错误目标不替换',()=>{
  const change=changes[0]
  for(const priority of ['must','prefer','exclude']){
    const duplicate={...state,picks:[...picks,{...picks[0],momentId:change.target,priority}]}
    assert.throws(()=>replaceReference(duplicate,change),/已单独设置/)
  }
  const excluded={...state,picks:[{...picks[0],priority:'exclude'}]}
  assert.throws(()=>replaceReference(excluded,{...change,priority:'exclude'}),/已排除/)
  assert.throws(()=>replaceReference(state,{...change,priority:'prefer'}),/变更/)
  assert.throws(()=>replaceReference(state,{...change,target:changes[1].target}),/没有对应/)
})
