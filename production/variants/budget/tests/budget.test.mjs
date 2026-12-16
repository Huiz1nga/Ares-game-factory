import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {budgetFor,wrapBudget} from '../index.mjs'
import {at,kinds,run,create,raw,mask,dt,btns} from './run.mjs'
const tapes=JSON.parse(await readFile(new URL('../evidence/tapes.json',import.meta.url),'utf8'))
function manual(c){
  const g=create(c)
  const s=()=>g.snapshot()
  const hold=(key,n=1)=>{
    for(let i=0;i<n;i++)g.step(dt,key?{[key]:true}:{})
    return s()
  }
  const press=key=>{hold(key);return hold('',20)}
  return {s,hold,press,g}
}
test('独立闭包、普通模式同实例、无预算目标拒绝误启用',async()=>{
  const src=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/\b(import|document|fetch|eval|window)\b/)
  const cast=src.replaceAll('export function','function')+';export default wrapBudget'
  const copy=(await import('data:text/javascript;base64,'+Buffer.from(cast).toString('base64'))).default
  for(const engine of kinds){
    const c=Object.freeze(at(engine)),same={}
    assert.equal(wrapBudget(v=>{assert.equal(v,c);return same})(c),same)
    assert.equal(wrapBudget(()=>same)({...c,challenge:'decision'}),same)
    assert.deepEqual(copy(raw[engine])({...c,challenge:'budget'}).snapshot(),create(c).snapshot())
    for(const target of [3,5,7])assert.ok(budgetFor({...c,target}))
  }
  for(const c of [undefined,{},at('workshop',{pattern:'sweep'}),at('dispatch',{target:4}),at('settle',{target:'5'})]){
    assert.equal(budgetFor(c),null)
    assert.throws(()=>wrapBudget(()=>({}))({...c,challenge:'budget'}))
  }
})
test('预算与快照均为副本，外部更改、反复读取和改配置不能重写欠账',()=>{
  const c={...at('workshop'),challenge:'budget',limit:999,spent:-9}
  const g=wrapBudget(raw.workshop)(c)
  const before=g.snapshot()
  c.target=7;c.challenge=null
  const a=g.snapshot()
  a.goal.complete=true;a.budget.spent=-5;a.budget.counts.press=-4;a.budget.next.label='--'
  assert.deepEqual(g.snapshot(),before)
  assert.equal(g.snapshot().budget.limit,14)
})
test('开机按实际锅数，误按无料、移动、按住、出两杯均不重复收费',()=>{
  const m=manual(at('workshop'))
  m.press('right')
  let s=m.hold('action',90)
  assert.equal(s.event,'blocked');assert.equal(s.budget.spent,0)
  m.press('left');m.press('action');m.press('right')
  assert.equal(m.s().budget.next.cost,2)
  s=m.hold('action',100)
  assert.equal(s.budget.spent,2)
  let doubles=0
  const {s:end}=run(at('workshop'),'save',(a,b)=>{
    if(b.produced===a.produced+2){
      assert.equal(b.budget.spent-a.budget.spent,2);doubles++
    }
  })
  assert.equal(doubles,2);assert.equal(end.budget.spent,12)
})
test('末单即时超支能抓到，原比分保留。超支后可继续，只有重开才清账',()=>{
  const {s}=run(at('workshop'),'loose')
  assert.equal(s.budget.firstOver.tick,s.budget.tick)
  assert.equal(s.budget.firstOver.code,'deliver')
  assert.equal(s.status,'lost');assert.equal(s.score,s.target);assert.equal(s.budget.baseStatus,'won')
  const g=create(at('settle')),first=g.snapshot()
  let beyond=false
  for(const [k,n] of tapes.settle.original.tape)for(let i=0;i<n;i++){
    g.step(dt,btns[k])
    const a=g.snapshot()
    if(a.budget.over&&a.status==='playing')beyond=true
  }
  assert.ok(beyond)
  const end=g.snapshot()
  g.step(dt,btns[31]);assert.deepEqual(g.snapshot(),end)
  g.reset();assert.deepEqual(g.snapshot(),first)
})
test('后补公园不追溯，改建按新建筑计费，拆除退材料不退格，多次取消免费',()=>{
  const c=at('settle'),m=manual(c),p=m.press,s=m.s
  p('action');p('left');p('action');p('left')
  assert.equal(s().budget.spent,0)
  function build(kind){
    p('action')
    for(let i=0;i<4&&s().options[s().tool]!==kind;i++)p('down')
    assert.equal(s().preview.kind,kind)
    const cost=s().budget.next.cost,old=s().budget.spent
    p('action')
    assert.equal(s().budget.spent-old,cost)
    return cost
  }
  assert.equal(build('home'),3)
  p('right');assert.equal(build('park'),1)
  assert.equal(s().budget.spent,4)
  p('left');assert.equal(build('water'),1)
  assert.equal(build('home'),1)
  const funds=s().money
  assert.equal(build('remove'),1)
  assert.ok(s().money>funds);assert.equal(s().budget.spent,7)
})
test('相同建设落点只改变次序，原局都可住满，但账本不同',()=>{
  const a=run(at('settle'),'save').s,b=run(at('settle'),'loose').s
  assert.deepEqual(a.tiles,b.tiles);assert.equal(a.score,b.score)
  assert.equal(a.budget.spent,6);assert.equal(b.budget.spent,12)
})
test('调度只计实际发出的排队指令。空召回免费，返航不退格，按钮抢按后不漏算',()=>{
  const m=manual(at('dispatch',{feel:'weight'}))
  m.press('up');assert.equal(m.s().budget.spent,0)
  m.g.step(dt,{left:true,action:true})
  assert.equal(m.s().pending,'send');assert.equal(m.s().budget.spent,0)
  m.hold('');m.hold('action');m.hold('');m.hold('action')
  const s=m.hold('',20)
  assert.equal(s.dispatches,2);assert.equal(s.budget.spent,2)
  assert.equal(m.press('up').budget.spent,3);assert.equal(m.hold('',120).budget.spent,3)
  assert.equal(m.press('action').budget.spent,4)
  m.g.reset();assert.equal(m.s().pending,'');assert.equal(m.s().budget.spent,0)
})
test('静置和按住无进展。机械往返可完成原局，但超出预算',()=>{
  for(const engine of kinds)for(const loop of [()=>0,()=>16,t=>t%30===0?2:t%30===15?16:0]){
    const g=create(at(engine,{target:3}))
    for(let t=0;t<7200;t++)g.step(dt,btns[loop(t)])
    const s=g.snapshot()
    assert.equal(s.status,'lost');assert.ok(!s.goal.complete)
    if(engine==='workshop'&&loop(0)===2){
      assert.equal(s.budget.baseStatus,'won');assert.equal(s.score,3)
      assert.equal(s.budget.spent,10);assert.equal(s.budget.limit,8)
    }else assert.equal(s.budget.baseStatus,'lost')
  }
})
test('9 段原速按键录像逐一恢复终局、每次计费时刻与首次超支',()=>{
  for(const engine of kinds)for(const style of ['original','save','loose']){
    const row=tapes[engine][style],g=create(tapes[engine].c),ledger=[]
    let last=0
    for(const [k,n] of row.tape)for(let i=0;i<n;i++){
      assert.equal(mask(btns[k]),k)
      g.step(dt,btns[k])
      const s=g.snapshot()
      if(s.budget.spent!==last){ledger.push({...s.budget.last,score:s.score});last=s.budget.spent}
    }
    assert.deepEqual(ledger,row.ledger)
    assert.equal(createHash('sha256').update(JSON.stringify(g.snapshot())).digest('hex'),row.end)
  }
})
