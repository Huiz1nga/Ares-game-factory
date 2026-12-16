import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as api from '../index.mjs'
import {sample,choose,run,patterns,worlds,matrix,dt,waitForLoss} from './audit.mjs'
import {makeDriver} from './replay.mjs'
const create=(opts={})=>api.createScene({...sample,...opts})
function advance(scene,n,keys={}){
  for(let i=0;i<n;i++)scene.step(dt,keys)
  return scene.snapshot()
}
test('单文件、仅公开一个工厂，拒绝非法参数，快照与实例隔离',()=>{
  assert.deepEqual(Object.keys(api),['createScene'])
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/\b(import|eval|Function|fetch|XMLHttpRequest|WebSocket|requestAnimationFrame|localStorage|sessionStorage|Date|setTimeout)\b|Math\.random|https?:/)
  for(const [key,v] of [['engine','survive'],['world','mist'],['pattern','lane'],['feel','sticky'],['difficulty','auto'],['target',8],['seed',0],['seed',1.25],['seed',10000]]){
    assert.throws(()=>create({[key]:v}),/配置有误/)
  }
  for(const pattern of patterns){
    const scene=create({pattern}),a=scene.snapshot(),b=scene.snapshot()
    assert.deepEqual(Object.keys(scene).sort(),['draw','reset','snapshot','step'])
    assert.equal(a.status,'playing');assert.equal(a.tick,0);assert.equal(a.score,0)
    assert.ok(a.hint.length>4)
    b.land.push(44);b.vinePath.splice(0);b.legal.length=0;b.buds.pop()
    if(b.foes.length)b.foes[0].next[0]=-1
    for(const bad of [NaN,-1,0,Infinity])scene.step(bad,{action:true})
    assert.deepEqual(scene.snapshot(),a)
    assert.deepEqual(a,create({pattern}).snapshot())
  }
})

test('空输入和光标移动不会结算，按下沿只执行一次，非法选择不耗回合',()=>{
  for(const pattern of patterns){
    const scene=create({pattern})
    const init=scene.snapshot()
    const still=advance(scene,540)
    assert.equal(still.turn,0);assert.equal(still.score,0)
    assert.deepEqual(still.foes,init.foes);assert.deepEqual(still.shadow,init.shadow)
    const held=advance(scene,210,{action:true})
    assert.equal(held.turn,1)
    assert.ok(held.score<=1)
    scene.reset()
    const k=Array.from({length:35},(_,i)=>i).find(i=>!init.legal.includes(i)&&i!==init.waitCell)
    const invalid=choose(scene,k)
    assert.equal(invalid.turn,0);assert.equal(invalid.score,0)
    assert.deepEqual(invalid.foes,init.foes)
    scene.reset();assert.deepEqual(scene.snapshot(),init)
  }
})

test('一致的按右 24 帧产生 1、2、3 格位移，短按、抵消和边界行为确定',()=>{
  const cells=[]
  for(const feel of ['weight','flow','snap']){
    const scene=create({feel})
    const start=scene.snapshot().cursor
    assert.equal(advance(scene,5,{right:true,left:true}).cursor,start)
    const moved=advance(scene,24,{right:true})
    cells.push(moved.cursor-start)
    assert.equal(moved.turn,0)
    assert.equal(advance(scene,90,{right:true}).cursor,20)
    advance(scene,1);assert.equal(advance(scene,1,{left:true}).cursor,19)
    assert.equal(advance(scene,120,{up:true}).cursor,5)
    assert.equal(advance(scene,120,{down:true}).cursor,33)
  }
  assert.deepEqual(cells,[1,2,3])
})

test('走格按落点拦截，另一只按预告移动，等在起点会失守',()=>{
  const g=create(),f=g.snapshot()
  assert.equal(f.unit,f.home);assert.equal(f.range,2)
  assert.equal(create({difficulty:'easy'}).snapshot().range,3)
  assert.equal(choose(g,0).turn,0)
  const n=choose(g,f.foes[0].next[0])
  assert.equal(n.score,1);assert.equal(n.last.kind,'move');assert.equal(n.unit,9)
  assert.equal(n.foes[0].cell,f.foes[1].next[0])
  assert.equal(n.foes.some(e=>e.id===f.foes[0].id),false)
  assert.equal(waitForLoss(create()).turn,5)
})

test('路边灯覆盖弯道，能同回合拦住两只，灯熄后有两回合冷却',()=>{
  const g=create({pattern:'pulse'})
  const first=choose(g,10)
  assert.equal(first.score,1);assert.deepEqual(first.lamps,[{cell:10,ttl:1}])
  assert.deepEqual(first.lit,[9,17])
  assert.equal(choose(g,10).turn,1)
  const second=choose(g,8)
  assert.equal(second.score,2);assert.deepEqual(second.cool,[{cell:10,ttl:2}])
  assert.ok(!second.legal.includes(10))
  const third=choose(g,15)
  assert.equal(third.last.earned,2);assert.equal(third.score,4)
  assert.deepEqual(third.last.lit,[8,8])
  assert.equal(third.cool[0].ttl,1)
  const fourth=choose(g,3)
  assert.ok(fourth.legal.includes(10))
  assert.equal(choose(g,10).status,'won')
})

test('困难每步两格，路灯能照到途中第一格，不能跨过拦截',()=>{
  const g=create({pattern:'pulse',difficulty:'hard'}),s=g.snapshot()
  assert.equal(s.stride,2);assert.equal(s.hp,1);assert.equal(s.rest,3)
  assert.deepEqual(s.foes[0].next,[17,18])
  const hit=choose(g,10)
  assert.equal(hit.score,1);assert.ok(hit.lit.includes(17)&&!hit.lit.includes(18))
  const past=choose(create({pattern:'pulse',difficulty:'hard'}),34)
  assert.equal(past.foes[0].cell,18);assert.equal(past.score,0)
})

test('土地仅沿连通边界生长，抢先放置、切断四节和失去断连地块分别可重现',()=>{
  const g=create({pattern:'sweep',target:7})
  assert.equal(choose(g,30).turn,0)
  for(const k of [15,16,17])choose(g,k)
  const prevent=choose(g,10)
  assert.equal(prevent.denied,1);assert.equal(prevent.intent,10)
  g.reset()
  for(const k of [15,16,17,18])choose(g,k)
  const cut=choose(g,19)
  assert.deepEqual(cut.shadow,[20]);assert.equal(cut.cut,4)
  assert.deepEqual(cut.land,[14,15,16,17,18,19])
  g.reset()
  for(const k of [15,16,17,18])choose(g,k)
  const after=choose(g,14)
  assert.equal(after.last.faded,2)
  assert.deepEqual(after.land,[14,15,16]);assert.ok(after.shadow.includes(17))
  assert.equal(after.score,1)
})

test('驱动只用五键，局中快照冻结后仍可执行，输入可跨世界复放，胜负冻结且重开归零',()=>{
  for(const pattern of patterns){
    const config={...sample,pattern},drive=makeDriver(config),g=create({pattern}),initial=g.snapshot()
    const script=[]
    for(let i=0;i<2200&&g.snapshot().status==='playing';i++){
      const s=Object.freeze(g.snapshot()),input=drive(s,i)
      for(const [key,val] of Object.entries(input)){
        assert.ok(['left','right','up','down','action'].includes(key));assert.equal(typeof val,'boolean')
      }
      script.push(input);g.step(dt,input)
    }
    const won=g.snapshot()
    assert.equal(won.status,'won');assert.equal(won.score,config.target)
    assert.deepEqual(advance(g,60,{action:true}),won)
    for(const world of worlds){
      const copy=create({pattern,world})
      for(const keys of script)copy.step(dt,keys)
      assert.deepEqual(copy.snapshot(),won)
    }
    g.reset();assert.deepEqual(g.snapshot(),initial)
    const loss=waitForLoss(g)
    assert.equal(loss.status,'lost');assert.equal(loss.score,0)
    const lost=g.snapshot()
    assert.deepEqual(advance(g,60,{action:true}),lost)
    g.reset();assert.deepEqual(g.snapshot(),initial)
    assert.deepEqual(run(config),run(config))
  }
})

test('更换种子能改变三个场景的实际布局',()=>{
  const fields=['foes','path','buds']
  for(let i=0;i<patterns.length;i++){
    const variants=new Set(Array.from({length:48},(_,seed)=>JSON.stringify(create({seed:seed+1,pattern:patterns[i]}).snapshot()[fields[i]])))
    assert.ok(variants.size>=8)
    console.log(patterns[i],'48 种子布局数',variants.size)
  }
})

test('四世界、三手感、三路线、三难度、三目标、三个种子逐帧胜负验证',()=>{
  const results=matrix()
  assert.deepEqual(results.unresolved,[])
  assert.equal(results.configs,972);assert.equal(results.wins,972);assert.equal(results.waitLosses,972)
  console.log(JSON.stringify(results))
})
