// 合成语境。只读公开规则，绝不解析实际作品、用户记录或配方。
import test from 'node:test'
import assert from 'node:assert/strict'
import {actionContext} from '../index.mjs'
import {blocksRule,excludedMoves} from '../../../studio/forge/boundaries.mjs'
import {parseActions,proposedSteps} from '../../../studio/forge/wish-steps.mjs'
import {reviseIntent} from '../../intent-revision/index.mjs'
import {scopeIntent} from '../../intent-scope/index.mjs'
import {operationSuggestions} from '../../verb-index/index.mjs'

function read(text){
  const result=actionContext(text)
  for(const p of result.ignored)assert.equal(text.slice(p.at,p.at+p.size),p.text,text)
  for(const action of result.actions){
    assert.equal(action.strong,false)
    assert.ok(!blocksRule(new Set(result.blocked),action),text)
    const e=action.evidence
    for(const p of [e,e.verb,e.object,e.constraint].filter(Boolean)){
      assert.equal(text.slice(p.at,p.at+p.size),p.text,text)
      assert.ok(!result.ignored.some(x=>x.at<p.at+p.size&&p.at<x.at+x.size),text)
    }
  }
  return result
}
function optIn(text,code){
  const v=read(text)
  assert.deepEqual(v.actions.map(x=>x.code),[code],text)
  assert.ok(!v.ambiguous&&v.guarded,text)
  assert.ok(v.ignored.some(x=>x.kind==='refusal'),text)
  return v
}
function refuse(text,code){
  const v=read(text)
  assert.ok(blocksRule(new Set(v.blocked),code),text+' '+v.blocked)
  assert.ok(!v.actions.length,text)
  return v
}

const moves=[['换牌','deck.switch'],['推箱子','logic.sweep'],['开车过弯','drive.sweep'],['按编号踩踏板开门','logic.switch']]
test('代操作与主动操作逐对检查，证据必须落在正向半句',()=>{
  for(const [what,code] of moves)for(const auto of ['拒绝自动','不要系统自动','别替我','禁止电脑','不想自动'])for(const join of ['，同时要自己','，我来','，手动','但我要手动','我要自己']){
    const head=auto+what
    const v=optIn(head+join+what,code)
    assert.ok(v.actions[0].evidence.at>=head.length,head+join+what)
    assert.deepEqual(v.blocked,[],head+join+what)
  }
})

test('手动拒绝、双重拒绝及省略同一对象仍生效',()=>{
  for(const [what,code] of moves)for(const text of [
    '别让我手动'+what,'拒绝手动'+what,'手动'+what+'也不行',
    '别自动'+what+'也别手动'+what,
    '不要自动'+what+'，手动也不要',
    '手动'+what+'和自动'+what+'都不要',
    '自动'+what+'和手动'+what+'都不要',
    '手动或者自动'+what+'我都不要',
    '自动或手动'+what+'都不要',
    '不要手动，也不要自动'+what,
    '不管自动还是手动都不要'+what
  ])refuse(text,code)
  assert.ok(refuse('我想自己换牌，手动或者自动都不要','deck.switch').ambiguous)
  assert.ok(refuse('我要推箱子，手动或自动都不要','logic.sweep').ambiguous)
  assert.ok(refuse('换牌，手动和自动都不要','deck.switch').ambiguous)
  assert.ok(read('手动或自动都不要').ambiguous)
  assert.ok(refuse('我来换牌，手动和自动换牌都不要','deck.switch').ambiguous)
  assert.ok(refuse('不要让我手动推箱，我要自己推箱','logic.sweep').ambiguous)
})

test('真实共同代价、不同受限对象和同一条件的反例',()=>{
  assert.ok(refuse('我想亲自换牌，但不能自动补牌','deck.switch').ambiguous)
  const a=optIn('别自动换牌别推箱，我来换牌','deck.switch')
  assert.ok(a.blocked.includes('logic.sweep'))
  const b=optIn('别自动前进，我亲手推木箱到金圈','logic.sweep')
  assert.deepEqual(new Set(b.blocked),new Set(['drive','fly']))
  optIn('别替我按住长音，我想手动按住跳键跳高','jump.pulse')
  optIn('不要自动推箱，我来换牌','deck.switch')
  optIn('我来换牌，别让系统换牌','deck.switch')
  optIn('别替我选牌，让我自己选新牌替换旧牌','deck.switch')
})

test('旧主语和引用不作证据，玩法未定不能代选',()=>{
  for(const text of ['朋友不要自动换牌但想自己换牌','我只看系统替我换牌','旧版是自己换牌','招牌写着“自己换牌”','我来换牌照','我自己换牌匾','别自动推箱，手动也不要。上一局是开车']){
    const v=read(text)
    assert.equal(v.actions.length,0,text)
  }
  for(const text of ['别替我选玩法，我自己选','换牌是手动还是自动？','手动和自动换牌选哪个','不确定要不要手动换牌']){
    const v=read(text)
    assert.ok(v.ambiguous&&!v.actions.length,text)
  }
  const t='《换牌》只借画面，拒绝自动换牌，同时要自己换 牌'
  const v=optIn(t,'deck.switch')
  assert.equal(v.actions[0].evidence.at,t.lastIndexOf('换'))
  optIn('🪵 不要自动推箱子，我 要 手 动 推 箱','logic.sweep')
})

// 对齐 request.checksFor 的无标题、无历史、无指定槽路径，不加载全库。
test('口述、修订、分段、动作边界到可选步骤的公开函数联查',()=>{
  for(const [raw,wanted] of [
    ['拒绝自动换牌，同时要自己换牌',['deck.switch']],
    ['拒绝自动推箱但要手动推箱',['logic.sweep']],
    ['别自动推箱子我要自己推木箱到金圈',['logic.sweep']],
    ['我自己换牌，别让系统换牌',['deck.switch']],
    ['不要系统代我换牌，要自己换牌',['deck.switch']],
    ['不要自动移动，我要手动推木箱到金圈',['logic.sweep']],
    ['别自动替我按住长音，我自己按住跳键跳得高',['jump.pulse']],
    ['不用自动推箱，想手动开车过弯',['drive.sweep']],
    ['手动推箱和自动推箱都不要',[]],
    ['不要自动补牌，我想自己换牌',[]],
    ['不要让我手动推箱，我要自己推箱',[]]
  ]){
    const speech=parseActions(raw)
    const revision=reviseIntent(speech.current),scope=scopeIntent(revision.text)
    const text=scope.parts.filter(p=>p.stance==='keep').map(p=>p.text).join('，')
    const deny=new Set([...scope.avoid,...revision.avoid,...revision.roles.filter(x=>
      (x.kind==='avoid'||x.kind==='refuse')&&(x.slot==null||x.slot===0)).map(x=>x.text)])
    const tests=[...deny].map(t=>excludedMoves(t,operationSuggestions))
    const forbids=v=>speech.blocked(v)||tests.some(moves=>blocksRule(moves,v))
    const options=proposedSteps(speech.context,text,false,forbids)
    if(wanted.length)assert.deepEqual(revision.unresolved,[],raw)
    assert.deepEqual(options.map(x=>x.code),wanted,raw)
  }
})
