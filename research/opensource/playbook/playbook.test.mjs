import test from 'node:test'
import assert from 'node:assert/strict'
import {analog,edges,touches,wheel,jumps,cues,yieldsFor,deal,replay} from './index.mjs'

test('轴在阈值相等、直接换向、回中和越界时行为可判',()=>{
  const xs=[.32,.33,.30,.34,.20,.21,-.4,.7,0]
  assert.deepEqual(edges(xs),{directions:[0,1,1,1,0,0,-1,1,0],presses:3,releases:3})
  assert.equal(edges(xs,.32,.32).presses,4)
  assert.throws(()=>edges([NaN]))
  assert.throws(()=>edges([1],.1,.2))
  for(const [dead,curve] of [[.06,.6],[.15,0],[.3,1]]){
    assert.equal(analog(-dead,dead,curve),0)
    assert.equal(analog(1,dead,curve),1)
    let last=0
    for(let i=1;i<=100;i++){
      const y=analog(i/100,dead,curve)
      assert.ok(y>=last && y<=1)
      assert.equal(y+analog(-i/100,dead,curve),0)
      last=y
    }
  }
  assert.ok(Math.abs(analog(.53,.06,.6)-.35)<1e-12)
  assert.ok(Math.abs(analog(.575,.15)-.5)<1e-12)
})

test('两指同时占用、滑出、迟到取消、焦点丢失',()=>{
  const d=(id,button)=>({kind:'down',id,button})
  const seq=[d(2,'L'),d(3,'L'),d(1,'A'),{kind:'exit',id:2},{kind:'up',id:9},
    d(3,'R'),{kind:'cancel',id:3,button:'L'},{kind:'up',id:1},{kind:'blur'}]
  assert.deepEqual(touches(seq),[['L'],['L'],['A','L'],['A','L'],['A','L'],['A','R'],['A','R'],['R'],[]])
  assert.deepEqual(touches(seq,false)[3],['A'])
  assert.throws(()=>touches([{kind:'up'}]))
})

test('恒角速每一步不超限，反打用两倍行程，帧率差在一帧内',()=>{
  for(const hz of [30,60,90,120,240]){
    const path=wheel([...Array(hz).fill(1),...Array(hz).fill(-1)],{hz})
    assert.equal(path.indexOf(.4)+1,Math.ceil(hz*.16))
    assert.equal(path.indexOf(-.4)+1-hz,Math.ceil(hz*.32))
    for(let i=0;i<path.length;i++) assert.ok(Math.abs(path[i]-(path[i-1]||0))<=2.5/hz+1e-12)
  }
  assert.deepEqual(wheel([1,-1,0],{rate:null}),[.4,-.4,0])
  assert.throws(()=>wheel([0],{rate:0}))
})

test('预按与离地窗口独立，等号失效，按住跨落地不会重复起跳',()=>{
  const sample=(offset,hz)=>Array.from({length:hz},(_,t)=>({
    on:offset<=0?t>=hz/2:t<hz/2,down:t===hz/2+offset
  }))
  for(const hz of [30,60,120]) for(let n=1;n<=hz/4;n++){
    assert.equal(jumps(sample(-n,hz),{hz}).length,Number(n*1000<100*hz))
    assert.equal(jumps(sample(n,hz),{hz}).length,Number(n*1000<120*hz))
  }
  assert.equal(jumps(sample(0,60),{earlyMs:0,lateMs:0})[0].via,'direct')
  assert.equal(jumps(sample(3,60),{lateMs:0}).length,0)
  assert.equal(jumps(sample(-1,60),{earlyMs:0}).length,0)
  assert.equal(jumps([true,false,true].map(on=>({on,down:true}))).length,1)
  assert.deepEqual(jumps([{on:false,down:true}]),[])
})

test('接触反馈抗单帧噪声，离开后可再次进入，延迟一帧',()=>{
  const hit=[.01,.1], air=[.3,1], frames=[hit,air,hit,hit,[.04,.7],hit,[.05,.2],hit,hit]
  assert.deepEqual(cues(frames),[3,8])
  assert.deepEqual(cues(frames,{hold:1,stay:[.03,.45]}),[0,2,5,7])
  assert.throws(()=>cues([[0,-1]]))
  assert.throws(()=>cues(frames,{hold:0}))
})

test('千分结转满足件数守恒、跨资源隔离和跨轮清零',()=>{
  const pieces=Array.from({length:10},()=>({item:'A',amount:1}))
  assert.equal(yieldsFor(pieces,1100,false).A.total,10)
  assert.equal(yieldsFor(pieces).A.total,11)
  for(const factor of [0,997,1100,1333,10000]) for(let n=0;n<=100;n++){
    const many=yieldsFor([{item:'A',amount:n},{item:'B',amount:9},...pieces],factor)
    assert.equal(many.A.total*1000+many.A.remainder,(n+10)*factor)
    assert.equal(many.B.total*1000+many.B.remainder,9*factor)
  }
  assert.equal(yieldsFor(pieces.slice(0,5)).A.total,5)
  assert.throws(()=>yieldsFor([{item:'A',amount:1.5}]))
})

test('六牌的每种顺序均验证总数、实例、最小改动与首手，空候选不造牌',()=>{
  let total=0,changed=0
  const pool=[1,2,3,4,5,6].map(cost=>({id:'id-'+cost,cost}))
  // 独立验证用整数阶乘顺序展开，示例使用递归。
  for(let n=0;n<720;n++){
    let x=n
    const left=pool.slice(), deck=[]
    for(let i=6;i>=1;i--){
      deck.push(left.splice(x%i,1)[0])
      x=Math.floor(x/i)
    }
    const base=deal(deck,3,3,false), variant=deal(deck)
    const after=[...variant.hand,...variant.pile]
    assert.deepEqual(new Set(after),new Set(pool))
    assert.equal(after.length,6)
    assert.equal(variant.swapped,!base.affordable)
    assert.equal(after.filter((c,i)=>c!==deck[i]).length,variant.swapped?2:0)
    assert.ok(variant.hand.some(c=>c.cost<=3))
    if(variant.swapped) changed++
    total++
  }
  assert.deepEqual([total,changed],[720,36])
  assert.equal(deal(pool,3,0).affordable,false)
  assert.equal(deal(pool,3,0).swapped,false)
  assert.throws(()=>deal([pool[0],pool[0]],1))
})

test('重玩计量保留沉默分母，排除自动运行和托管，另存改版与同局拆开',()=>{
  const row=change=>({complete:true,attempt:{manual:true,assisted:false,decisions:1,at:30,
    seedSame:true,rulesSame:true,savedCopy:false,...change}})
  const events=[row({}),row({rulesSame:false,savedCopy:true}),row({seedSame:false}),
    row({assisted:true}),row({manual:false}),row({decisions:0}),row({at:30.01}),
    {complete:true},{complete:false}]
  assert.deepEqual(replay(events),{eligible:8,incomplete:1,manual:5,acted:3,same:1,
    branch:1,other:1,kept:1,assisted:1,rate:3/8})
  assert.equal(replay(events,10).rate,0)
  assert.equal(replay([]).rate,null)
  assert.throws(()=>replay([row({at:-1})]))
})
