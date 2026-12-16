import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
import {defaults,tap,take,coverage,alternatives,confirmationTrace} from './matrix.mjs'

const config=options=>({...defaults,...options})
const scene=options=>createScene(config(options))
const hold=(g,n,keys={})=>{for(let i=0;i<n;i++)g.step(1/60,keys)}
const pick=(g,actor)=>take(g,g.snapshot().options.findIndex(o=>o.actor===actor))
const solved=s=>s.options.findIndex(o=>{
  const mark=s.clue.pairs.find(p=>p.object===o.object).mark
  const literal=s.clue.negative?mark!==s.clue.mark:mark===s.clue.mark
  return s.clue.reversed?!literal:literal
})

test('只接受合同内的配置，公开快照无法反写库存、选项或印记',()=>{
  for(const entry of [{engine:'drive'},{seed:0},{seed:2.5},{seed:10000},{seed:'42'},
    {target:4},{pattern:'story'},{difficulty:'expert'},{world:'other'},{feel:'drift'}]){
    assert.throws(()=>scene(entry),TypeError)
  }
  assert.throws(()=>createScene(),TypeError)
  const g=scene({pattern:'switch'}),start=g.snapshot(),copy=g.snapshot()
  copy.options[0].label='篡改'
  copy.stock.fox=99;copy.people.pop();copy.clue.pairs[1].mark='改'
  for(const dt of [0,-1,NaN,Infinity])g.step(dt,{action:true})
  assert.deepEqual(g.snapshot(),start)
  tap(g,0)
  const preview=g.snapshot()
  preview.memory.item='改'
  assert.notEqual(g.snapshot().memory.item,'改')
})

test('读信不扣费，长按或方向互抵不重复确认，一次动作不能直接计分',()=>{
  const g=scene(),start=g.snapshot()
  hold(g,3600)
  assert.equal(g.snapshot().serial,0)
  hold(g,30,{left:true,right:true})
  assert.equal(g.snapshot().selected,0)
  hold(g,900,{action:true,right:true})
  const p=g.snapshot()
  assert.equal(p.phase,'reply')
  assert.equal(p.score,0)
  assert.equal(p.serial,1)
  assert.deepEqual(p.committed,start.stock)
  hold(g,240)
  assert.equal(g.snapshot().serial,1)
  hold(g,200,{action:true})
  assert.equal(g.snapshot().score,1)
  assert.equal(g.snapshot().history.length,1)
  assert.deepEqual(g.snapshot().committed,p.stock)
})

test('改口撤回整份后果，不复制资源或首封记忆。改口用完再按左不会自动继续',()=>{
  const g=scene({pattern:'pulse'}),initial=g.snapshot()
  tap(g,0)
  assert.notDeepEqual(g.snapshot().stock,initial.stock)
  tap(g,0)
  const undo=g.snapshot()
  assert.equal(undo.phase,'choice')
  assert.equal(undo.revisions,0)
  assert.equal(undo.selected,1)
  assert.equal(undo.memory,null)
  assert.deepEqual(undo.stock,initial.stock)
  assert.deepEqual(undo.history,[])
  tap(g,1)
  const proposal=g.snapshot()
  tap(g,0)
  assert.equal(g.snapshot().phase,'reply')
  assert.equal(g.snapshot().serial,proposal.serial)
  tap(g,1)
  assert.deepEqual(g.snapshot().stock,proposal.stock)
  assert.equal(g.snapshot().memory.actor,initial.options[1].actor)
})

test('三种手感实际到位帧不同，途中反向有减速，快速方向加确认提交新方向',()=>{
  for(const [feel,frames,brake] of [['snap',1,0],['flow',6,2],['weight',12,5]]){
    const g=scene({feel})
    hold(g,1,{right:true})
    const p=g.snapshot()
    assert.equal(p.settling,frames-1)
    assert.equal(p.selectionPosition===1,feel==='snap')
    hold(g,1,{left:true})
    assert.equal(g.snapshot().settling,frames-1+brake)
    hold(g,30)
    assert.equal(g.snapshot().selectionPosition,0)
    tap(g,1)
    assert.equal(g.snapshot().actor,p.options[1].actor)
  }
})

test('同舟线可以透支油或耗尽信任。结局先读后确认，失败终局冻结，再次开局恢复原样',()=>{
  for(const cause of ['dry','people']){
    let witnessed=false
    for(let seed=1;seed<=24&&!witnessed;seed++){
      const g=scene({target:3,seed}),start=g.snapshot()
      for(let i=0;i<3;i++){
        const s=g.snapshot()
        const index=s.options.findIndex(o=>cause==='dry'?o.delta.oil<0:o.delta.oil>0)
        tap(g,index)
        const before=g.snapshot()
        assert.equal(before.status,'playing')
        assert.equal(before.score,i)
        tap(g,1)
        const after=g.snapshot()
        if(after.status==='lost'){
          assert.equal(before.ending.won,false)
          assert.equal(after.score,i)
          assert.ok(cause==='dry'?after.ending.id==='dry':after.ending.id.endsWith('-left'))
          hold(g,120,{right:true,action:true})
          assert.deepEqual(g.snapshot(),after)
          g.reset()
          assert.deepEqual(g.snapshot(),start)
          witnessed=true
          break
        }
      }
    }
    assert.equal(witnessed,true)
  }
})

test('冒险线同样的库存与关系，首站赠礼不同，末段交付花费对调',()=>{
  const states=[]
  for(let actor=0;actor<=1;actor++){
    const g=scene({pattern:'pulse',target:3})
    pick(g,actor);pick(g,1-actor)
    const s=g.snapshot()
    states.push(s)
    assert.ok(s.context.includes(s.memory.item))
    assert.equal(s.memory.actor,actor)
    const [helped]=s.options.filter(o=>o.aided)
    assert.equal(helped.actor,actor)
    assert.equal(helped.delta.oil+helped.delta.rope,-2)
    const other=s.options.find(o=>!o.aided)
    assert.equal(other.delta.oil+other.delta.rope,-3)
    pick(g,actor)
    assert.equal(g.snapshot().ending.id,actor?'bridge':'beacon')
  }
  assert.deepEqual(states[0].stock,states[1].stock)
  assert.notEqual(states[0].memory.item,states[1].memory.item)
  const trained=scene({pattern:'pulse',target:7,difficulty:'easy'})
  for(const actor of [0,0,1])pick(trained,actor)
  assert.equal(trained.snapshot().options.find(o=>o.actor===0).delta.rope,3)
})

test('推理的反向纸条改变答案。首封改选会改变同一对收件箱的最终解法',()=>{
  const final=[]
  for(const wrong of [0,1]){
    const g=scene({pattern:'switch',target:3})
    take(g,solved(g.snapshot())^wrong)
    const second=g.snapshot()
    assert.equal(second.clue.reversed,true)
    assert.equal(second.stock.oil,1-wrong)
    take(g,solved(second))
    const last=g.snapshot()
    assert.equal(last.clue.mark,last.memory.item)
    final.push(last)
    take(g,solved(last))
    const end=g.snapshot()
    assert.equal(end.clues,3-wrong)
    assert.equal(end.ending.id==='late',Boolean(wrong))
  }
  assert.deepEqual(final[0].clue.pairs,final[1].clue.pairs)
  assert.notEqual(solved(final[0]),solved(final[1]))
})

test('难度改变线索的代价，困难能从即将失败的选择改口',()=>{
  for(const difficulty of ['easy','normal','hard']){
    const g=scene({pattern:'switch',difficulty})
    const index=solved(g.snapshot())
    tap(g,1-index)
    assert.equal(g.snapshot().verdict,false)
    assert.equal(g.snapshot().stock.oil,{easy:1,normal:0,hard:-1}[difficulty])
    assert.equal(g.snapshot().ending?.won===false,difficulty==='hard')
    tap(g,0)
    take(g,index)
    assert.equal(g.snapshot().score,1)
    assert.equal(g.snapshot().clues,1)
  }
})

test('种子改变线索与顺序，不随显示者改变。换景保留物资规则',()=>{
  const states=[1,2,3,4,9999].map(seed=>scene({pattern:'switch',seed}).snapshot())
  assert.ok(new Set(states.map(s=>s.context+s.prompt)).size>1)
  const scenes=['alpine','ink','dusk','neon'].map(world=>scene({world}).snapshot())
  assert.equal(new Set(scenes.map(s=>s.prompt)).size,4)
  for(const s of scenes)assert.deepEqual(s.options,scenes[0].options)
})

test('仅用公开字段的驱动器对 324 组配置获胜，重开后原样复播',()=>{
  assert.equal(typeof makeDriver(defaults),'function')
  assert.equal(coverage().replayed,324)
})

test('十个种子与 27 种路线、目标及难度组合均有成败路径，合计可达十二个结局',()=>{
  const report=alternatives()
  assert.equal(report.inputSequences,15120)
  assert.equal(report.endings.length,12)
})

test('同一串按键会在不同逻辑步预览、入账，三种手感仍保留同一角色与收支',()=>{
  const timing=confirmationTrace()
  assert.deepEqual(timing.map(r=>r.events.map(e=>e.frame)),[[1,18],[5,22],[11,28]])
  for(const {events} of timing){
    assert.deepEqual(events.map(e=>e.phase),['reply','choice'])
    assert.deepEqual(events.map(e=>e.score),[0,1])
    assert.equal(events[0].actor,timing[0].events[0].actor)
    assert.deepEqual(events[1].committed,timing[0].events[1].committed)
  }
})

test('缓冲内重复按下只确认一项。截止帧换方向会取消，不能悄悄提交另一人',()=>{
  for(const feel of ['flow','weight']){
    const g=scene({feel})
    const initial=g.snapshot()
    hold(g,1,{right:true,action:true})
    assert.equal(g.snapshot().pendingSelection,1)
    hold(g,1)
    hold(g,1,{action:true})
    hold(g,25)
    const stage=g.snapshot()
    assert.equal(stage.serial,1)
    assert.equal(stage.score,0)
    assert.equal(stage.actor,initial.options[1].actor)
    hold(g,1,{action:true})
    hold(g,stage.confirmWindow-1)
    assert.equal(g.snapshot().confirmTicks,1)
    hold(g,1,{left:true,action:true})
    hold(g,14)
    const cancelled=g.snapshot()
    assert.ok(cancelled.cancelled&&!cancelled.confirming)
    assert.equal(cancelled.score,0)
    assert.deepEqual(cancelled.committed,initial.stock)
    assert.equal(cancelled.revisions,initial.revisions)
    tap(g,0)
    assert.equal(g.snapshot().phase,'choice')
    tap(g,0)
    assert.equal(g.snapshot().actor,initial.options[0].actor)
    g.reset()
    hold(g,1,{action:true})
    g.reset()
    hold(g,12)
    assert.equal(g.snapshot().serial,0)
  }
})
