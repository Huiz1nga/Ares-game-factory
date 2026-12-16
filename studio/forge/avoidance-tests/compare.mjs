// 只比较公开断句、候选兜底、负向动作和本地目录。没有作品标题，不读草稿。
// legacy 是本次接入前的兜底顺序，供复查为何手动动作会被重新封掉。
import {reviseIntent} from '../../../library/intent-revision/index.mjs'
import {scopeIntent} from '../../../library/intent-scope/index.mjs'
import {operationSuggestions} from '../../../library/verb-index/index.mjs'
import {parseActions} from '../wish-steps.mjs'
import {excludedMoves,blocksRule} from '../boundaries.mjs'
import {moveDirectory} from '../move-shelf.mjs'
import {relayActions} from '../../../production/forge/relay/bridge/index.mjs'
import assert from 'node:assert/strict'

const rows=new Map([...moveDirectory(),...relayActions].map(r=>[r.code,r]))
const examples=[
  ['我想在雪地布灯，别踢球别让我抽牌别开车',['sport.sweep','deck.pulse','drive.switch'],['tactics.pulse','sport.pulse']],
  ['拒绝抽卡，保留手动推箱子',['deck.switch'],['logic.sweep']],
  ['不用同屏接力，我想给工序派人',['relay.pulse'],['dispatch.switch']],
  ['别让角色自动向前跑，我想自己手动跑跳',['drive.sweep','fly.pulse'],['jump.switch']],
  ['不要自动交货，保留手动交货',[],['workshop.sweep']],
  ['不要自动推箱子，我来手动推箱子',[],['logic.sweep']],
  ['不要自动开车，我想自己开车',[],['drive.sweep']],
  ['拒绝自动换牌，但我要自己换牌',[],['deck.switch']]
]
for(const [text,reject,keep] of examples){
  const revision=reviseIntent(text),scope=scopeIntent(revision.text),speech=parseActions(text)
  const fragments=new Set([...scope.avoid,...revision.avoid,...revision.roles
    .filter(x=>(x.kind==='avoid'||x.kind==='refuse')&&(x.slot===0||x.slot==null)).map(x=>x.text)])
  const legacy=new Set(),local=new Set()
  for(const part of fragments){
    const direct=excludedMoves(part)
    for(const code of direct.size?direct:operationSuggestions(part).map(x=>x.code))legacy.add(code)
    for(const code of excludedMoves(part,operationSuggestions))local.add(code)
  }
  const removed=(codes,predicate)=>codes.filter(k=>predicate(rows.get(k)))
  for(const k of [...reject,...keep])assert.ok(rows.has(k))
  assert.deepEqual(removed(reject,v=>blocksRule(local,v)),reject,text)
  assert.deepEqual(removed(keep,v=>blocksRule(local,v)),[],text)
  console.log(JSON.stringify({text,fragments:[...fragments],local:[...local],
    blockedByOuterFallback:removed(keep,v=>blocksRule(legacy,v)),
    blockedBySpeech:removed(keep,speech.blocked),unresolved:revision.unresolved}))
}
