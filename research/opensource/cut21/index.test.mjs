import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {rules,packCut,openCut} from './index.mjs'
import {createScene,clip,base,revision,play,A,lastNote,branch,matrix,lab} from './examples.mjs'
const p=lastNote(),first=await clip(p)
const open=(file=first)=>openCut(createScene,p.rule,file)
const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
const change=(edit,rewrite=false)=>{
  const o=JSON.parse(first)
  edit(o.body)
  if(rewrite)o.digest=sha(o.body)
  return JSON.stringify(o)
}
test('短片只展示末尾 30 步，完整前缀恢复目标、命中和剩余机会',async()=>{
  const s=await open(),v=s.preview()
  assert.deepEqual([v.length,v[0].snapshot.tick,v.at(-1).snapshot.tick],[30,683,712])
  assert.ok(v.every(r=>r.mask===A))
  const {hits,holding,lives,tick}=s.state().snapshot
  assert.deepEqual([hits,holding,lives,tick],[5,true,1,712])
  assert.equal(play(p.rule,v.map(f=>f.mask)).hits,0)
  assert.deepEqual(s.exportFrames(),p.history)
  const other=await packCut(createScene,p.rule,[...p.history,A,A,0],{cut:p.cut,show:30})
  assert.equal(first,other)
  s.close()
})
test('接管前缺输入不等于松开，90 次错误电平、离焦、重复对齐均不走时',async()=>{
  const s=await open(),before=s.state()
  assert.throws(()=>s.sample(0),/先对齐/)
  for(let i=0;i<90;i++){
    assert.equal(s.arm(0),false)
    assert.deepEqual(s.sample(null),before)
  }
  assert.equal(s.arm(A),true);assert.ok(s.arm(A))
  assert.equal(s.state().snapshot.tick,712)
  assert.equal(s.sample(A).snapshot.tick,713)
  const waiting=s.sample()
  assert.equal(waiting.armed,false)
  assert.equal(waiting.snapshot.tick,713)
  assert.throws(()=>s.sample(0),/先对齐/)
  assert.equal(s.arm(A),true)
  assert.equal(s.sample(0).snapshot.status,'won')
  assert.equal(s.arm(0),false)
  s.close()
})
test('早晚边界含等号。主动松手早一步或晚一步均失去最后一条命',async()=>{
  assert.deepEqual([p.lo,p.end,p.hi],[714,720,725])
  for(const [t,grade,status] of [[713,'short','lost'],[714,'good','won'],[720,'perfect','won'],[725,'good','won'],[726,'over','lost']]){
    const x=await branch(p,first,t)
    assert.deepEqual([x.tick,x.last,x.status],[t,grade,status])
  }
})
test('接管时填零会触发假胜或假败，维持按住一直推进会超时',()=>{
  assert.equal(play(p.rule,[...p.history,0]).status,'lost')
  assert.equal(play(p.rule,[...p.history,A,0]).status,'won')
  assert.equal(play(p.rule,[...p.history,...Array(14).fill(A)]).last,'over')
})
test('两个分支独立，可再剪。取消、预览、返回值变动不写入原输入',async()=>{
  const a=await open(),b=await open()
  const copy=a.preview();copy[0].mask=0
  a.exportFrames().fill(0)
  assert.equal(a.preview()[0].mask,A)
  a.arm(A);b.arm(A)
  assert.equal(a.sample(0).snapshot.status,'lost')
  b.sample(A)
  const second=await packCut(createScene,p.rule,b.exportFrames(),{show:10})
  b.pause()
  assert.throws(()=>b.sample(0),/先对齐/)
  const c=await open(second)
  assert.deepEqual(c.state(),b.state());assert.equal(c.preview().length,10)
  assert.ok(c.arm(A));assert.equal(c.sample(0).snapshot.status,'won')
  assert.equal(b.state().snapshot.status,'playing')
  assert.equal(await clip(p),first)
  a.close();b.close();c.close()
  assert.throws(()=>a.state(),/已释放/)
})
test('版本、配置和按键通道变化不混播',async()=>{
  for(const c of [rules({...base,seed:609},revision,A),rules(base,'b'.repeat(64),A),rules(base,revision,31)])
    await assert.rejects(openCut(createScene,c,first),/非同版同局/)
  await assert.rejects(open(change(b=>{b.rules.hz=30},true)),/非同版同局/)
  await assert.rejects(open(change(b=>{b.rules.config.target=7},true)),/非同版同局/)
})
test('拒绝缺步、非法掩码、重复段、附带分数、过长包和摘要不一致',async()=>{
  const bad=[
    [b=>b.runs.pop(),/缺步/],[b=>b.runs[0][0]=1,/未知按键/],
    [b=>b.runs[1][0]=0,/重复/],[b=>b.runs[1][1]=99999999,/长度/],
    [b=>b.score=3,/包结构/],[b=>b.show=0,/范围/],[b=>b.cut=7200,/范围/]
  ]
  for(const [edit,re] of bad)await assert.rejects(open(change(edit,true)),re)
  await assert.rejects(open(first.slice(0,-1)),/JSON/)
  await assert.rejects(open(' '.repeat(65537)),/包长度/)
  await assert.rejects(open(change(b=>b.show=20)),/摘要不符/)
  await assert.rejects(open(change(b=>b.state='f'.repeat(64),true)),/重演观测/)
})
test('不接受已结束的切点，零长度或稀疏采样',async()=>{
  for(const x of [[],Array(3),[NaN],[true],[32],['0'],[1.5]])
    await assert.rejects(packCut(createScene,p.rule,x))
  await assert.rejects(packCut(createScene,p.rule,[...p.history,0]),/已结算/)
  await assert.rejects(packCut(createScene,p.rule,p.history,{show:301}),/剪段范围/)
})
test('单击模式接手时持续按住不会多出一次按下沿',async()=>{
  const c=rules({...base,pattern:'pulse'},revision,A)
  const g=createScene(c.config),n=g.snapshot().next.start
  g.dispose()
  const file=await packCut(createScene,c,[...Array(n-1).fill(0),A])
  const s=await openCut(createScene,c,file)
  assert.ok(s.arm(A));assert.equal(s.sample(A).snapshot.attempts,1)
  s.sample(0);assert.equal(s.sample(A).snapshot.attempts,2)
  s.close()
})
test('3 手感 × 3 难度 × 3 种子，27 个输入对照的同局重算',async()=>{
  const rows=await matrix()
  assert.equal(rows.length,27)
  assert.equal(rows.filter(r=>r.deliberate[1][2]==='perfect').length,3)
  for(const r of rows){
    assert.deepEqual(r.zeroDefault,['lost','won'])
    assert.equal(r.heldForever,'over')
    assert.deepEqual(r.paused,[[r.cut,'playing'],[r.cut+1,'playing']])
    assert.deepEqual(r.deliberate.map(x=>x[1]),['lost','won','won','won','lost'])
    const tight={weight:3,snap:2,flow:3}[r.feel]
    const grade=t=>Math.abs(t-r.end)<=tight?'perfect':'good'
    assert.deepEqual(r.deliberate.map(x=>x[2]),['short',grade(r.lo),'perfect',grade(r.hi),'over'])
  }
})
test('演示覆盖可操作范围的每一步，与原组件结算一致',async()=>{
  const {file,demo}=await lab()
  assert.equal(file,first)
  assert.equal(demo.answers.length,14)
  assert.equal(demo.answers.filter(x=>x.status==='won').length,12)
  assert.equal(demo.answers.filter(x=>x.last==='perfect').length,7)
})
