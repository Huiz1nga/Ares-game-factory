import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as idle from '../index.mjs'
import {demo,dt,account,matrix,replay} from './matrix.mjs'
import {bench,compare} from './economy.mjs'
import {makeDriver} from './replay.mjs'
import {scan} from './observations.mjs'

test('单一导出、无外部依赖、未推进可画、快照独立及拒绝非法配置',()=>{
  assert.deepEqual(Object.keys(idle),['createScene'])
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/\b(import|eval|Function|fetch|document|XMLHttpRequest|WebSocket|requestAnimationFrame|localStorage|sessionStorage|setTimeout|Date)\b|Math\.random|https?:/)
  for(const [name,value] of [['engine','workshop'],['target',4],['feel','ice'],['world','red'],['pattern','idle'],['difficulty','extreme'],['seed',0],['seed',1.1],['seed',10000]]){
    assert.throws(()=>idle.createScene({...demo,[name]:value}),/配置有误/)
  }
  for(const world of ['ink','neon','dusk','alpine']){
    const b=bench({world})
    assert.deepEqual(Object.keys(b.scene).sort(),['draw','reset','snapshot','step'])
    const first=b.read()
    assert.equal(first.time,0);assert.equal(first.score,0);assert.equal(first.status,'playing')
    let paint=0,depth=0
    const grad=()=>({addColorStop(){}})
    const ctx=new Proxy({save(){depth++},restore(){depth--},createLinearGradient:grad,createRadialGradient:grad},
      {get:(o,k)=>o[k]??(()=>{paint++})})
    b.scene.draw(ctx)
    assert.equal(depth,0);assert.ok(paint>200)
    for(const t of [NaN,0,-1,Infinity])b.scene.step(t,{action:true})
    assert.deepEqual(b.read(),first)
    const copy=b.read()
    copy.coins=999;copy.available[0]=false;copy.actions.length=0
    assert.deepEqual(b.read(),first)
  }
})
test('非操作也按模拟时间收租、采炼、运输，满仓后只收租',()=>{
  for(const pattern of ['sweep','switch','pulse']){
    const b=bench({pattern})
    const first=b.at(720)
    assert.equal(first.passive,4);assert.equal(first.coins,9)
    assert.equal(first.crystals,2);assert.equal(first.score,0)
    const stable=b.at(1800),later=b.at(2160)
    assert.equal(stable.ore,8);assert.equal(stable.crystals,2)
    assert.equal(later.mined,stable.mined)
    assert.equal(later.produced,stable.produced)
    assert.ok(later.passive>stable.passive)
    assert.equal(later.score,0)
  }
})
test('在途材料和成品都不提前结算，货舱独立副本，每一帧守恒',()=>{
  const b=bench({pattern:'switch'})
  b.select(2)
  let ore=false,product=false
  for(let i=0;i<550;i++){
    const s=b.hold(1)
    if(!ore&&s.cargo.some(a=>a.type==='ore')){
      assert.equal(s.ore,0)
      s.cargo[0].units=100
      account(b.read());ore=true
    }
    if(!product&&s.cargo.some(a=>a.type==='crystal')){
      assert.equal(s.crystals,0)
      assert.equal(b.tap().event,'blocked')
      assert.equal(b.read().sold,0)
      product=true
    }
  }
  assert.ok(ore&&product)
  assert.equal(b.read().crystals,2)
})
test('首栋楼能增加租金，但固定建楼无法跨过容量门槛',()=>{
  const b=bench()
  const before=b.at(700)
  const built=b.use(3)
  assert.equal(built.score,1);assert.equal(built.crystals,0)
  assert.equal(built.consumed,2);assert.ok(built.rentRate>before.rentRate)
  b.hold(430)
  assert.equal(b.read().crystals,2)
  assert.match(b.tap().error,/升级设备/)
  const upgrade=b.use(0)
  assert.equal(upgrade.capacity,4)
  assert.ok(upgrade.mineRate>before.mineRate)
  b.hold(200)
  assert.equal(b.use(3).score,2)
})
test('同一观察期，双产装置用更少批次产出四晶，升级矿井保留更多现金',()=>{
  const r=compare()
  assert.equal(r.double.produced,4);assert.equal(r.drill.produced,4)
  assert.equal(r.double.refined,3);assert.equal(r.drill.refined,4)
  assert.equal(r.idle.produced,2)
  assert.equal(r.drill.coins-r.double.coins,5)
  const b=bench()
  assert.equal(b.use(2).event,'blocked')
  assert.equal(b.read().coins,5)
  b.at(600)
  assert.equal(b.tap().double,true)
  assert.equal(b.tap().event,'blocked')
  assert.equal(b.read().invested,8)
})
test('动力分配、还原、随时间变价及出售库存影响开工时机',()=>{
  const b=bench({pattern:'switch'})
  const first=b.read(),drill=b.tap('up')
  assert.ok(drill.mineRate>first.mineRate&&drill.forgeRate<first.forgeRate)
  const forge=b.tap('down')
  assert.ok(forge.mineRate<first.mineRate&&forge.forgeRate>first.forgeRate)
  const reset=b.tap('down')
  assert.equal(reset.power,0)
  assert.equal(reset.mineRate,first.mineRate)
  assert.equal(b.at(239).price,first.price)
  assert.notEqual(b.at(240).price,first.price)
  const a=bench({pattern:'switch'}),d=bench({pattern:'switch'})
  a.tap('up');d.tap('down')
  assert.ok(a.at(280).ore>d.at(280).ore)
  const r=compare()
  assert.equal(r.buildFirst.score,1);assert.equal(r.sellFirst.score,0)
  assert.equal(r.sellFirst.sold,1);assert.ok(r.sellFirst.coins>r.buildFirst.coins)
  assert.match(r.sellFirst.error,/还差1晶/)
})
test('蓄力的间隔改变产量，长按不会自动连击；热芯和币缺一不能升仓',()=>{
  const b=bench({pattern:'pulse'})
  assert.equal(b.hold(90,{action:true}).taps,1)
  assert.equal(b.read().chain,0)
  b.hold(2)
  assert.equal(b.use(1).event,'blocked')
  assert.match(b.use(2).error,/热芯/)
  assert.equal(b.read().invested,0)
  b.use(0)
  assert.equal(b.use(1).heat,1)
  const upgrade=b.use(2)
  assert.equal(upgrade.heat,0);assert.equal(upgrade.invested,3);assert.equal(upgrade.capacity,4)
  const r=compare()
  assert.equal(r.rapid.start.boost,5);assert.equal(r.spaced.start.boost,2)
  assert.equal(r.rapid.after.produced,4);assert.equal(r.spaced.after.produced,2)
  b.hold(300)
  assert.equal(b.read().boost,1)
})
test('切换手感、长按重发、换向取消、排队确认各自生效',()=>{
  const arrivals=[],repeat=[]
  for(const feel of ['snap','flow','weight']){
    const b=bench({feel})
    assert.equal(b.hold(1,{right:true,action:true}).pending,true)
    let i=1
    while(!b.read().serial&&i<33){b.hold(1);i++}
    assert.equal(b.read().furnace,1);arrivals.push(i)
    b.scene.reset()
    b.hold(1,{right:true,action:true});b.hold(1,{left:true})
    assert.equal(b.hold(21).serial,0)
    b.scene.reset()
    i=0
    while(b.read().selected!==2&&i<39){b.hold(1,{right:true});i++}
    repeat.push(i)
  }
  assert.deepEqual(arrivals,[4,10,17]);assert.deepEqual(repeat,[15,23,32])
})
test('失败冻结、重置后公开只读快照可通关，终态不再自动收钱',()=>{
  const b=bench({pattern:'pulse',difficulty:'hard',target:3})
  const first=b.read()
  b.hold(740);b.use(3)
  const lost=b.hold(60*first.seconds)
  assert.equal(lost.status,'lost');assert.equal(lost.score,1)
  assert.deepEqual(b.hold(250,{action:true}),lost)
  b.scene.reset()
  assert.deepEqual(b.read(),first)
  const drive=makeDriver(b.config)
  let state=first
  for(let tick=0;tick<60*first.seconds&&state.status==='playing';tick++){
    state.cargo.forEach(Object.freeze)
    Object.freeze(state.cargo);Object.freeze(state.available);Object.freeze(state.actions)
    const k=drive(Object.freeze(state),tick)
    assert.deepEqual(Object.keys(k).sort(),['action','down','left','right','up'])
    assert.ok(Object.values(k).every(v=>typeof v==='boolean'))
    b.scene.step(dt,k)
    state=b.read()
  }
  assert.equal(state.status,'won')
  assert.deepEqual(b.hold(180),state)
})
test('种子与难度影响矿脉、报价和时限，固定配置完全复现',()=>{
  const mine=seed=>bench({seed}).read().mineRate
  assert.notEqual(mine(1),mine(73))
  const levels=['hard','normal','easy'].map(difficulty=>bench({difficulty}).read())
  assert.deepEqual(levels.map(x=>x.seconds),[57,76,102])
  assert.ok(levels[0].mineRate<levels[1].mineRate&&levels[1].mineRate<levels[2].mineRate)
  assert.deepEqual(replay(demo).events,replay(demo).events)
})
test('全组合正向输入与静置、删键、长按、连续确认和固定建楼',()=>{
  const r=matrix()
  assert.equal(r.wins,972);assert.equal(r.losses,1458)
  assert.ok(r.rows.every(row=>row.at(-1)===0))
})
test('完整种子区间可观察到的产速和报价组合均有可达样例',()=>{
  const {output}=scan()
  assert.deepEqual([output.sweep.runs,output.switch.runs,output.pulse.runs],[17,102,17])
})
