// 离线合成演练，不保存用户数据。--json 输出完整配置、逐动作状态与来源。
import assert from 'node:assert/strict'
import {compile,editions} from '../compiler.mjs'
import {prove} from '../replay.mjs'
import {samples,brief} from '../samples.mjs'
const ready=samples.map(sample=>{
  const input=brief(sample)
  const plan=compile(input)
  assert.equal(plan.status,'ready')
  const proof=prove(plan.params)
  const dropDeck=compile({...input,picks:input.picks.slice(1)})
  assert.equal(dropDeck.status,'needs_input')
  return {name:sample.name,input,plan,proof,dropDeck}
})
const versions=editions(ready[0].plan)
const changed=versions.edit({palette:'dusk',target:5,pace:'brisk',forgiving:false})
const trial={plan:changed,proof:prove(changed.params)}
const reverted=versions.restore()
const restored={plan:reverted,proof:prove(reverted.params)}
assert.deepEqual(restored.plan,ready[0].plan)
assert.deepEqual(restored.proof,ready[0].proof)
const rejects=[
  {text:'组牌，必须多人联机。'},
  {text:'组牌，必须送九单。'},
  {text:'组牌',picks:[{gameId:'D5',momentId:'D5-play-av4vbb',priority:'must'}]},
  {text:'组牌',picks:[{gameId:'BAL',momentId:'BAL-play-1kdvbi1',priority:'must'}]},
  {text:'组牌',picks:[{gameId:'east-dota-2',momentId:'east-dota-2-idea-brisk',priority:'must'}]},
  {text:'组牌，必须霓虹，不要霓虹。'},
  {text:'选航线，薄荷。'}
].map(input=>({input,plan:compile(input)}))
assert.deepEqual(rejects.map(x=>x.plan.status),[...Array(5).fill('unsupported'),'needs_input','needs_input'])
const result={synthetic:true,ready,trial,restored,rejects}
if(process.argv.includes('--json')) console.log(JSON.stringify(result,null,2))
else {
  console.log('离线合成演练')
  for(const {name,plan,proof,dropDeck} of [...ready,{name:'试改',...trial},{name:'恢复',...restored}]) {
    const {score,coins,fuel,added}=proof.win.state
    console.log(name,plan.status,score+'单',coins+'金币',fuel+'燃料','入组'+added.length+'张',proof.losses.map(l=>l.state.reason).join(' / '),dropDeck?'移除组牌参考后 '+dropDeck.status:'')
    console.log('  '+proof.win.actions.join(' '))
  }
  for(const {plan} of rejects)console.log(plan.status,plan.gaps[0]??plan.conflicts[0]??plan.questions[0])
}
