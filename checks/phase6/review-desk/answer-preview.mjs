// Explicit, unscored reviewer experiments. Never imported by production matching.
import assert from 'node:assert/strict'
import {compact,plan} from '../../../studio/forge/all.mjs'
export function draftFor(plan){
  const a=plan.selections[0],tags=plan.rows[0].tags||[]
  if(a?.rule==='zh.focus.position')return {
    q:['想把选择放在哪一步？','每回合选站位或等待','出发前安排队伍分工'],
    a:['本题可直接试走格。比较走一格和等一回合后，能否拦住来路。','需要队员分工影响后续选择。当前只展示走格，没有模拟完整小队。']}
  if(a?.rule==='zh.focus.screen')return {
    q:['审核到一份不合要求的材料，你希望能怎么做？','按固定条件排除','可以破例通过并承担后果'],
    a:['本题能试核对和排除。先换一条线索，再看能划掉哪些站。','当前规则不支持破例。需补充代价和后续人物反应。']}
  if(tags.includes('切换队员'))return {
    q:['切换队员时，你想保留哪种配合？',tags.includes('双方视角')?'从另一方看同一个任务':'上一位按原路线继续走','上一位原地留守，另一位过桥'],
    a:[tags.includes('双方视角')?'需要另一视角能揭示新信息。单人轮流控制没有覆盖这一点。':'需要两位队员同时行动。原地守住踏板不能替代自动行进。',
      '可另试一人轮流控制两名伙伴。留一人踩住踏板，切换后让另一人走过桥。未包含原作角色技能、队友自动行动或联网。']}
  return null
}
export function switchTrial(p){
  if(p.status!=='ready'||!p.rows[0].tags?.includes('切换队员')||
     p.options.challenge||p.options.composition||p.options.picks?.[0]?.startsWith('~')||
     p.selections.slice(1).some(x=>x?.proof?.decision!=='pass'))return null
  const picks=p.selections.map(x=>x.key)
  picks[0]='~relay.sweep'
  const trial=plan(p.ids,{...p.options,picks})
  assert.equal(trial.status,'ready')
  assert.equal(trial.coverage,'custom')
  assert.equal(trial.selections[0].mode,'custom')
  assert.equal(trial.selections[0].proof,undefined)
  assert.deepEqual(trial.ids,p.ids)
  assert.deepEqual(trial.selections.slice(1),p.selections.slice(1))
  const {engine,pattern,...rest}=p.config,{engine:e,pattern:v,...next}=trial.config
  assert.deepEqual([e,v],['relay','sweep'])
  assert.deepEqual(next,rest)
  return compact(trial)
}
