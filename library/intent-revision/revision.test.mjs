import test from 'node:test'
import assert from 'node:assert/strict'
import {cases,read,sha,evaluate} from './score.mjs'
import {reviseIntent as revise} from './index.mjs'

const extra=JSON.parse(read('explore-first.json')).map(o=>o.raw)
const labels=['玩法','画面','手感']
const works=['《壳与沙》','《只是画风，别换成跳跃》','《星星「我不想要」✨》','【数，算了！】','「出发！还是换人？」']
function checkSpans(raw){
  const r=revise(raw)
  assert.deepEqual(Object.keys(r).sort(),['avoid','discarded','roles','text','unresolved'])
  assert.deepEqual(r,revise(raw))
  for(const f of r.roles){
    assert.ok(f.text.length&&f.source.length&&raw.includes(f.source))
    assert.ok(f.start>=0&&f.start<f.end&&f.end<=raw.length)
    assert.equal(raw.slice(f.start,f.end),f.text)
    if(f.to)assert.ok(raw.includes(f.to))
    assert.ok([null,0,1,2].includes(f.slot))
  }
  for(const s of [...r.discarded,...r.avoid,...r.unresolved])assert.ok(raw.includes(s))
  if(r.unresolved.length)assert.equal(r.text,raw)
  return r
}
test('independent author inputs locked before implementation',()=>{
  assert.equal(sha(read('cases.json')),read('cases.sha256').split(' ')[0])
  assert.equal(cases.length,108)
  assert.deepEqual(evaluate(cases).errors,[])
  for(const {raw} of cases)checkSpans(raw)
  for(const raw of extra)checkSpans(raw)
})
test('quoted names remain opaque across all 6 different pairs of roles, in both orders',()=>{
  for(const name of works)for(const [a,keep] of labels.entries())for(const [b,avoid] of labels.entries()){
    if(a===b)continue
    const parts=[name+'只借'+keep,avoid+'不要'+name]
    for(const raw of [parts.join('，'),parts.reverse().join('，')]){
      const r=checkSpans(raw)
      assert.deepEqual(r.unresolved,[],raw)
      assert.deepEqual(r.avoid,[],raw)
      assert.ok(r.text.includes(name))
      assert.ok(r.roles.some(o=>o.kind==='only'&&o.slot===a&&o.text===name),raw)
      assert.ok(r.roles.some(o=>o.kind==='avoid'&&o.slot===b&&o.text===name),raw)
    }
  }
})
test('a later role edit cannot erase a reference in another role',()=>{
  for(const name of works)for(const [i,keep] of labels.entries())for(const [j,change] of labels.entries()){
    if(i===j)continue
    const raw=keep+'参考'+name+'，把'+name+'的'+change+'换成《新港》'
    const r=checkSpans(raw)
    assert.deepEqual(r.unresolved,[],raw)
    assert.ok(r.text.includes(name)&&r.text.includes('《新港》'))
    assert.ok(r.roles.some(f=>f.kind==='keep'&&f.slot===i&&f.text===name))
    assert.ok(r.roles.some(f=>f.kind==='discard'&&f.slot===j&&f.text===name))
    assert.ok(r.roles.some(f=>f.kind==='keep'&&f.slot===j&&f.text==='《新港》'))
  }
})
test('retractions preserve context, prior exclusions and earlier acts',()=>{
  for(const a of ['骑车','盖钟楼','做果酱','种番茄'])for(const b of ['拼图','踢球','下棋','送快递'])for(const join of ['，算了，还是','。后来想想还是','，改成','，最后还是']){
    const raw='先'+a+'，手感要灵敏，画风要木刻，别长按'+join+b
    const r=checkSpans(raw)
    assert.deepEqual(r.unresolved,[],raw)
    assert.ok(!r.text.includes(a)&&r.text.includes(b)&&r.text.includes('木刻')&&r.text.includes('灵敏'),raw)
    assert.deepEqual(r.avoid,['长按'])
    assert.ok(r.discarded.some(q=>a.includes(q)))
  }
  const change=revise('先种树，算了，还是送茶，算了，改出海')
  assert.deepEqual(change.discarded,['种树','送茶'])
  assert.equal(change.text,'玩法出海')
})
test('no silent cross-slot reset, even for a bare look or quality',()=>{
  for(const [v,old,n] of [['水彩','黑白',1],['灵敏','厚重',2]]){
    const r=checkSpans('先做积木，画面黑白，手感厚重，算了，还是'+v)
    assert.deepEqual(r.unresolved,[])
    assert.deepEqual(r.discarded,[old])
    assert.equal(r.roles.find(f=>f.kind==='discard').slot,n)
    assert.ok(r.text.includes('积木')&&r.text.includes(v))
  }
  const withTitle=checkSpans('《白露》的玩法不要，只想借画面')
  assert.deepEqual(withTitle.avoid,[])
  assert.deepEqual(withTitle.roles.map(f=>[f.kind,f.slot,f.text]),[['avoid',0,'《白露》'],['only',1,'《白露》']])
})
test('human distinctions, control negation, refusal and preservation stay separate',()=>{
  for(const op of ['当作','理解为','解读成','等同于']){
    const r=checkSpans('不要把轻松'+op+'慢，想做拼图，别按住不放也不拖拽')
    assert.deepEqual(r.avoid,['按住不放','拖拽'])
    assert.equal(r.roles[0].to,'慢')
    assert.equal(r.roles[0].text,'轻松')
    assert.equal(r.text,'想做拼图')
  }
  const r=checkSpans('把打牌改为双人划船，不接受单人版，手感保留，其他别改')
  assert.deepEqual(r.avoid,['单人版'])
  assert.deepEqual(r.roles.map(x=>x.kind),['discard','refuse','preserve','preserve'])
  assert.equal(revise('别按住不放').text,'')
  assert.equal(revise('不要把轻松当作慢').text,'')
  assert.equal(revise('不想要收集只想做料理').text,'只想做料理')
  assert.deepEqual(revise('不要双击只要单击').avoid,['双击'])
})
test('hold unclear alternatives and contradictions without using a partial result',()=>{
  for(const raw of ['不要水墨要黑白','不是说不要开船，只是现在不想','先采果再交货，算了，还是钓鱼','玩法用《甲》，手感用《丙》，算了，还是《乙》','我想换成选择职业，玩法不变','想开店，换成水彩','我先走路或乘车，算了，改为游泳','画面用《灯》，玩法用《灯》，把《灯》改成《门》','先做攀登，算了，还是那个','先做攀登，算了','不一定非要用水墨']){
    assert.ok(checkSpans(raw).unresolved.length,raw)
  }
})
test('unchanged narrative and gameplay negatives do not become bans',()=>{
  for(const raw of ['我们核算了花费后开店','路上计算了速度再转弯','在心里盘算了好久才决定','运算了几步才发现不够','我只想让角色按住不放','把车票换成硬币再出发','玩家把水果换成燃料','选手冲刺时不能碰墙','不要碰到气球才能得分','背景音乐由弦乐演奏','整条路都叫《我想换成蓝天》']){
    const r=checkSpans(raw)
    assert.equal(r.text,raw)
    assert.deepEqual(r.avoid,[],raw)
    assert.deepEqual(r.unresolved,[],raw)
    assert.deepEqual(r.roles,[],raw)
  }
})
test('boundary cases and inert user markup',()=>{
  assert.throws(()=>revise({}),TypeError)
  assert.equal(revise('  ').text,'  ')
  assert.ok(checkSpans('会'.repeat(1201)).unresolved.length)
  assert.equal(revise('要'.repeat(1200)).unresolved.length,0)
  for(const raw of ['<button>试作</button>，不要长按','我想做鱼塘，画风参考《不要《跳》》','✴不是说不要','先'.repeat(1180)+'算了，改做数独','，'.repeat(1200)])checkSpans(raw)
})


test('role locks are not feature bans and ambiguous ownership stays on hold',()=>{
  for(const raw of ['别动玩法，手感别变，画面不要换','保持玩法，画风不变，操控别换']){
    const r=checkSpans(raw)
    assert.deepEqual(r.roles.filter(f=>f.kind==='preserve').map(f=>f.slot).sort(),[0,1,2])
    assert.deepEqual(r.avoid,[])
    assert.equal(r.text,'')
  }
  for(const raw of ['把石头换成金币','玩法用《甲》，画风用《乙》，别用它的手感','只想换画风，其他别动']){
    assert.ok(checkSpans(raw).unresolved.length,raw)
  }
  const later=checkSpans('我要画面用水墨，手感用灵敏，玩法改成探险')
  assert.deepEqual(later.discarded,[])
  assert.deepEqual(later.roles.map(f=>f.slot),[1,2,0])
  for(const raw of ['甲只借画面玩法不要甲','只借甲的画面，玩法不要甲的']){
    const r=checkSpans(raw)
    assert.deepEqual(r.avoid,[])
    assert.deepEqual(r.roles.map(f=>[f.slot,f.kind,f.text]),[[1,'only','甲'],[0,'avoid','甲']])
  }
})
