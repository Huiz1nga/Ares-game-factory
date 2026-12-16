import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as game from '../index.mjs'
import {makeDriver} from './replay.mjs'
import {demo,dt,matrix,replay} from './matrix.mjs'

function bench(pattern,override={}){
  const scene=game.createScene({...demo,pattern,...override})
  const read=scene.snapshot
  function hold(n,key={}){
    for(let i=0;i<n;i++)scene.step(dt,key)
    return read()
  }
  function tap(key){
    hold(1,{[key]:true})
    return hold(1)
  }
  function select(i){
    for(let n=0;read().selected!==i&&n<4;n++){
      tap((i-read().selected+4)%4===3?'left':'right')
      hold(read().move)
    }
    assert.equal(read().selected,i)
    return read()
  }
  function use(i){
    select(i)
    return tap('action')
  }
  return {scene,read,hold,tap,select,use}
}
test('单导出、固定契约、快照隔离、异常配置及时间不推进',()=>{
  assert.deepEqual(Object.keys(game),['createScene'])
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/\b(import|eval|Function|fetch|document|window|XMLHttpRequest|WebSocket|requestAnimationFrame|localStorage|sessionStorage|setTimeout|Date)\b|Math\.random|https?:/)
  for(const [key,value] of [['pattern','rush'],['difficulty','expert'],['feel','raw'],['engine','survive'],['world','snow'],['target',6],['seed',9999.1],['seed',0],['seed',10000]]){
    assert.throws(()=>game.createScene({...demo,[key]:value}),/配置有误/)
  }
  const {scene,read}=bench('pulse')
  assert.deepEqual(Object.keys(scene).sort(),['draw','reset','snapshot','step'])
  const first=read(),changed=read()
  changed.order.reward=999;changed.upgrade.price=0;changed.available[0]=false;changed.score=7
  for(const dt of [0,-1,NaN,Infinity])scene.step(dt,{action:true})
  assert.deepEqual(read(),first)
  assert.equal(read().time,0)
})
test('三种手感的换位时间、长按重发、缓冲确认和取消各自可复核',()=>{
  const latency=[],repeat=[]
  for(const feel of ['snap','flow','weight']){
    const b=bench('switch',{feel})
    b.hold(1,{right:true,action:true})
    assert.equal(b.read().pending,true)
    assert.equal(b.read().serial,0)
    let n=1
    while(b.read().move&&n<60){b.hold(1);n++}
    assert.equal(b.read().event,'blocked')
    latency.push(n)
    b.scene.reset()
    let x=0
    while(b.read().selected!==2&&x<60){b.hold(1,{right:true});x++}
    repeat.push(x)
    b.scene.reset()
    b.hold(1,{left:true,action:true})
    b.hold(1,{right:true})
    b.hold(24)
    assert.equal(b.read().pending,false)
    assert.equal(b.read().serial,0)
    assert.equal(b.read().selected,0)
    b.hold(60,{action:true})
    assert.equal(b.read().serial,1)
    assert.equal(b.read().raw,2)
  }
  assert.deepEqual(latency,[5,11,18]);assert.deepEqual(repeat,[16,24,33])
})
test('果园再生、单份制作、拒绝缺货和大单加价，只有手动交付才增分',()=>{
  const b=bench('pulse')
  const one=b.use(0)
  assert.ok(one.regrow>0)
  const two=b.use(0)
  assert.equal(two.event,'blocked');assert.equal(two.raw,one.raw)
  assert.equal(b.use(1).goods,1)
  b.tap('up')
  const quote=b.select(2).order
  assert.equal(quote.units,2)
  assert.ok(quote.high>2*quote.low)
  assert.equal(b.use(2).event,'blocked')
  assert.equal(b.read().goods,1)
  while(b.read().raw<2){b.hold(120);b.use(0)}
  b.use(1)
  assert.equal(b.hold(150).score,0)
  const sale=b.use(2)
  assert.equal(sale.score,1);assert.equal(sale.shipped,2)
  assert.equal(sale.coins,5+quote.high)
  assert.equal(sale.goods,0);assert.equal(sale.order.premium,false)
  b.hold(80,{action:true})
  assert.equal(b.read().score,1)
})
test('精酿一次扣6币，额外收入在第3件回本，短局晚投会亏',()=>{
  function finish(upgrade,count){
    const b=bench('pulse',{target:count})
    const balances=[]
    for(let i=0;i<count;i++){
      while(b.read().raw<2){b.hold(120);b.use(0)}
      b.use(1);b.use(2)
      if(i===0&&upgrade){
        const f=b.use(3)
        assert.equal(f.upgrade.invested,6)
        assert.equal(f.batch,2)
        assert.equal(b.use(3).coins,f.coins)
      }
      balances.push(b.read().upgrade.balance)
    }
    assert.equal(b.read().status,'won')
    return {balances,...b.read()}
  }
  const early=finish(true,5),plain=finish(false,5)
  assert.deepEqual(early.balances,[-6,-4,-2,0,2])
  assert.equal(early.coins-plain.coins,2)
  assert.equal(early.upgrade.paidBack,true)
  assert.equal(finish(true,3).coins-finish(false,3).coins,-2)
})
test('商店按整批成本进货，超预算扣时换客不扣货，低价成交后还可提价',()=>{
  const b=bench('switch')
  const fee=b.read().restock
  assert.equal(b.use(0).coins,5-fee)
  b.use(1);b.select(2)
  if(b.read().order.budget===7){b.use(2);b.use(1);b.select(2)}
  assert.equal(b.read().order.budget,4)
  const before=b.tap('up')
  assert.equal(before.order.accepted,false)
  const denied=b.use(2)
  assert.equal(denied.penalty,4)
  assert.equal(denied.event,'rejected')
  assert.equal(denied.rejected,1)
  for(const k of ['coins','goods','score'])assert.equal(before[k],denied[k])
  assert.equal(denied.order.budget,7)
  b.tap('up')
  assert.equal(b.use(2).coins,denied.coins+7)
  if(!b.read().raw)b.use(0)
  b.use(1)
  b.tap('up');b.tap('down')
  const cash=b.read().coins
  assert.equal(b.use(2).coins,cash+4)
})
test('商店保留进货周转金、缺货位拒绝整笔购入',()=>{
  let guarded=false
  for(let seed=1;seed<100&&!guarded;seed++){
    const b=bench('switch',{seed})
    b.use(0);b.use(1);b.use(2);b.use(1)
    const done=b.use(2)
    if(done.coins-6<done.restock){
      const denied=b.use(3)
      assert.match(denied.error,/进货钱/)
      assert.equal(denied.coins,done.coins)
      assert.equal(b.use(0).raw,2)
      guarded=true
    }
  }
  assert.ok(guarded)
  const b=bench('switch')
  for(let j=0;j<6;j++){
    if(!b.read().raw)b.use(0)
    b.use(1)
    b.tap(b.read().order.budget===7?'up':'down')
    b.use(2)
  }
  b.use(0);b.use(0);b.use(0);b.use(1)
  assert.equal(b.read().raw,5)
  const before=b.read().coins
  assert.match(b.use(0).error,/两格/)
  assert.equal(b.read().coins,before)
})
test('基地在第3和第5单前必须投资，耗材和材料仓上限同步变化',()=>{
  const b=bench('sweep')
  function deliver(){if(b.read().raw<2)b.use(0);b.use(1);return b.use(2)}
  deliver();deliver()
  for(let level=1;level<=2;level++){
    assert.equal(b.read().order.blocked,true)
    assert.equal(deliver().event,'blocked')
    assert.equal(b.read().score,level*2)
    if(b.read().raw<2)b.use(0)
    const before=b.read()
    const after=b.use(3)
    assert.equal(after.coins,before.coins-5)
    assert.equal(after.raw,before.raw-2)
    assert.equal(after.rawLimit,4+2*level)
    assert.equal(after.crop,2+level)
    assert.equal(after.level,level)
    assert.equal(after.order.blocked,false)
    assert.equal(b.use(2).score,level*2+1)
    if(level===1)deliver()
  }
  assert.equal(b.use(3).event,'blocked')
  assert.equal(b.read().upgrade.invested,10)
  b.use(0)
  const cut=b.use(1)
  assert.equal(cut.amount,2)
})
test('收市失败冻结，重置后确定性重玩，策略只读公开快照',()=>{
  const b=bench('sweep',{difficulty:'hard'})
  const first=b.read()
  b.use(0);b.use(1);b.use(2)
  const lost=b.hold(60*first.seconds)
  assert.equal(lost.status,'lost')
  assert.equal(lost.score,1)
  assert.deepEqual(b.hold(360,{action:true,left:true}),lost)
  b.scene.reset()
  assert.deepEqual(b.read(),first)
  const driver=makeDriver(first)
  for(let tick=0;tick<3600&&b.read().status==='playing';tick++){
    const frozen=b.read()
    Object.values(frozen).filter(x=>x&&typeof x==='object').forEach(Object.freeze)
    const key=driver(Object.freeze(frozen),tick)
    assert.deepEqual(Object.keys(key).sort(),['action','down','left','right','up'])
    assert.ok(Object.values(key).every(v=>typeof v==='boolean'))
    b.hold(1,key)
  }
  assert.equal(b.read().status,'won')
})
test('固定种子可复演，换种子改变产量或订单，难度改变营业时间',()=>{
  assert.deepEqual(replay(demo).trace,replay(demo).trace)
  assert.notDeepEqual(replay(demo).trace,replay({...demo,seed:74}).trace)
  const seconds=['hard','normal','easy'].map(difficulty=>bench('pulse',{difficulty}).read().seconds)
  assert.deepEqual(seconds,[64,115,175])
})
test('全部路线、世界、手感、难度、目标与3个种子的胜负和守恒',()=>{
  const {rules,wins,idleFailures}=matrix()
  assert.deepEqual([rules,wins,idleFailures],[243,972,243])
})
