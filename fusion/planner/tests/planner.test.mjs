import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games,compile} from '../../../library/explore.mjs'
import {makePlan} from '../../../studio/model.mjs'
import {
  SOURCE,INTAKE,blank,sample,validate,adjust,evaluate,inspect,settings,
  readiness,without,pull,transfer,alternatives,firstActions,needsReview
} from '../planner.mjs'

const fixture = () => {
  const records=new Map()
  return {getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v),records}
}
const pick = (gameId,tag,priority='prefer')=>({gameId,momentId:gameId+'-'+tag,priority})
const idea = (text,...picks)=>({text,picks})
const entries = input=>inspect(input).flatMap(g=>g.entries)

test('空白输入不自动选例子，也没有默认玩法',()=>{
  assert.deepEqual(pull(fixture()),blank())
  assert.equal(evaluate(blank()).playable,false)
  assert.equal(evaluate(idea('选航线')).playable,true)
  assert.deepEqual(settings(evaluate(blank())),{})
})
test('仅接受工作台支持的设计单，来源中的其他字段不参与传递',()=>{
  const storage=fixture()
  storage.setItem(SOURCE,JSON.stringify({...sample(),editions:[{}],cover:'route',privateNote:'ignored'}))
  const input=pull(storage)
  assert.deepEqual(input,sample())
  assert.equal(input.picks.length,3)
  const data={...input,picks:input.picks.map(p=>({...p,extra:42}))}
  assert.deepEqual(validate(data),sample())
  assert.deepEqual(evaluate(data),makePlan(data,games,compile))
})
test('坏输入整体拒绝，不截断或删掉锁定',()=>{
  const source=sample()
  for(const malformed of [
    null,{},idea('字'.repeat(501)),idea('',null),idea('',{}),idea('',pick('SKY','unknown')),
    idea('',pick('F1','route','fake')),idea('',pick('F1','route',['must'])),
    idea('',...source.picks,source.picks[0]),idea('',...source.picks,pick('E2','garden'))
  ]) assert.equal(validate(malformed),null)
  const storage=fixture()
  storage.setItem(SOURCE,'{')
  assert.throws(()=>pull(storage))
  assert.equal(storage.getItem(SOURCE),'{')
  assert.throws(()=>adjust(source,'E2','E2-garden','prefer'),/最多/)
})
test('移除整款后依照所有剩余来源重算，区分失去玩法、配色变化和同默认值',()=>{
  const input=sample()
  const lost=without(input,'F2'), changed=without(input,'F1'), same=without(input,'SKY')
  assert.equal(lost.after.playable,false)
  assert.equal(changed.after.params.palette,'dusk')
  assert.match(changed.changes.join(),/霓虹.*暮色/)
  assert.deepEqual(same.changes,['玩法和参数不变'])
  for (const diff of [lost,changed,same]) {
    assert.deepEqual(diff.after,makePlan(diff.next,games,compile))
    assert.equal(diff.next.text,input.text)
    assert.ok(diff.notes.applied.removed.length)
  }
  assert.deepEqual(input,sample())
})
test('同款多个时刻独立处理，更换权重不重排，移除一项保留其余时刻',()=>{
  const a=adjust(sample(),'F2','F2-unsupported','prefer')
  const b=adjust(a,'F2','F2-route','prefer')
  assert.equal(b.picks[0].momentId,'F2-route')
  assert.equal(inspect(b).length,3)
  assert.equal(inspect(b)[0].entries.length,2)
  const one=without(b,'F2','F2-unsupported')
  assert.equal(one.removed,1)
  assert.equal(one.after.engine,'route')
  assert.equal(without(b,'F2').removed,2)
  assert.throws(()=>without(b,'E2'))
})
test('百科扩展映射及仅供设计的时刻都能读取',()=>{
  const g=games.find(g=>g.id==='west-cyberpunk-2077')
  const visual=g.moments.find(m=>m.tag==='neon')
  const special=g.moments.find(m=>m.sourceTag)
  const a=adjust(idea('走方格'),g.id,visual.id,'must')
  assert.equal(evaluate(a).params.palette,'neon')
  const b=adjust(a,g.id,special.id,'prefer')
  assert.equal(readiness(evaluate(b)),'部分可试玩')
  assert.equal(entries(b)[1].status,'仅设计单')
  const c=adjust(b,g.id,special.id,'must')
  assert.ok(!evaluate(c).playable)
  assert.equal(entries(c)[1].status,'锁定后无法试玩')
})
test('排除导致原话让步时，排除项本身仍然生效',()=>{
  const a=idea('选航线，想要霓虹',pick('F1','neon','exclude'))
  assert.equal(entries(a)[0].status,'已排除')
  assert.equal(evaluate(a).params.palette,'dusk')
  assert.equal(without(a,'F1').after.params.palette,'neon')
  assert.equal(needsReview(evaluate(a)),true)
})
test('连胜保护与严格判定的冲突标明双方，移除单个来源后恢复',()=>{
  const a=idea('走方格',pick('BAL','guard','must'),pick('F7','strict','must'))
  assert.equal(readiness(evaluate(a)),'有冲突')
  assert.deepEqual(entries(a).map(r=>r.tone),['bad','bad'])
  const b=without(a,'F7')
  assert.equal(b.after.playable,true)
  assert.equal(settings(b.after).连胜保护,'开启')
  assert.match(without(b.next,'BAL').changes.join(),/连胜保护.*开启.*关闭/)
})
test('原话和参考共同提供同一玩法，移除后保留原话依据',()=>{
  const input=idea('选航线',pick('F2','route','must'))
  const delta=without(input,'F2')
  assert.equal(delta.after.engine,'route')
  assert.equal(delta.after.playable,true)
  assert.deepEqual(delta.changes,['玩法和参数不变'])
})
test('两项锁定冲突的各条建议都只试改一个来源，不改变原设计单',()=>{
  const a=idea('',pick('E2','garden','must'),pick('F2','route','must'))
  const copy=structuredClone(a)
  assert.ok(!evaluate(a).playable)
  const options=alternatives(a)
  assert.equal(new Set(options.map(o=>o.game.id)).size,2)
  for(const {result,next,game} of options) {
    assert.equal(result.playable,true)
    assert.deepEqual(result,evaluate(next))
    assert.deepEqual(next.picks.filter(p=>p.gameId!==game.id),a.picks.filter(p=>p.gameId!==game.id))
  }
  assert.deepEqual(a,copy)
})
test('未确认、冲突、锁定的缺口和未同意的让步都不会写入会话',()=>{
  const storage=fixture(), approved={confirmed:true,accepted:true}
  assert.throws(()=>transfer(sample(),storage))
  assert.throws(()=>transfer(blank(),storage,approved))
  assert.throws(()=>transfer(idea('必须薄荷绿',pick('F1','neon','must')),storage,approved))
  const locked=adjust(sample(),'SKY','SKY-unsupported','must')
  assert.throws(()=>transfer(locked,storage,approved))
  const partial=adjust(locked,'SKY','SKY-unsupported','prefer')
  assert.throws(()=>transfer(partial,storage,{confirmed:true}))
  assert.equal(storage.records.size,0)
  assert.equal(transfer(partial,storage,approved),'/studio/?intake=1')
  assert.deepEqual(JSON.parse(storage.getItem(INTAKE)),partial)
})
test('已有待接收内容时，还要另行确认替换。只写约定的两个字段',()=>{
  const storage=fixture()
  storage.setItem(SOURCE,JSON.stringify(sample()))
  storage.setItem(INTAKE,'旧交接')
  const input={...sample(),editions:[123],title:'忽略'}
  assert.throws(()=>transfer(input,storage,{confirmed:true}))
  assert.equal(storage.getItem(INTAKE),'旧交接')
  transfer(input,storage,{confirmed:true,replace:true})
  assert.equal(storage.getItem(INTAKE),storage.getItem(SOURCE))
  assert.deepEqual([...storage.records.keys()],[SOURCE,INTAKE])
})
test('只挑了手感时可以预演首个动作，不能突破排除或长度上限',()=>{
  const a=idea('节奏慢一点。 ',pick('F2','route','exclude'),pick('SKY','calm','must'))
  const opts=firstActions(a)
  assert.deepEqual(opts.map(o=>o.key),['garden','grid'])
  assert.equal(a.text,'节奏慢一点。 ')
  for(const {phrase,next,result} of opts) {
    assert.equal(next.text,a.text+'\n'+phrase)
    assert.deepEqual(next.picks,a.picks)
    assert.deepEqual(result,evaluate(next))
    assert.equal(result.playable,true)
  }
  assert.deepEqual(firstActions({...a,text:'字'.repeat(500)}),[])
  assert.deepEqual(firstActions(idea('',pick('SKY','unsupported','must'))),[])
})
test('工作台接收上限为 24 项，超限保留来源，只能由作者选择删除',()=>{
  const rows=['F2','C1','B1'].flatMap(gameId=>games.find(g=>g.id===gameId).moments.map(m=>({gameId,momentId:m.id,priority:'exclude'})))
  const full=idea('采收配货',...rows.slice(0,24))
  const overflow=idea('采收配货',...rows.slice(0,25))
  const storage=fixture()
  storage.setItem(SOURCE,JSON.stringify(overflow))
  assert.equal(pull(storage).picks.length,25)
  assert.throws(()=>adjust(full,rows[24].gameId,rows[24].momentId,'exclude'),/24/)
  assert.throws(()=>transfer(overflow,storage,{confirmed:true,accepted:true}),/24/)
  assert.deepEqual(adjust(overflow,rows[24].gameId,rows[24].momentId,null),full)
  assert.equal(transfer(full,storage,{confirmed:true,accepted:true}),'/studio/?intake=1')
  assert.deepEqual(JSON.parse(storage.getItem(INTAKE)),full)
  assert.deepEqual(JSON.parse(storage.getItem(SOURCE)),overflow)
})
