import assert from 'node:assert/strict'
import {test} from 'node:test'
import {config,patterns,modes,session,xy} from './play.mjs'
import {plan} from '../../../../production/forge/construct/tests/replay.mjs'
import {gestureFactory} from '../index.mjs'

test('离线抽取原手势工厂，脱离模块作用域也能驱动六种模式',async()=>{
  for(const c of modes){
    const {read,run}=session(c)
    const src='export default '+gestureFactory(c).toString()
    const {default:create}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
    const a=create(c),build=c.engine==='construct'
    const p=build?xy(read().selected):read().sites.find(v=>!v.shut&&!v.deep)
    assert.ok(a.tap(p.x,p.y,read()))
    for(let i=0;a.pending()&&i<500;i++)run(a.step(read())||{})
    assert.equal(a.pending(),false)
    const end=read()
    assert.equal(end.score,0)
    assert.equal(build?end.placed:end.load,1)
  }
})

test('修桥连通、草地邻接、围池格数的反例可经原按钮修复',()=>{
  const adjacent=(a,b)=>Math.abs(a%7-b%7)+Math.abs(Math.floor(a/7)-Math.floor(b/7))===1
  for(const p of patterns){
    const {read,touch,run,text}=session(config('construct',p))
    const hit=i=>touch(xy(i))
    const order=plan(read()),goal=order.at(-1)
    for(const id of order.slice(0,-1))hit(id)
    const ok=read()
    assert.ok(ok.ready.includes(goal))
    if(p==='sweep'){
      hit(order[0])
      assert.ok(!read().ready.includes(goal))
      assert.equal(read().stock,ok.stock+1)
      hit(order[0]);hit(goal);hit(read().origins[0])
      run({},read().remaining)
      assert.ok(read().docks.includes(goal))
      assert.equal(read().score,1)
      const before=read().stock
      hit(order[0])
      assert.equal(read().stock,before+1)
      assert.ok(read().docks.includes(goal))
      continue
    }
    if(p==='switch'){
      const sea=(connected)=>ok.grid.findIndex((kind,id)=>kind==='sea'&&ok.connected.some(v=>adjacent(id,v))===connected)
      const near=sea(true),far=sea(false)
      hit(far)
      assert.ok(read().ready.includes(goal))
      assert.equal(read().stock,ok.stock-1)
      hit(near)
      assert.equal(read().ready.length,0)
      assert.match(text(),/材料用完/)
      hit(near)
      assert.ok(read().ready.includes(goal))
    }else{
      assert.ok(ok.water.includes(goal))
      assert.ok(ok.water.some(i=>ok.rocks.some(v=>adjacent(i,v))))
      const water=ok.water.find(id=>id!==goal)
      hit(water)
      assert.ok(!read().openSea)
      assert.ok(read().water.length<ok.quota)
      assert.equal(read().ready.length,0)
      hit(goal)
      assert.match(text(),/连花一起数/)
      hit(water)
      assert.ok(read().ready.includes(goal))
    }
  }
})

test('同开局远征的三组取舍，按真实入库结果比较',()=>{
  function trip(pattern,variant){
    const {read,touch,run}=session(config('expedition',pattern))
    const sites=read().sites
    if(pattern==='sweep')touch(sites.find(s=>s.deep===variant&&Math.abs(s.x-read().home.x)<240))
    if(pattern==='switch'){
      const first=sites.find(s=>!s.deep)
      touch(first)
      if(variant)touch(sites.find(s=>!s.deep&&s.side!==first.side&&s.kind!==first.kind))
    }
    if(pattern==='pulse'){
      const closed=sites.find(s=>s.shut&&!s.deep)
      if(variant)run({},Math.ceil(read().window*60))
      touch(closed)
    }
    const load=read().load
    touch(read().home);run({},read().unloadFrames)
    const {score,saved,airUsed,returns,pried,capacity,rescues,tick}=read()
    assert.equal(returns,1)
    assert.equal(rescues,0)
    return {score,saved,airUsed,pried,capacity,tick,load}
  }
  for(const p of patterns){
    const a=trip(p,false),b=trip(p,true)
    assert.equal(a.capacity,b.capacity)
    if(p==='sweep'){
      assert.deepEqual([a.score,a.load,b.score,b.load],[1,1,2,2])
      assert.ok(b.airUsed>a.airUsed)
    }else if(p==='switch'){
      assert.deepEqual([a.saved,a.score,b.saved,b.score],[1,0,2,1])
      assert.equal(a.capacity,3)
    }else{
      assert.deepEqual([a.pried,a.score,b.pried,b.score],[1,1,0,2])
      assert.ok(a.tick<b.tick&&a.airUsed>b.airUsed)
    }
  }
})
