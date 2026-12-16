import test from 'node:test'
import assert from 'node:assert/strict'
import {all,extra,config,patterns,worlds,setup,center,frames,cell} from './scenes.mjs'
import {createGestures} from '../index.mjs'

const opening=(engine,s)=>engine==='settle'?0:engine==='quest'?1:s.previews.find(m=>!m.block).to
function inputAt(cfg,g,a,point,n=32){
  const before=g.snapshot()
  assert.equal(a.tap(...point,Object.freeze(before)),true,JSON.stringify([cfg,point]))
  assert.deepEqual(g.snapshot(),before)
  assert.equal(a.pending(),true)
  const {s,trace}=frames(g,a,n)
  assert.equal(a.pending(),false)
  assert.ok(trace.length>0&&trace.filter(([,key])=>key==='action').length<=1)
  return {s,keys:trace.map(([,key])=>key)}
}
test('11 类排队状态只读，空帧保留，发送末键后即结束，清空不再发键',()=>{
  for(const e of all)for(const p of patterns){
    const cfg=config(e,p),{a,g}=setup(cfg),s=g.snapshot()
    const pt=center(cfg,s,extra.includes(e)?opening(e,s):cell(cfg,s))
    assert.equal(a.pending(),false)
    for(const stop of ['clear','blank','release']){
      g.reset()
      assert.equal(a.tap(...pt,g.snapshot()),true)
      assert.equal(a.pending(),true)
      assert.equal(a.pending(),true)
      assert.equal(a.step(g.snapshot()),null)
      g.step(1/60,{})
      assert.equal(a.pending(),true)
      if(stop==='clear')a.clear()
      if(stop==='blank')assert.equal(a.tap(0,0,g.snapshot()),false)
      let sent=null
      for(let i=0;i<36&&a.pending();i++){
        sent=a.step(g.snapshot())
        g.step(1/60,sent||{})
      }
      assert.equal(!!sent,stop==='release')
      assert.equal(a.pending(),false)
      assert.equal(a.step(g.snapshot()),null)
    }
  }
  for(const e of ['aim','sport','unknown'])assert.equal(createGestures(config(e)),null)
})

test('3 类新玩法拒绝错模式、结束、时钟异常、失效选项与非操作区',()=>{
  for(const e of extra)for(const p of patterns){
    const cfg=config(e,p),{a,g}=setup(cfg),s=g.snapshot()
    const pt=center(cfg,s,opening(e,s))
    const bad={settle:[[815,253],[815,490],[176,189],[340,505]],logic:[[495,509],[360,508],[615,508]],
      quest:[[480,470],[220,338],[741,254],[247,395],[934,530]]}[e]
    for(const xy of [...bad,[-1,50],[NaN,300],[480,540],[959,539],[0,0]]){
      assert.equal(a.tap(...xy,s),false)
      assert.equal(a.pending(),false)
    }
    for(const problem of ['jump','freeze','serial','state','loss','reset']){
      g.reset()
      const start=g.snapshot()
      assert.ok(a.tap(...pt,start));assert.equal(a.step(start),null)
      g.step(1/60,{})
      if(problem==='jump')g.step(1/60,{})
      if(problem==='reset')g.reset()
      const next=problem==='freeze'?start:g.snapshot()
      if(problem==='loss')next.status='lost'
      if(problem==='serial')next.serial=(next.serial??0)+1
      if(problem==='state'){
        if(e==='quest')next.options.reverse()
        if(e==='logic')next.boxes.push(18)
        if(e==='settle')next.money--
      }
      assert.equal(a.step(next),null);assert.equal(a.pending(),false)
    }
    assert.equal(createGestures({...cfg,pattern:'bad'}),null)
    if(e==='quest')assert.equal(createGestures({...cfg,pattern:p==='pulse'?'switch':'pulse'}).tap(...pt,s),false)
  }
})

test('建造只在菜单确认，改建和拆除须先预览再点，取消不花材料',()=>{
  for(const pattern of patterns){
    const cfg=config('settle',pattern),{g,a}=setup(cfg)
    const here=(...xy)=>inputAt(cfg,g,a,xy)
    const before=g.snapshot()
    for(const c of before.cells.filter(v=>v.kind==='rock'))assert.equal(a.tap(...center(cfg,before,c.id),before),false)
    assert.equal(here(122,189).s.event,'open')
    const menu=g.snapshot()
    assert.equal(a.tap(122,189,menu),false)
    assert.equal(a.tap(815,293,menu),false)
    assert.equal(a.tap(740,491,menu),false)
    assert.equal(a.tap(815,333,{...menu,money:0}),false)
    assert.equal(here(817,490).s.event,'cancel')
    assert.equal(g.snapshot().money,before.money)
    here(122,189)
    const built=here(815,333)
    assert.equal(built.s.placed,1)
    assert.equal(built.s.tiles[0],menu.options[1])
    assert.deepEqual(built.keys,['down','action'])
    here(122,189)
    const preview=here(815,242)
    assert.deepEqual(preview.keys,['up'])
    assert.equal(preview.s.replaced,0)
    assert.equal(preview.s.money,built.s.money)
    assert.equal(preview.s.preview.kind,menu.options[0])
    assert.equal(here(815,242).s.replaced,1)
    here(122,189)
    const remove=here(815,425)
    assert.deepEqual(remove.keys,['up'])
    assert.equal(remove.s.preview.kind,'remove')
    assert.equal(remove.s.removed,0)
    assert.equal(here(878,490).s.event,'cancel')
    here(122,189);here(815,425)
    const gone=here(815,425)
    assert.equal(gone.s.removed,1)
    assert.equal(gone.s.tiles[0],'empty')
    assert.equal(gone.s.money,before.money)
  }
})

test('建造途中可换地点或中止，菜单改价、串位、跳过选择均中止',()=>{
  const cfg=config('settle','pulse',{feel:'weight'}),{g,a}=setup(cfg)
  assert.ok(a.tap(122,189,g.snapshot()))
  const midway=frames(g,a,6)
  assert.ok(a.pending()&&midway.s.move>0&&!midway.s.pending)
  a.clear()
  assert.equal(frames(g,a,28).s.serial,0)
  assert.ok(a.tap(338,296,g.snapshot()))
  frames(g,a,3)
  const arrive=inputAt(cfg,g,a,[568,296]).s
  assert.equal(arrive.cursor,9);assert.equal(arrive.mode,'choose')
  for(const change of ['cost','serial','cursor','legal','outside']){
    const price=g.snapshot(),goal=(price.tool+1)%3
    assert.ok(a.tap(815,252+81*goal,price))
    const r=frames(g,a,2)
    assert.equal(r.s.tool,goal);assert.ok(a.pending())
    const s=g.snapshot()
    if(change==='cost')s.costs[s.options[goal]]++
    if(change==='serial')s.serial--
    if(change==='cursor')s.cursor--
    if(change==='legal')s.preview.legal=false
    if(change==='outside')s.mode=s.phase='map'
    assert.equal(a.step(s),null);assert.equal(a.pending(),false)
    assert.equal(frames(g,a).s.placed,0)
  }
})

test('推箱、过桥、滑冰都只发一枚方向键，拒绝动画中点按，撤回不能长按重来',()=>{
  for(const [pattern,xy,id,k] of [['sweep',[644,284],24,'down'],['switch',[644,212],15,'left'],['pulse',[152,212],9,'left']]){
    const cfg=config('logic',pattern),{g,a}=setup(cfg),s=g.snapshot()
    assert.equal(a.tap(...center(cfg,s,s.player),s),false)
    if(pattern==='switch')assert.equal(a.tap(726,284,s),false)
    if(pattern==='pulse')assert.equal(a.tap(316,212,s),false)
    if(pattern==='sweep')assert.ok(a.tap(644,245,s)) // gold arrow on the seam
    assert.ok(a.tap(...xy,s))
    const m=frames(g,a,2)
    assert.deepEqual(m.trace,[[1,k]]);assert.equal(m.s.player,id)
    assert.equal(a.pending(),false)
    assert.ok(m.s.motionFrames>0)
    assert.equal(a.tap(475,508,m.s),false)
    if(pattern==='sweep')assert.equal(m.s.last.pushed,33)
    if(pattern==='pulse')assert.equal(m.s.last.tiles,5)
    frames(g,a,20)
    assert.equal(a.tap(672,508,g.snapshot()),false)
    assert.ok(a.tap(574,508,g.snapshot()))
    assert.equal(a.tap(596,508,g.snapshot()),false)
    const undo=inputAt(cfg,g,a,[472,509],65)
    assert.deepEqual(undo.keys,['action'])
    assert.equal(undo.s.turn,0);assert.equal(undo.s.player,s.player)
    assert.deepEqual(undo.s.boxes,s.boxes);assert.equal(undo.s.rewinds,1)
    assert.equal(a.tap(472,509,undo.s),false)
  }
})

test('远征拒绝锁定训练、跑跳和报告，换队箭头只切换一组，仍需玩家确认',()=>{
  const cfg=config('quest','switch'),{g,a}=setup(cfg)
  const train=setup(config('quest','pulse'))
  const locked=train.g.snapshot()
  locked.experience=0
  assert.equal(locked.options[0].kind,'train')
  assert.equal(train.a.tap(247,468,locked),false)
  const first=inputAt(cfg,g,a,[713,468],28)
  assert.equal(first.s.phase,'run')
  assert.deepEqual(first.s.active.map(v=>v.id),[0,2])
  assert.equal(a.tap(713,468,first.s),false)
  assert.equal(first.s.x,149);assert.equal(first.s.jumps,0)
  // Fixed manual inputs for just the first leg, outside the adapter.
  for(let i=0;i<350&&g.snapshot().phase==='run';i++)g.step(1/60,{right:true,action:i===44||i===103})
  const report=g.snapshot()
  assert.equal(report.phase,'report')
  assert.equal(a.tap(480,497,report),false)
  g.step(1/60,{action:true});g.step(1/60,{})
  const next=g.snapshot()
  assert.equal(next.phase,'recruit')
  const pair=inputAt(cfg,g,a,[247,468])
  assert.equal(pair.s.phase,'pair')
  assert.equal(a.tap(480,465,pair.s),false)
  const right=inputAt(cfg,g,a,[871,462])
  assert.deepEqual(right.keys,['right'])
  assert.equal(right.s.selected,(pair.s.selected+1)%pair.s.options.length)
  const left=inputAt(cfg,g,a,[89,462])
  assert.deepEqual(left.keys,['left']);assert.equal(left.s.selected,pair.s.selected)
  assert.equal(left.s.phase,'pair')
})
