import test from 'node:test'
import assert from 'node:assert/strict'
import {sample,compare,base,cases,createScene} from './examples.mjs'
import {compareTurn,stepKeys} from './index.mjs'
const d=sample()
test('同一末轮，仅一位发生改变，原输入保持原样',()=>{
  const frozen=Object.freeze(d.frames.slice()),r=compareTurn(createScene,base,frozen,{at:d.at})
  assert.deepEqual([d.first,d.at,d.due,d.need],[1191,1201,1256,2])
  assert.equal(r.verdict,'reversed')
  assert.deepEqual([r.original,r.changed,r.end.a.score,r.end.b.score],[0,16,2,3])
  assert.deepEqual([r.delta.cue.tick,r.delta.cost.tick,r.delta.dock.tick,r.delta.payoff.tick],[1201,1201,1256,1256])
  assert.deepEqual(frozen,d.frames)
  assert.deepEqual(compare(d),r)
})
test('翻转同一位可反向复验，输入类型无关',()=>{
  const alt=new Uint8Array(d.frames)
  alt[d.at-1]^=16
  const forward=compare(d),back=compareTurn(createScene,base,alt,{at:d.at})
  assert.deepEqual(back.before,forward.before)
  assert.deepEqual(back.end.a,forward.end.b);assert.deepEqual(back.end.b,forward.end.a)
  assert.equal(back.verdict,'reversed')
})
test('正好到达、迟一步占艇但未抵达、预算不足严格区分',()=>{
  const late=compare(d,d.at+1)
  assert.equal(late.delta.cost.tick,1202)
  assert.equal(late.delta.dock,null);assert.equal(late.delta.payoff,null)
  assert.equal(late.end.b.crew[1][1],1)
  assert.equal(late.verdict,'same-payoff')
  const cut=compare(d,d.at,d.due-1)
  assert.equal(cut.verdict,'incomplete');assert.equal(cut.delta.payoff,null)
  assert.equal(cut.end.b.crew[1][1],1)
})
test('单艇岛的加派会反向扣掉最后机会',()=>{
  const s=sample({...base,seed:1}),r=compare(s)
  assert.equal(s.need,1);assert.equal(s.due,1214)
  assert.deepEqual([r.end.a.status,r.end.b.status,r.end.b.last.count,r.end.b.lives],['won','lost',2,0])
})
test('待派提示、占用闲艇、实际结果分时发生',()=>{
  const s=sample(base,{queued:true}),r=compare(s)
  assert.equal(r.delta.cue.tick,1194);assert.equal(r.delta.cost.delay,7)
  assert.deepEqual(r.edited.b.pending,[['send',0,1201]])
  assert.equal(r.delta.payoff.delay,62)
  assert.equal(compare(s,1194,1194).verdict,'incomplete')
})
test('翻转一帧影响下一步上升沿，连续按住不能当两次派遣',()=>{
  const before=compare(d,d.first-1),after=compare(d,d.first+1)
  assert.deepEqual(before.postEdge,{a:16,b:0})
  assert.equal(before.verdict,'same-payoff')
  assert.equal(after.edge.b,0);assert.equal(after.delta.cost,null)
})
test('固定后缀继续播放，一路提前结束，不补空步。相同胜负也能发生过程差异',()=>{
  const a=compare(d,13)
  assert.deepEqual([a.delta.payoff.tick,a.sharedEnd,a.end.a.tick,a.end.b.tick],[381,671,1256,671])
  assert.equal(a.verdict,'same-outcome')
  assert.equal(compare(d,13,700).verdict,'incomplete')
})
test('任意可玩点，包括第一步和末步，方向加确认只翻一位',()=>{
  for(const at of [1,12,72,456,d.due]){
    for(const toggle of [1,2,4,8,16]){
      const r=compare(d,at,at,{toggle})
      assert.equal(r.before.tick,at-1)
      assert.equal(r.original^r.changed,toggle)
      assert.equal(r.edited.b.tick,at)
    }
  }
  const r=compare(d,12,12)
  assert.deepEqual([r.original,r.changed,r.edited.b.selected],[1,17,0])
})
test('拒绝缺帧、非法掩码、多个键、时刻越界和结束后继续编辑',()=>{
  for(const input of [Array(10),[false],[32],[1.4],[null],Array(14401).fill(0)])
    assert.throws(()=>compareTurn(createScene,base,input,{at:1}))
  for(const options of [{at:1,toggle:3},{at:0},{at:2,until:1},{at:d.due+1},{at:1,until:d.due+1}])
    assert.throws(()=>compareTurn(createScene,base,d.frames,options))
  assert.throws(()=>compareTurn(createScene,{...base,pattern:'switch'},d.frames,{at:1}))
  assert.throws(()=>compareTurn(createScene,base,[...d.frames,0],{at:d.due+1}),/结算/)
})
test('在非演示局的多处切点，与另建原引擎逐步直跑核对',()=>{
  const config={...base,world:'neon',target:5,seed:2749,difficulty:'easy',feel:'weight'}
  const s=sample(config)
  for(const at of [1,12,123,450,s.at,s.due]){
    const r=compare(s,at),g=createScene(config)
    for(const [i,v] of s.frames.entries()){
      const x=g.snapshot()
      if(x.status!=='playing')break
      if(i+1===at)assert.equal(x.lives,r.before.lives)
      stepKeys(g,i+1===at?v^16:v)
    }
    const q=g.snapshot()
    assert.deepEqual([q.tick,q.score,q.lives,q.status],[r.end.b.tick,r.end.b.score,r.end.b.lives,r.end.b.status])
  }
})
test('54 组交叉对照，迟一步不反转，及时发船按需要出现相反效果',()=>{
  const rows=cases()
  assert.equal(rows.length,54)
  for(const r of rows){
    const travel={snap:4,flow:8,weight:13}[r.feel]
    const trip={snap:41,flow:56,weight:72}[r.feel]
    assert.equal(r.due-r.latest,trip-1)
    assert.equal(r.latest-r.at,r.queued?travel-1:0)
    assert.equal(r.difference.cost,r.latest)
    assert.equal(r.difference.payoff,r.due)
    assert.equal(r.difference.dock,r.due)
    assert.equal(r.lateDifference.cost,r.latest+1)
    assert.equal(r.lateDifference.payoff,null)
    assert.deepEqual(r.onTime,r.need===1?['won','lost',1,2]:['lost','won',1,2])
    assert.equal(r.late[0],r.late[1]);assert.equal(r.late[3],1)
  }
})
test('撤销分组不能直接丢弃两次确认中较早的那次',()=>{
  const s=sample()
  const paired=s.frames.slice()
  paired[s.at-1]|=16
  const r=compareTurn(createScene,s.config,paired,{at:s.first})
  assert.equal(s.at-s.first,10)
  assert.equal(r.verdict,'reversed')
  assert.deepEqual([r.end.a.last.count,r.end.b.last.count],[2,1])
  assert.deepEqual([r.end.a.status,r.end.b.status],['won','lost'])
})
