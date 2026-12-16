import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createScene,configFor,entries,scenes} from './scenes.mjs'
import {checkExport,challengeFor,makeDriver,apply,record,verifyTape,duration,fromRuns,toMask} from './index.mjs'
const json=file=>JSON.parse(readFileSync(new URL(file+'.json',import.meta.url)))
const matrix=json('matrix'),tapes=json('tapes'),pressure=json('pressure'),supplement=json('counterexamples'),pairs=json('pairs')
function raw(c){
  const {challenge,...base}=c
  return scenes[c.engine](base)
}
test('公开来源与本轮记录一致，五个分支够用且无默认挑战',()=>{
  for(const [key,digest] of Object.entries(matrix.source)){
    const data=readFileSync(new URL('../../../production/'+key+'/index.mjs',import.meta.url))
    assert.equal(createHash('sha256').update(data).digest('hex'),digest,key)
  }
  for(const pair of entries){
    const {challenge,...c}=configFor(pair)
    assert.equal(challengeFor(c),challenge)
    assert.deepEqual(createScene(c).snapshot(),raw(c).snapshot())
    assert.throws(()=>createScene({...c,challenge:'decision'}))
  }
  assert.equal(challengeFor({engine:'story',pattern:'pulse'}),null)
  assert.throws(()=>makeDriver({engine:'story',pattern:'pulse'}))
})
for(const pair of entries)test(pair+' 正例、失败、被拒、恢复和重开',()=>{
  const suite=tapes[pair]
  for(const [label,t] of Object.entries(suite)){
    const answer=checkExport({createScene},t)
    assert.equal(answer.matched,true)
    assert.equal(answer.won,t.result.status==='won')
    if(label==='clear'){
      assert.equal(answer.won,true)
      assert.deepEqual(record(createScene(t.config),t.config),t)
      assert.equal(t.result.score,t.config.target)
    }else if(label==='locked'){
      assert.equal(t.result.status,'playing')
      assert.equal(t.result.rejected,3)
      assert.equal(t.result.score,2)
      assert.equal(answer.won,false)
    }else if(label==='recovered'){
      assert.ok(t.result.rejected)
      assert.ok(answer.won)
    }else if(label==='overspent'){
      assert.equal(t.result.base,'won')
      assert.equal(t.result.status,'lost')
      assert.ok(t.result.over>0)
      assert.equal(apply(raw(t.config),t.runs).status,'won')
    }else if(label==='missed'){
      assert.equal(t.result.status,'lost')
      assert.equal(t.result.rejected,0)
    }
  }
})
test('同一布局住宅先建与公园先建有不同结算，原版都到目标',()=>{
  const c=configFor('settle.sweep',{target:7,difficulty:'hard',feel:'weight'})
  const a=createScene(c),b=createScene(c)
  const x=record(a,c),y=record(b,c,{mode:'slip'})
  assert.deepEqual(a.snapshot().tiles,b.snapshot().tiles)
  assert.equal(x.result.base,'won')
  assert.equal(y.result.base,'won')
  assert.equal(x.result.status,'won')
  assert.equal(y.result.status,'lost')
  assert.equal(y.result.spent-x.result.spent,2*x.result.counts.near)
})
test('换人补券前真实拒绝长按，原版无此拦截',()=>{
  for(const pair of entries.slice(3)){
    const t=tapes[pair].locked
    const a=createScene(t.config),b=raw(t.config),drive=fromRuns(t.runs)
    for(let i=0;i<t.ticks;i++){
      const key=drive(a.snapshot(),i)
      a.step(1/60,key);b.step(1/60,key)
      if(!a.snapshot().consequence.rejected)continue
      const at=a.snapshot()
      for(let n=0;n<90;n++)a.step(1/60,{action:true})
      const end=a.snapshot()
      assert.equal(end.consequence.rejected,1)
      assert.equal(end.score,at.score)
      assert.equal(end.consequence.ledger.length,2)
      assert.equal(end.consequence.balance,0)
      assert.notEqual(b.snapshot().phase,end.phase)
      break
    }
    assert.equal(a.snapshot().consequence.rejected,1)
  }
})
test('保留延迟、同伴困境、开场读规则超时，逐条比对原生失败',()=>{
  for(const t of [...Object.values(supplement),...Object.values(pairs.examples).filter(x=>x.format)]){
    const answer=checkExport(createScene,t)
    assert.equal(answer.won,false)
    if(!t.result.rejected){
      const plain=apply(raw(t.config),t.runs)
      assert.equal(plain.status,'lost')
      assert.equal(plain.score,t.result.score)
    }
  }
  assert.equal(pressure.story.clear.allSafeLocked||0,0)
  assert.equal(pressure.story.recover.noSafe,pressure.story.recover.lost)
  assert.ok(pressure.story.recover.noSafe>0)
})
test('损坏、超长、错配和关闭开关不能充当通关证据',()=>{
  for(const pair of entries){
    const t=tapes[pair].clear
    assert.throws(()=>checkExport(raw,t))
    assert.throws(()=>checkExport(createScene,{...t,runs:[[0,t.ticks]]}))
    assert.throws(()=>checkExport(createScene,{...t,marks:t.marks.slice(1)}))
    assert.throws(()=>checkExport(createScene,{...t,result:{...t.result,score:0}}))
    assert.throws(()=>checkExport(createScene,{...t,ticks:t.ticks+1,runs:[...t.runs,[0,1]]}))
    assert.throws(()=>verifyTape(createScene(t.config),{...t,hz:30}))
    assert.throws(()=>checkExport(c=>({...createScene(c),reset(){}}),t))
    assert.equal(duration(t.runs),t.ticks)
    const driver=fromRuns(t.runs)
    let at=0
    for(const [m,count] of t.runs){
      assert.equal(toMask(driver({status:'playing'},at)),m)
      assert.equal(toMask(driver({status:'playing'},at+count-1)),m)
      at+=count
    }
    assert.equal(toMask(driver({status:'playing'},at)),0)
  }
  for(const bad of [[[32,1]],[[2,0]],[[1,0.5]],[[0,18001]],[[2,1,0]],[[null,1]]])assert.throws(()=>duration(bad))
})
test('中途输入重开也能恢复身份、选择、计费和排队状态',()=>{
  for(const pair of entries){
    const c=configFor(pair,{feel:'weight',difficulty:'hard',target:7})
    const a=createScene(c),s=a.snapshot()
    a.step(1/60,{right:true,action:true})
    assert.notDeepEqual(a.snapshot(),s)
    a.reset()
    assert.deepEqual(a.snapshot(),s)
    const t=record(a,c)
    assert.equal(t.result.status,'won')
    a.reset()
    assert.ok(verifyTape(a,t).won)
  }
})
