import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as api from '../index.mjs'
import {names,examples,config,setup,cell,center,frames} from './scenes.mjs'

function on(cfg){
  const {g,a}=setup(cfg)
  const snap=()=>g.snapshot()
  const start=i=>a.tap(...center(cfg,snap(),i),snap())
  const click=(i,n=42)=>{
    assert.equal(start(i),true,JSON.stringify([cfg,i]))
    return frames(g,a,n)
  }
  const key=k=>{
    a.clear();g.step(1/60,{[k]:true});g.step(1/60,{})
    return snap()
  }
  return {a,g,start,click,key,snap}
}
function freeze(s){
  if(s&&typeof s==='object'){
    Object.freeze(s)
    for(const v of Object.values(s))freeze(v)
  }
  return s
}
const confirms=trace=>trace.filter(x=>x[1]==='action').length

test('无运行时依赖，未知玩法不启用；未点按时无输入，快照只读',()=>{
  assert.deepEqual(Object.keys(api),['createGestures'])
  assert.doesNotMatch(readFileSync(new URL('../index.mjs',import.meta.url),'utf8'),/\b(import|document|window|fetch|eval|Math\.random|createScene|makeDriver)\b/)
  for(const v of [null,{},config('drive'),config('merge','other'),config('aim'),config('pulse')])
    assert.equal(api.createGestures(v),null)
  for(const cfg of examples){
    const {g,a}=setup(cfg)
    const s=freeze(g.snapshot())
    assert.equal(a.step(s),null)
    assert.equal(a.tap(...center(cfg,s,cell(cfg,s)),s),true)
    assert.equal(a.step(s),null)
    g.step(1/60,{})
    const input=a.step(freeze(g.snapshot()))
    assert.ok(input);assert.equal(Object.keys(input).length,1)
    assert.equal(s.time,0)
    a.clear();assert.equal(a.step(g.snapshot()),null)
  }
})

test('拒绝空白、装饰、间隙、越界、坏坐标和已结束的局面',()=>{
  const gaps={workshop:[246,394],idle:[248,468],story:[480,471],deck:[340,335],
    collect:[480,474],merge:[316,125],circuit:[480,505],tactics:[480,501]}
  for(const cfg of examples){
    const {g,a}=setup(cfg),s=g.snapshot()
    for(const [x,y] of [gaps[cfg.engine],[0,0],[959,539],[-1,200],[960,540],[NaN,45],[24,Infinity],['400',420]]){
      assert.equal(a.tap(x,y,s),false,JSON.stringify([cfg.engine,x,y]))
      assert.equal(a.step(s),null)
    }
    const pt=center(cfg,s,cell(cfg,s))
    for(const stale of [null,{}, {...s,pending:true},{...s,status:'won'},{...s,status:'lost'}])
      assert.equal(a.tap(...pt,stale),false)
  }
})

test('每个新点击只保留自己的目标；空白、clear、外部改向、跳帧和停帧均中断',()=>{
  for(const stop of ['clear','blank','direction','skip','freeze','reset','replace']){
    const cfg=config('merge','sweep')
    const {a,g,start,snap}=on(cfg)
    const initial=snap(),dest=initial.cursor<15?29:0
    assert.equal(start(dest),true)
    const moving=frames(g,a,2)
    assert.equal(moving.trace.length,1)
    assert.notEqual(moving.s.cursor,dest)
    if(stop==='clear')a.clear()
    if(stop==='blank')assert.equal(a.tap(1,1,snap()),false)
    if(stop==='skip')frames(g,null,3)
    if(stop==='direction'){
      const s=snap()
      g.step(1/60,s.y>0?{up:true}:{down:true})
    }
    if(stop==='freeze'){a.step(snap());a.step(snap())}
    if(stop==='reset')g.reset()
    if(stop==='replace'){
      assert.equal(start(15),true)
      assert.equal(start(22),true)
    }
    const {trace,s}=frames(g,a,48)
    assert.equal(confirms(trace),stop==='replace'?1:0,stop)
    assert.deepEqual(s.selection,stop==='replace'?[22]:[],stop)
    assert.equal(s.moves,0)
  }
})

test('交易、页码、卡面或盘面在途中改变，之前点击不会转交确认',()=>{
  const alter={
    workshop:s=>{s.order.premium=!s.order.premium},
    idle:s=>{s.forgeCost++},
    deck:s=>{s.hand[2].id++},
    story:s=>{s.options[1].label+='（新）'},
    collect:s=>{s.turn++},
    circuit:s=>{s.tiles[0].ports^=2},
    tactics:s=>{s.legal=[]},
    merge:s=>{s.board[0]=99}
  }
  for(const cfg of examples){
    const {a,g,start,snap}=on(cfg)
    assert.ok(start(cell(cfg,snap())))
    frames(g,a,1)
    const changed=snap()
    if(cfg.engine==='idle'&&cfg.pattern==='pulse')changed.charge++
    else alter[cfg.engine](changed)
    assert.equal(a.step(changed),null,cfg.engine)
    assert.deepEqual(frames(g,a,45).trace,[])
  }
})

test('等待工位到位才确认，途中可撤；报价与优先级只随玩家原有按键改变',()=>{
  const cfg=config('workshop','switch',{feel:'weight'})
  const {a,g,start,snap,key,click}=on(cfg)
  assert.equal(start(2),false)
  assert.equal(click(0).s.event,'bought')
  assert.ok(start(1))
  frames(g,a,6)
  assert.ok(snap().move>0);assert.equal(snap().pending,false)
  a.clear()
  assert.equal(frames(g,a,60).s.serial,1)
  assert.equal(click(1).s.event,'made')
  key('up');assert.equal(snap().order.premium,true)
  const sale=click(2)
  assert.equal(sale.s.serial,3)
  assert.ok(!sale.trace.some(t=>t[1]==='down'||t[1]==='up'))
  const idle=on(config('idle','switch'))
  idle.key('up')
  assert.equal(idle.click(1).s.power,1)
})

test('放置被动入库不打断无关的升级；交易跨过实际改价时刻取消，连点蓄力需两次真实按下',()=>{
  const one=on(config('idle','sweep'))
  one.click(1)
  frames(one.g,null,195)
  assert.equal(one.click(0).s.event,'quarry')
  const sale=on(config('idle','switch'))
  frames(sale.g,null,475)
  const old=sale.snap()
  assert.ok(old.available[2]&&old.nextPriceIn<.1)
  const res=sale.click(2)
  assert.notEqual(old.price,res.s.price)
  assert.equal(res.s.sold,0);assert.equal(confirms(res.trace),0)
  const tap=on(config('idle','pulse'))
  assert.equal(tap.click(0,2).s.charge,1)
  assert.equal(tap.click(0,2).s.charge,2)
  assert.equal(frames(tap.g,tap.a,60).s.charge,2)
})

test('剧情点选、查看后果和改口分开，不自动继续，确认中拒绝新点按',()=>{
  const flow=on(config('story','sweep',{feel:'weight',difficulty:'easy'}))
  const reply=flow.click(1,14).s
  assert.equal(reply.confirming,true)
  assert.equal(flow.start(0),false)
  const page=frames(flow.g,flow.a,64).s
  assert.equal(page.phase,'reply');assert.equal(page.score,0)
  assert.equal(page.serial,1);assert.equal(page.history.length,0)
  const back=flow.click(0).s
  assert.equal(back.phase,'choice');assert.equal(back.revisions,page.revisions-1)
  assert.equal(back.serial,2);assert.equal(back.history.length,0)
  const slow=on(config('story','switch',{feel:'weight'}))
  slow.click(1,15);slow.key('left')
  assert.equal(frames(slow.g,slow.a,20).s.serial,0)
})

test('牌面点击尊重回收或加牌选择，拒绝锁定卡；选牌和升级页需两次不同操作',()=>{
  const recycle=on(config('deck','pulse'))
  recycle.key('down')
  assert.equal(recycle.click(0).s.event,'recycle')
  assert.equal(recycle.start(0),false)
  const hand=on(config('deck','switch'))
  for(const id of [0,1,2,0])hand.click(id)
  assert.equal(hand.snap().phase,'draft')
  assert.equal(frames(hand.g,hand.a,120).s.additions,0)
  hand.key('down')
  const addition=hand.click(2).s
  assert.equal(addition.additions,1);assert.equal(addition.phase,'play')
  assert.equal(addition.plays,4)
})

test('收集拒绝未开放行、底牌与已归位物，摆件可原位放回，错误选择仍由引擎判定',()=>{
  const pairs=on(config('collect','pulse',{difficulty:'hard',target:7}))
  assert.equal(pairs.start(0),false)
  const id=pairs.snap().available[0]
  assert.equal(pairs.click(id).s.selected,id)
  assert.equal(pairs.click(id).s.event,'release')
  const sorted=on(config('collect','switch'))
  assert.equal(sorted.a.tap(480,389,sorted.snap()),false)
  const ok=sorted.snap().board.findIndex((v,i)=>!sorted.snap().available.includes(i))
  if(ok>=0)assert.equal(sorted.start(ok),false)
  const cfg=config('collect','sweep')
  const room=on(cfg),place=cell(cfg,room.snap())
  assert.equal(room.start(room.snap().request.at),false)
  assert.equal(room.click(place).s.event,'place')
  assert.equal(room.click(place).s.event,'lift')
  assert.equal(room.click(place).s.event,'release')
  const far=room.snap().available.find(i=>Math.abs(i%7-room.snap().request.at%7)>1)
  assert.equal(room.click(far).s.event,'miss')
})

test('合并关只能点相邻格，连线一次只扩展一步，回退与确认均需显式操作',()=>{
  const grow=on(config('merge','switch'))
  grow.click(0)
  assert.equal(grow.start(29),false)
  assert.deepEqual(grow.click(0).s.selection,[])
  const route=on(config('merge','pulse',{seed:907,target:7,difficulty:'hard'}))
  assert.deepEqual(route.click(8).s.selection,[8])
  assert.equal(route.start(7),false)
  assert.equal(route.start(15),false)
  const two=route.click(9)
  assert.deepEqual(two.trace,[[1,'right']])
  assert.deepEqual(two.s.selection,[8,9])
  assert.deepEqual(route.click(8).s.selection,[8])
  route.click(9)
  const three=route.click(15).s
  assert.deepEqual(three.selection,[8,9,15]);assert.equal(three.moves,0)
  assert.equal(frames(route.g,route.a,90).s.score,0)
  const done=route.click(15,2).s
  assert.equal(done.moves,1);assert.equal(done.earned,1)
  assert.equal(route.start(7),false)
  assert.equal(route.start(15),false)
})

test('整列仅水平选中并移一次，固定光源拒绝；战棋仅开放点能确认，不替玩家等待',()=>{
  const slide=on(config('circuit','pulse'))
  assert.equal(slide.start(0),false)
  const moved=slide.click(5)
  assert.equal(moved.s.moves,1);assert.equal(moved.s.cursor,11)
  assert.ok(moved.trace.every(t=>!['up','down'].includes(t[1])))
  const turn=on(config('circuit','switch'))
  assert.equal(turn.start(turn.snap().tiles.findIndex(t=>t.source)),false)
  const t=on(config('tactics','switch'))
  assert.equal(t.start(t.snap().waitCell),false)
  assert.equal(t.start(0),false)
  const first=t.snap().legal[0]
  const after=t.click(first).s
  assert.equal(after.turn,1);assert.equal(after.last.cell,first)
  assert.equal(t.start(after.waitCell),false)
  assert.equal(frames(t.g,t.a,400).s.turn,1)
})
