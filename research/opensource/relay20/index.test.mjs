import test from 'node:test'
import assert from 'node:assert/strict'
import {course,tape,judge,race} from './index.mjs'
import {base,revision,createScene,spec,keys,record,compare} from './examples.mjs'
import {labData,evidence,checkGrid} from './experiments.mjs'

test('第 46 步的按下已被接受，必须到第 50 步真实亮灯',()=>{
  const c=spec(),result=record(c,[27,46])
  assert.equal(result.ok,true)
  assert.deepEqual(result.atCut,{pending:4,streak:1,score:0,energy:7})
  assert.equal(result.extra,4);assert.equal(result.finish,50)
  assert.deepEqual(result.events.map(z=>z.tick),[27,31,46,50])
  assert.equal(result.events.at(-1).mask,0)
  assert.equal(result.events.at(-1).score,1)
  for(let t=0;t<4;t++){
    const miss=record(spec({settle:t}),[27,46])
    assert.equal(miss.reason,'still-pending')
    assert.equal(miss.lit,0);assert.equal(miss.finish,null)
  }
})
test('不合拍的挂起动作不能获赠分数，过早的第二次按下也不能提前留给下一人',()=>{
  const a=record(spec({deadline:36}),[27,36])
  assert.equal(a.atCut.pending,4)
  assert.equal(a.extra,4)
  assert.equal(a.reason,'missed')
  assert.equal(a.strokes,1)
  assert.equal(a.lit,0)
  const b=record(spec(),[27,29])
  assert.equal(b.contacts,2);assert.equal(b.opened,1);assert.equal(b.ok,false)
})
test('已起手的桨只等到落地，提前完成不会人为拉到截止时刻',()=>{
  const c=spec({settle:60})
  const r=record(c,[27,43])
  assert.equal(r.extra,1);assert.equal(r.finish,47)
  const early=record(c,[27,37])
  assert.equal(early.finish,41);assert.equal(early.atCut,null);assert.equal(early.extra,0)
})
test('禁止在等候阶段起新桨。放宽截止是另一个赛制',()=>{
  const a=spec({settle:60}),b=spec({deadline:47})
  assert.equal(record(a,[27,47]).reason,'not-linked')
  assert.equal(record(b,[27,47]).finish,51)
  assert.equal(judge(createScene,a,keys(b,[27,47])).reason,'different-course')
  const late=tape(a,[...keys(a,[27]).inputs,16])
  assert.equal(judge(createScene,a,late).reason,'bad-length')
})
test('空白、持续按住、只休息和按错方向，都不能入榜',()=>{
  const {failures:f}=evidence()
  assert.equal(f.empty.reason,'empty');assert.equal(f.held.opened,1);assert.equal(f.restOnly.reason,'no-stroke')
  const c=spec()
  const wrong=(createScene(base).snapshot().active===0?2:1)
  for(const x of [keys(c,[]),tape(c,Array(46).fill(16)),tape(c,Array(46).fill(wrong)),tape(c,[8,...Array(45).fill(0)])]){
    assert.equal(judge(createScene,c,x).ok,false)
    assert.equal(race(createScene,c,keys(c,[27,44]),x).verdict,'unranked')
  }
})
test('不直接收分。输入数据必须等长、逐步完整且使用五位掩码',()=>{
  const c=spec(),valid=keys(c,[27,44])
  for(const entry of [{...valid,score:80},{...valid,finish:1},null,{score:8}])assert.equal(judge(createScene,c,entry).reason,'bad-shape')
  for(const v of [-1,32,1.1,null,true,'16',undefined,NaN,{}]){
    const x=keys(c,[27,44]);x.inputs[5]=v
    assert.equal(judge(createScene,c,x).reason,'bad-frame')
  }
  assert.equal(judge(createScene,c,{course:c.key,inputs:Array(46)}).reason,'bad-frame')
  assert.equal(judge(createScene,c,keys(c,[])).ok,false)
  assert.equal(judge(createScene,c,tape(c,[])).reason,'bad-length')
})
test('一处赛制字段不同就不混比，参数顺序不影响同局识别',()=>{
  const c=spec()
  const reversed=Object.fromEntries(Object.entries(base).reverse())
  assert.equal(c.key,spec({config:reversed}).key)
  const others=[{deadline:45},{settle:3},{order:'speed'},...[{feel:'weight'},{world:'ink'},{target:5},{difficulty:'easy'},{seed:823}].map(change=>({config:{...base,...change}}))]
  const otherVersion=course(base,{deadline:46,settle:4,revision:'c'.repeat(64)})
  for(const d of [...others.map(spec),otherVersion])assert.equal(judge(createScene,c,keys(d,[27,44])).reason,'different-course')
  assert.throws(()=>course({...base,pattern:'switch'},{deadline:46,settle:4,revision}))
  assert.throws(()=>spec({settle:-1}))
  assert.throws(()=>spec({deadline:0}))
})
test('同输入在不同排序契约中名次翻转。同分不覆盖原纪录',()=>{
  assert.equal(compare(spec(),[27,37]).verdict,'kept')
  assert.equal(compare(spec({order:'speed'}),[27,37]).verdict,'new-best')
  assert.equal(compare(spec(),[27,44]).verdict,'tie')
  assert.equal(compare(spec(),[27,43]).verdict,'new-best')
  assert.equal(compare(spec({settle:0}),[27,37]).verdict,'unranked')
})
test('只奖励完成首灯的最后两次好桨，休息前的额外金心不叠加',()=>{
  const c=spec({deadline:240})
  const s=createScene(base),frames=[]
  let rested=false,prior=0
  for(let n=1;n<=240;n++){
    const p=s.snapshot()
    let mask=0
    if(p.score===0&&!prior&&!p.pending){
      if(!rested&&p.strokes===1){mask=8;rested=true}
      else if(Math.abs(p.landing-p.center)<p.window*.24)mask=16
    }
    frames.push(mask);s.step(1/60,{action:mask===16,down:mask===8});prior=mask
  }
  const r=judge(createScene,c,tape(c,frames))
  assert.equal(r.totalPerfect,3);assert.equal(r.perfect,2);assert.equal(r.rests,1);assert.equal(r.ok,true)
})
test('预演的每个有限选项均有真实计算结果，排序不改变达成判定',()=>{
  const d=labData()
  assert.equal(d.policies.length,4)
  for(const p of d.policies)assert.equal(p.rows.length,20)
  assert.equal(d.policies[2].rows[46-33].b[2],50)
  assert.equal(d.policies[2].rows[47-33].b[0],false)
  assert.equal(d.policies[3].rows[47-33].b[2],51)
})
test('90 个同配置对照，固定 4 步漏掉厚重，按真实起手长度可结清',()=>{
  const all=checkGrid()
  assert.equal(all.length,90)
  for(const r of all){
    assert.equal(r.windup,{snap:0,flow:4,weight:9}[r.feel])
    assert.equal(r.strict,r.feel==='snap')
    assert.equal(r.uniform,r.feel!=='weight')
    assert.equal(r.full,true)
    assert.equal(r.earlyCut,false)
    assert.equal(r.actual,r.finish)
    assert.equal(r.used,r.windup)
    assert.equal(r.finish,r.press[1]+r.windup)
    assert.equal(r.empty,false)
    if(r.windup)assert.equal(r.less,false)
  }
})
