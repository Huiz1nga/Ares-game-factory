import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {cases,fixture} from './examples.mjs'
import {calibrate} from './index.mjs'
import {references} from './sources.mjs'
import {signals} from './signals.mjs'
const text=f=>readFileSync(new URL(f,import.meta.url),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
const data=f=>JSON.parse(text(f))
const hash=s=>createHash('sha256').update(s).digest('hex')

test('合成正反例覆盖主语、暂时性、辅助控制、作用对象及特效边界',()=>{
  const groups=new Set()
  for(const c of cases){
    const {record,slot,candidate,all,expected}=fixture(c)
    const outcome=calibrate(record,slot,candidate,all)
    assert.equal(outcome.decision,expected,c[0]+' '+c[1])
    assert.ok(outcome.reason&&outcome.code)
    assert.deepEqual(Object.keys(outcome).sort(),['code','decision','reason'])
    groups.add(outcome.code)
  }
  assert.ok(groups.size>=14)
})
test('全案例都不得提升既有需确认项或复活已否决项，忽略生成的引导文案',()=>{
  for(const c of cases){
    const {record,slot,candidate,all}=fixture(c)
    const v={...candidate,reason:'不能移动也不能跳跃，你自由移动。',label:'霓虹与雨夜',cues:['不允许手动瞄准']}
    assert.deepEqual(calibrate(record,slot,v,all),calibrate(record,slot,candidate,all))
    for(const proof of [{decision:'ask'},{decision:'confirm'}])
      assert.notEqual(calibrate(record,slot,{...v,proof},all).decision,'keep')
    assert.equal(calibrate(record,slot,{...v,proof:{decision:'veto'}},all).decision,'reject')
    assert.equal(calibrate(record,slot,{...v,proof:{decision:'pass'},decision:'confirm'},all).decision==='keep',false)
  }
  assert.equal(calibrate(null,1,null).decision,'ask')
})
test('标题与序号不决定结果，来源错配不能把别条语境借过来',()=>{
  const candidate={engine:'fly',pattern:'sweep'}
  const blank=calibrate({},0,candidate)
  for(const [id,[,digest]] of references){
    const changed={id,steamId:id,title:'塔台指挥航班起降',en:'Air traffic controller',summary:'从深谷飞向山顶。',genre:'合成'}
    assert.deepEqual(calibrate(changed,0,candidate),blank)
    assert.deepEqual(calibrate(changed,0,{...candidate,store:{appid:id,digest}}),blank)
  }
  const hidden=new Proxy({summary:'飞机由队友驾驶。'},{get(o,k){
    if(['id','title','en','aliases','series'].includes(k))throw Error('identity read')
    return o[k]
  }})
  assert.equal(calibrate(hidden,0,candidate).decision,'ask')
})
test('可选比较仅限有效同槽备选，已经有剧情依据则保留',()=>{
  const r={summary:'多结局。'},c={engine:'story',pattern:'sweep'}
  const peer={engine:'deck',pattern:'switch',confidence:'strong'}
  assert.equal(calibrate(r,0,c,[{...peer,proof:{decision:'veto'}}]).decision,'keep')
  assert.equal(calibrate(r,0,c,[c,peer]).decision,'ask')
  assert.equal(calibrate({summary:'选项决定关系。'},0,c,[peer]).decision,'keep')
})
test('混合视觉可询问特效，原始单帧量化、候选和所有输入保持原值',()=>{
  const record=Object.freeze({art:Object.freeze(['未来街区'])})
  const grade=Object.freeze(['#111111','#456789','#ffffff',50,20,44,4])
  const measurement=Object.freeze({count:1,digest:'a'.repeat(64)})
  const v=Object.freeze({grade,measurement,look:'tech',proof:Object.freeze({decision:'pass'})})
  const rest=Object.freeze([v])
  const initial=JSON.stringify([record,v,rest])
  assert.equal(calibrate(record,1,v,rest).code,'effect-tech')
  assert.equal(calibrate(record,1,{...v,look:'spectrum'},rest).decision,'keep')
  assert.equal(calibrate(record,1,{...v,look:'spectrum',proof:{decision:'confirm'}}).decision,'ask')
  assert.equal(initial,JSON.stringify([record,v,rest]))
})
test('离线语义位置可查，公开索引仅含绑定信息、概念与数值片段',()=>{
  const meta=data('sources.json')
  assert.equal(hash(text('sources.mjs')),meta.digest)
  assert.equal(references.size,meta.matched)
  for(const [id,[binding,digest,end,refs]] of references){
    assert.ok(Number.isSafeInteger(id)&&id>0)
    assert.match(binding,/^[a-z0-9]{1,7}$/)
    assert.match(digest,/^[0-9a-f]{64}$/)
    assert.ok(Number.isInteger(end)&&end>=0)
    for(const [code,at,size] of refs){
      assert.match(code,/^[A-Za-z]+$/)
      assert.ok(Number.isSafeInteger(at)&&at>=0&&Number.isSafeInteger(size)&&size>0)
    }
  }
  assert.equal(signals('宣传视频展示玩家不能移动。').fixed,undefined)
})
test('候选级增量与既有确认分开，全部剔除项均有独立复查',()=>{
  const m=data('distribution.json'),t=data('traces.json')
  assert.equal(hash(text('review.txt')),t.review)
  assert.equal(m.total,m.slots.reduce((n,s)=>n+s.all.n,0))
  assert.equal(m.sampled,t.traces.length)
  const terms=['index.mjs','context.mjs','signals.mjs','binding.mjs','sources.mjs']
  assert.equal(hash(JSON.stringify(terms.map(text))),m.terms)
  for(const slot of m.slots)for(const v of [slot.first,slot.all]){
    assert.equal(v.n,v.keep+v.ask+v.reject)
    assert.equal(v.ask,v.priorAsk+v.newAsk-v.reject+v.newReject)
  }
  assert.equal(t.result.removed.n,m.slots.reduce((n,x)=>n+x.all.reject,0))
  assert.equal(new Set(t.traces.map(x=>x.ticket)).size,m.sampled)
  for(const [name,[N,n]] of Object.entries(m.cells)){
    assert.equal(t.traces.filter(x=>x.cell===name).length,n)
    assert.ok(n<=N)
  }
  for(const item of t.traces){
    assert.match(item.rating,/^[KQRU]$/)
    assert.ok(item.note.length>=5)
    if(item.source)assert.match(item.source.url,/^https:\/\/store\.steampowered\.com\/app\/\d+\/$/)
  }
})
