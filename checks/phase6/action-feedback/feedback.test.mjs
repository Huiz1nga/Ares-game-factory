import assert from 'node:assert/strict'
import test from 'node:test'
import {createScene as workshop} from '../../../production/forge/workshop/index.mjs'
import {createScene as quest} from '../../../production/forge/quest/index.mjs'
import {createGestures} from '../../../studio/forge/gestures/index.mjs'

const base={world:'ink',seed:4216,feel:'snap',difficulty:'normal',target:5}
const dt=1/60
function configurations(engine){
  return ['sweep','switch','pulse'].flatMap(pattern=>['flow','weight','snap'].flatMap(feel=>
    ['easy','normal','hard'].map((difficulty,i)=>({engine,pattern,feel,difficulty,seed:1+4999*i,
      world:['neon','dusk','alpine'][i],target:[3,7,5][i]}))))
}
function touch(g,scene,k){
  const s=scene.snapshot()
  const ok=g.tap([130,362,598,830][k],s.selected===k?389:397,s)
  if(!ok)return false
  for(let i=0;g.pending()&&i<40;i++)scene.step(dt,g.step(scene.snapshot())||{})
  assert.equal(g.pending(),false)
  return true
}
function ledger(s){
  return Object.fromEntries(['raw','goods','level','coins','spent','invested','revenue','picked','produced',
    'shipped','rejected','penalty','profit','order','status','score','target'].map(k=>[k,s[k]]))
}
test('27 组工位配置，缺料触屏与键盘同文案同账本，库存够时才能加工',()=>{
  for(const c of configurations('workshop')){
    const a=workshop(c),b=workshop(c),g=createGestures(c),initial=a.snapshot()
    assert.deepEqual(initial.available,[true,false,false,false])
    assert.equal(Object.hasOwn(initial,'canExecute'),false)
    assert.equal(touch(g,a,2),false)
    assert.equal(touch(g,a,3),false)
    assert.equal(touch(g,a,1),true)
    b.step(dt,{right:true})
    while(b.snapshot().move)b.step(dt,{})
    b.step(dt,{action:true})
    const x=a.snapshot(),y=b.snapshot()
    assert.equal(x.serial,1)
    assert.equal(x.event,'blocked')
    assert.equal(x.available[1],false)
    assert.equal(x.hint,y.hint)
    assert.ok(x.hint.includes(x.recipe+'份'+x.rawName))
    for(const s of [x,y])assert.deepEqual(ledger(s),ledger(initial))
    assert.equal(touch(g,a,1),true)
    assert.equal(a.snapshot().serial,2)
    assert.deepEqual(ledger(a.snapshot()),ledger(initial))
    assert.equal(touch(g,a,0),true)
    const got=a.snapshot()
    assert.ok(got.raw>=got.recipe)
    assert.ok(got.available[1])
    assert.equal(touch(g,a,1),true)
    const made=a.snapshot()
    assert.equal(made.raw,got.raw-got.recipe)
    assert.equal(made.goods,1)
    assert.equal(made.produced,1)
    assert.equal(made.score,0)
    assert.equal(touch(g,a,2),true)
    const sold=a.snapshot()
    assert.equal(sold.score,1)
    assert.equal(sold.shipped,1)
    assert.equal(sold.coins,got.coins+made.order.reward)
    assert.equal(sold.goods,0)
    a.reset()
    assert.deepEqual(a.snapshot(),initial)
  }
})
test('仅差一个苹果时数值准确，采果冷却仍不可直点，取消手势不执行',()=>{
  const c={...base,pattern:'pulse',engine:'workshop'},s=workshop(c),g=createGestures(c)
  assert.equal(g.tap(362,397,s.snapshot()),true)
  g.clear()
  s.step(dt,g.step(s.snapshot())||{})
  assert.equal(s.snapshot().serial,0)
  touch(g,s,0)
  assert.equal(touch(g,s,0),false)
  touch(g,s,1)
  const made=s.snapshot()
  assert.equal(made.raw,1)
  assert.equal(made.available[1],false)
  assert.ok(touch(g,s,1))
  assert.equal(s.snapshot().hint,'还缺1份苹果，去采果')
  assert.deepEqual(ledger(s.snapshot()),ledger(made))
})
test('满仓不能点加工，空等到收市不新增生意',()=>{
  const c={...base,pattern:'sweep',engine:'workshop'},s=workshop(c),g=createGestures(c)
  for(let i=0;i<2;i++){touch(g,s,0);touch(g,s,1)}
  const full=s.snapshot()
  assert.equal(full.raw,0)
  assert.equal(full.goods,full.goodLimit)
  assert.equal(touch(g,s,1),false)
  for(let t=0;t<Math.ceil(full.remaining*60)+2;t++)s.step(dt,{})
  assert.equal(s.snapshot().status,'lost')
  assert.equal(s.snapshot().score,0)
  assert.equal(touch(g,s,1),false)
})
test('灰色加工位只允许查缺料，拒绝损坏快照，途中补齐库存则不代为加工',()=>{
  const c={...base,pattern:'pulse',engine:'workshop'},s=workshop(c),g=createGestures(c)
  const first=s.snapshot()
  for(const patch of [{goods:first.goodLimit},{recipe:undefined},{raw:-1},{raw:first.recipe},
    {goodLimit:undefined},{goods:NaN},{available:[true,null,false,false]}]){
    assert.equal(g.tap(362,397,{...first,...patch}),false)
  }
  assert.ok(g.tap(362,397,first))
  assert.equal(g.step(first),null)
  s.step(dt,{})
  const changed=s.snapshot()
  changed.raw=changed.recipe
  changed.available[1]=true
  assert.equal(g.step(changed),null)
  assert.equal(g.pending(),false)
  assert.deepEqual(ledger(s.snapshot()),ledger(first))
})
test('27 组冒险配置，满体力吃果只收一枚，往返不能重复领',()=>{
  for(const c of configurations('quest')){
    const s=quest(c)
    s.step(dt,{action:true})
    const start=s.snapshot()
    assert.equal(start.phase,'run')
    for(let i=0;i<180&&s.snapshot().cursor===0;i++)s.step(dt,{right:true})
    const got=s.snapshot()
    assert.equal(got.event,'fruit')
    assert.equal(got.detail,'吃到果子，体力已满')
    assert.equal(got.stamina,start.maxStamina)
    assert.equal(got.stamina,start.stamina)
    assert.deepEqual([got.fruits,got.stars,got.score,got.experience,got.target],[1,0,0,start.experience,c.target])
    for(let i=0;i<40;i++)s.step(dt,{left:true})
    for(let i=0;i<55;i++)s.step(dt,{right:true})
    assert.equal(s.snapshot().fruits,1)
  }
})
test('先起跳摘星消耗体力，再吃果仍按实际恢复量显示',()=>{
  for(const c of configurations('quest')){
    const s=quest(c)
    s.step(dt,{action:true})
    let mark
    for(let i=0;i<260;i++){
      const a=s.snapshot()
      if(a.cursor===1&&!mark)mark=a
      if(a.cursor>=2)break
      s.step(dt,{right:true,action:a.cursor===0&&a.next.x-a.x<85})
    }
    assert.equal(mark.event,'star')
    assert.equal(mark.stamina,mark.maxStamina-1)
    const restored=s.snapshot()
    assert.equal(restored.event,'fruit')
    assert.equal(restored.detail,'体力 +1')
    assert.equal(restored.stamina,restored.maxStamina)
    assert.deepEqual([restored.fruits,restored.stars,restored.score],[1,1,0])
  }
})
