import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import './session.js'
const {create}=globalThis.SessionKit

function start(b,kind) {
  b.start(kind)
  const setup=b.screen()
  b.hand()
  assert.equal(b.screen().stage,'consent')
  b.consent(true)
  return setup
}
function completeDemand(b,play=true) {
  start(b,'demand')
  b.request('story','feel','calm')
  b.played(play)
  if(play)b.review('yes','no')
  b.finish('unsure');b.close()
}
function compare(b) {
  const {plan}=start(b,'pair')
  for (const x of plan.order) {
    assert.equal(b.screen().version,x)
    b.played(true)
    b.review(x==='A'?'yes':'no',x==='B'?'yes':'no')
  }
  assert.equal(b.screen().stage,'choice')
  return plan
}
function submit(b,value) {
  compare(b);b.vote(value);b.finish('no');b.close()
}

test('两册隔离，演练不会形成真人反馈，现场空册不接收演练',()=>{
  assert.throws(()=>create('onsite'))
  assert.throws(()=>create('onsite','yes'))
  const demo=create(),empty=create('onsite',true)
  assert.equal(demo.screen().summary.humanFeedback,'unknown')
  demo.examples()
  const x=demo.exportData()
  assert.equal(x.source,'synthetic');assert.equal(x.synthetic,true)
  assert.equal(x.countsAsOnsite,false)
  assert.equal(x.summary.humanFeedback,'unknown')
  assert.equal(x.summary.uniqueAuthors,'unknown')
  assert.equal(x.summary.pair.votes.amounts.neither,1)
  assert.equal(x.summary.pair.valid,1)
  assert.equal(x.summary.pair.withdrawn,1)
  assert.equal(x.summary.pair.invalid,1)
  x.rows[0].activity='tampered'
  assert.equal(demo.exportData().rows[0].activity,'story')
  assert.throws(()=>empty.examples())
  assert.throws(()=>empty.exportData())
  assert.equal(empty.screen().slots.length,0)
  assert.equal(empty.screen().summary.humanFeedback,'unknown')
})
test('拒绝和未同意均不产生回答，不消耗名额，不切换已分配的先后顺序',()=>{
  const b=create()
  b.start('pair');const plan=b.screen()
  assert.throws(()=>b.played(true));assert.throws(()=>b.exportData())
  b.hand();assert.throws(()=>b.consent(false));assert.throws(()=>b.consent())
  b.decline();assert.equal(b.screen().slots.length,0)
  b.start('pair');assert.deepEqual(b.screen(),plan)
})
test('仅白名单字段，无自由输入或外部行为，匿名选择互相独立',()=>{
  const b=create();start(b,'demand')
  for(const x of ['unknown-field','__proto__',{},['story'],undefined])assert.throws(()=>b.request(x,'art','calm'))
  b.request('story','feel','calm');b.played(true)
  assert.throws(()=>b.review('yes',null))
  b.review('yes','no');assert.throws(()=>b.finish())
  b.finish('unsure');b.close()
  const r=b.exportData().rows[0]
  assert.deepEqual(r.review,{intent:'yes',replay:'no'})
  assert.equal(r.swap,'unsure')
  assert.deepEqual(Object.keys(r).sort(),['kind','slot','consent','activity','priority','pace','played','review','swap','status'].sort())
  const app=['app.js','session.js','index.html','style.css'].map(f=>readFileSync(new URL(f,import.meta.url),'utf8')).join('\n')
  assert.doesNotMatch(app,/https?:|<textarea|contenteditable|localStorage|sessionStorage|indexedDB|document\.cookie|WebSocket|fetch\s*\(|XMLHttpRequest|sendBeacon|location\.search|localforage|new\s+Date|\.toISOString\(|importScripts/)
  for (const input of app.matchAll(/<input [^>]+>/g))assert.match(input[0],/type="(?:checkbox|radio)"/)
  assert.match(app,/connect-src 'none'/);assert.match(app,/form-action 'none'/)
})
test('60 份需求占满固定名额，未试玩不能填体验，盲选名额独立',()=>{
  const b=create()
  for(let i=0;i<60;i++)completeDemand(b,i%2===0)
  const v=b.screen().summary
  assert.equal(v.demand.valid,60)
  assert.equal(v.demand.played,30)
  assert.equal(v.demand.intent.recorded,30)
  assert.equal(v.demand.swap.recorded,60)
  assert.equal(v.pair.used,0)
  assert.throws(()=>b.start('demand'))
  b.voidEntry('withdrawn','D01')
  assert.throws(()=>b.start('demand'))
  assert.equal(b.screen().summary.demand.valid,59)
})
test('盲选两版都需确认并单独作答。无预选，不泄露实际映射，不偷填换位',()=>{
  const b=create()
  b.start('pair');b.hand();assert.ok(!('plan' in b.screen()));b.consent(true)
  assert.throws(()=>b.played(false));assert.throws(()=>b.vote('A'))
  b.played(true);b.review('yes','no')
  assert.throws(()=>b.vote('B'));assert.throws(()=>b.finish('yes'))
  b.played(true);b.review('skip','unsure')
  const v=b.screen()
  assert.deepEqual(Object.keys(v).sort(),['choices','kind','source','stage'])
  assert.throws(()=>b.vote());assert.throws(()=>b.vote(''))
  b.vote('neither')
  assert.throws(()=>b.finish());b.finish('yes')
  assert.throws(()=>b.exportData());b.close()
  const p=b.screen().summary.pair
  assert.equal(p.votes.amounts.neither,1)
  assert.equal(p.swap.amounts.yes,1)
  assert.equal(p.packVotes[1]+p.packVotes[2],0)
})
test('完整12组按显示字母、实际版本、字母选项、实际选项双向均衡，正确反解投票',()=>{
  for(let run=0;run<25;run++) {
    const b=create()
    for(let i=0;i<12;i++) {
      const plan=compare(b)
      b.vote(plan.order[plan.packs.indexOf('2')]);b.finish('no');b.close()
    }
    const p=b.screen().summary.pair
    for(const scope of ['planned','used','valid'])assert.deepEqual(Object.values(p.balance[scope]),Array(8).fill(6))
    assert.equal(p.packVotes['2'],12)
    assert.equal(p.pack1.intent.amounts.yes,6)
    assert.equal(p.pack1.replay.amounts.no,6)
    assert.equal(p.votes.amounts.A,6)
    assert.equal(p.votes.amounts.B,6)
    assert.equal(p.swap.amounts.no,12)
    assert.throws(()=>b.start('pair'))
  }
})
test('保留反例，撤回或无效后有效样本可能失衡，不重新分配或补分',()=>{
  const b=create()
  for(let i=0;i<12;i++)submit(b,'tie')
  const s=b.exportData().rows.find(r=>r.plan.order==='AB').slot
  b.voidEntry('withdrawn',s)
  const p=b.screen().summary.pair
  assert.deepEqual([p.balance.valid.AB,p.balance.valid.BA],[5,6])
  assert.equal(p.votes.amounts.tie,11)
  assert.equal(p.used,12);assert.throws(()=>b.start('pair'))
  assert.deepEqual(b.exportData().rows.find(r=>r.slot===s),{kind:'pair',slot:s,status:'withdrawn'})
  const other=b.screen().slots.find(r=>r.slot!==s).slot
  b.voidEntry('hint',other)
  assert.equal(b.screen().summary.pair.valid,10)
  assert.throws(()=>b.voidEntry('fault',other))
  b.voidEntry('withdrawn',other)
  assert.equal(b.screen().summary.pair.invalid,0)
  assert.equal(b.screen().summary.pair.withdrawn,2)
})
test('中途无效、投票后撤回、提交后撤回都清除全部回答与映射',()=>{
  const b=create()
  compare(b);b.voidEntry('fault')
  compare(b);b.vote('A');b.voidEntry('withdrawn')
  compare(b);b.vote('B');b.finish('yes');b.voidEntry('withdrawn')
  const result=b.exportData()
  assert.equal(result.summary.pair.valid,0)
  assert.equal(result.summary.pair.swap.recorded,0)
  assert.equal(result.summary.pair.votes.recorded,0)
  for(const r of result.rows)assert.ok(Object.keys(r).every(k=>['slot','kind','status','reason'].includes(k)))
})
test('演练中两版同样合适、都不选、不确定、不回答、无效分列',()=>{
  const b=create()
  for(const v of ['tie','neither','unsure','skip'])submit(b,v)
  start(b,'pair');b.voidEntry('missing')
  const p=b.screen().summary.pair
  assert.deepEqual(p.votes.amounts,{A:0,B:0,tie:1,neither:1,unsure:1,skip:1})
  assert.equal(p.invalid,1);assert.equal(p.votes.substantive,2)
})

