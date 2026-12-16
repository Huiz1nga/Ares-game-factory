import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {samples,solve,draft} from './probe.mjs'
import {createScene as logic} from '../../../production/forge/logic/index.mjs'
import {createScene as jump} from '../../../production/forge/jump/index.mjs'
import {createScene as workshop} from '../../../production/forge/workshop/index.mjs'
import {createScene as deck} from '../../../production/forge/deck/index.mjs'
const reference=JSON.parse(readFileSync(new URL('./samples.json',import.meta.url),'utf8'))
const sha=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex')
function play(row,muted=false){
  const g=({logic,jump,workshop,deck})[row.config.engine](row.config)
  const frames=row.tape.split('.').map(Number)
  assert.equal(frames.length,row.steps)
  for(const n of frames){
    assert.ok(Number.isInteger(n)&&n>=0&&n<=31)
    g.step(1/60,muted?{}:{left:!!(n&1),right:!!(n&2),up:!!(n&4),down:!!(n&8),action:!!(n&16)})
  }
  return g.snapshot()
}

test('重新搜索生成输入，33 个局面与已保存结果逐项相同',()=>{
  const fresh=samples()
  assert.equal(fresh.length,33)
  assert.deepEqual(fresh,reference)
})

test('独立读取按键带，正常重放达成目标，同样时长空输入不能通关',()=>{
  for(const row of reference){
    const s=play(row)
    assert.equal(sha(s),row.snapshotSha256)
    assert.equal(s.status,'won')
    assert.equal(s.score,row.config.target)
    const idle=play(row,true)
    assert.notEqual(idle.status,'won')
    assert.notEqual(sha(idle),row.snapshotSha256)
  }
})

test('搜索上限耗尽与无解分开，改走新路线前先验证一步撤销',()=>{
  for(const row of reference.filter(r=>r.config.engine==='logic')){
    const {config}=row
    assert.deepEqual(solve(config,1),{status:'unfinished',attempts:1})
    const g=logic(config)
    const state=()=>{const {player,lit,boxes,remaining,score,closed}=g.snapshot();return {player,lit,boxes,remaining,score,closed}}
    const tap=k=>{g.step(1/60,{[k]:true});g.step(1/60,{})}
    const before=state()
    const open=g.snapshot().previews.filter(p=>!p.block)
    tap(open[0].key)
    assert.notDeepEqual(state(),before)
    tap('action')
    assert.deepEqual(state(),before)
    if(open.length>1){
      tap(open[1].key)
      assert.equal(state().player,open[1].to)
      assert.equal(state().remaining,before.remaining-1)
    }
  }
})

test('只换种子再改回，跳跃平台能还原，目标与操作条件不动',()=>{
  for(const {config} of reference.filter(r=>r.config.engine==='jump')){
    const a=jump(config).snapshot()
    const b=jump({...config,seed:config.seed%9999+1}).snapshot()
    assert.equal(b.target,a.target)
    assert.notDeepEqual(a.platforms,b.platforms)
    assert.deepEqual(jump(config).snapshot(),a)
  }
})

test('首个同升级点可分叉，换牌不扩容，加牌增加一张。另核半途扩建账目',()=>{
  const cards=reference.filter(r=>r.config.engine==='deck')
  for(let i=0;i<cards.length;i+=2){
    const a=cards[i],b=cards[i+1]
    assert.deepEqual(a.config,b.config)
    assert.equal(a.preChoice,b.preChoice)
    assert.notEqual(a.postChoice,b.postChoice)
    assert.equal(a.after,a.original)
    assert.equal(b.after,b.original+1)
  }
  for(const x of reference.filter(r=>r.config.engine==='workshop')){
    assert.equal(x.upgrade,x.config.pattern==='sweep'?5:0)
    assert.equal(x.endCoins,5+x.revenue-x.restock-x.upgrade)
  }
})

// 本地演练只校对内存清单，成功后才切换引用。不会调用部署或发布工具。
test('批次失败不能替换旧清单，拒绝漏项、同名、过期记录与空批次',()=>{
  const plan=reference.slice(0,3)
  function stage(active,proposed){
    if(proposed.length!==plan.length||new Set(proposed.map(p=>p.name)).size!==plan.length) return active
    for(let i=0;i<plan.length;i++){
      const p=proposed[i]
      if(!p.config || sha(p.config)!==sha(plan[i].config) || p.sha!==plan[i].snapshotSha256) return active
    }
    return proposed
  }
  const old=Object.freeze([{name:'original'}])
  const ok=plan.map(r=>({name:r.config.engine,config:r.config,sha:r.snapshotSha256}))
  for(const rows of [[],ok.slice(1),[ok[0],ok[0],ok[2]],[{},...ok.slice(1)],
    [{...ok[0],sha:'stale'},...ok.slice(1)]]){
    assert.equal(stage(old,rows),old)
  }
  assert.equal(stage(old,ok),ok)
  assert.equal(old[0].name,'original')
})

test('开启进阶后，三档难度都要同时做到加牌与替换。只完成基础分时保留明确失败原因',()=>{
  for(const difficulty of ['easy','normal','hard']){
    const config={engine:'deck',difficulty,seed:3812,feel:'flow',world:'ink',target:3,pattern:'switch',challenge:'decision'}
    for (const [add,mix] of [[false,false],[true,false],[false,true]]){
      const branch=draft(config,add,mix)
      assert.equal(branch.rules[0],'author-complete')
      assert.equal(branch.score,3)
      assert.equal(branch.goal.baseStatus,'won')
      assert.equal(branch.goal.complete,mix)
      assert.equal(branch.result,mix?'won':'lost')
    }
  }
})
