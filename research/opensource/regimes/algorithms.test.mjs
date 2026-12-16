import test from 'node:test'
import assert from 'node:assert/strict'
import {coachNext, inspectFloor, buildCourse, buildDetour, touchIntent, reachCue, settleLot,
        routeBatch, judgePhrase, prepareTrail} from './algorithms.mjs'

const win={finished:true,won:true,accuracy:.85}
const loss={finished:true,won:false,accuracy:.3,reason:'timing'}
test('只有同因连败才建议降档，未完成局不记录',()=>{
  assert.deepEqual(coachNext([loss,{},loss]),{next:0,assist:'示范提前量',requiresConsent:true,observations:2})
  assert.equal(coachNext([loss,{...loss,reason:'route'}]).next,1)
  assert.equal(coachNext(Array(2).fill({...loss,reason:null})).next,1)
  assert.equal(coachNext([loss,loss],0).requiresConsent,false)
  assert.equal(coachNext([loss,loss],1,true).next,1)
  assert.throws(()=>coachNext([win,{...loss,accuracy:1.2}]))
})
test('连续四胜及准确率门槛，封顶并尊重冷却',()=>{
  const good=Array(4).fill(win)
  assert.equal(coachNext([loss,...good]).next,2)
  assert.equal(coachNext(good,2).requiresConsent,false)
  assert.equal(coachNext(good,0,true).next,0)
  assert.equal(coachNext(good.slice(1)).next,1)
  assert.equal(coachNext([...good,{...win,accuracy:.849}]).next,1)
})
test('格盘不跨行，孤岛计入分母，非法标记拒绝',()=>{
  assert.deepEqual(inspectFloor(['##S','G##']),{path:[],fraction:.5,steps:null})
  assert.deepEqual(inspectFloor(['S.G','#.#']),{path:[0,1,2],fraction:1,steps:2})
  for(const rows of [[],['SGG'],['S.','G'],['...'],['S+G']])assert.throws(()=>inspectFloor(rows))
})
function walk(map){
  const cells=map.rows.join('')
  assert.equal(cells[1],'.');assert.equal(cells[9],'.')
  assert.equal(map.path[0],0);assert.equal(map.path.at(-1),53)
  assert.ok(map.fraction>=.85 && map.steps>=13 && map.steps<=21)
  assert.equal(map.path.length,map.steps+1)
  for(const [i,k] of map.path.entries()){
    assert.notEqual(cells[k],'#')
    if(i){
      const prev=map.path[i-1]
      assert.equal(Math.abs(k%9-prev%9)+Math.abs(Math.floor(k/9)-Math.floor(prev/9)),1)
    }
  }
}
test('全域种子按公开路径走完，保底率、重复率及预算不过线',t=>{
  const counts={fallback:0,distances:{},maxDraws:0,attempts:0}
  const maps=new Set()
  for(let seed=1;seed<=9999;seed++){
    const m=buildCourse(seed)
    walk(m)
    assert.ok(m.draws<=m.attempt*17*4 && m.attempt<=12)
    if(seed%101===0 || m.fallback)assert.deepEqual(buildCourse(seed),m)
    maps.add(m.rows.join(''))
    counts.fallback+=Number(m.fallback)
    counts.distances[m.steps]=(counts.distances[m.steps]||0)+1
    counts.maxDraws=Math.max(m.draws,counts.maxDraws)
    counts.attempts+=m.attempt
  }
  t.diagnostic(JSON.stringify({...counts,distinct:maps.size}))
  assert.ok(counts.fallback<100 && maps.size>9900)
})
test('极端预算也终止，保底布局不固定',()=>{
  const maps=new Set()
  for(let seed=1;seed<=200;seed++){
    const m=buildCourse(seed,{tries:0})
    assert.ok(m.fallback && m.attempt===0 && m.draws===0)
    walk(m);maps.add(m.rows.join(''))
    walk(buildCourse(seed,{tries:1,walls:48,localBudget:16}))
  }
  assert.ok(maps.size>20)
  assert.throws(()=>buildCourse(0));assert.throws(()=>buildCourse(9999,{tries:21}))
})
const touch=(state,type,x,y,ms,id=1,width=352)=>touchIntent(state,{type,id,x,y,ms},width)
const press=touch(null,'start',0,0,0).state
test('单指拥有，指针取消及移出回原点不转为误点',()=>{
  assert.equal(touch(press,'end',0,0,100,2).state,press)
  assert.deepEqual(touch(press,'cancel'),{state:null,action:null})
  assert.equal(touch(null,'end',0,0,100).action,null)
  const moved=touch(press,'move',40,0,60).state
  assert.equal(touch(moved,'end',0,0,90).action,null)
  assert.throws(()=>touch(moved,'move',0,0,30))
})
test('CSS 像素阈值、位移、速度、轴优势与四向',()=>{
  for(const [x,y,ms,key] of [[8,0,230,'action'],[9,0,120,null],[0,0,231,null],
    [40,0,100,'right'],[-40,0,100,'left'],[0,-55,150,'up'],[0,60,200,'down'],
    [40,39,80,null],[40,0,190,null],[40,0,0,null],[80,0,321,null]]){
    assert.deepEqual(touch(press,'end',x,y,ms),{state:null,action:key})
  }
  assert.equal(touch(press,'end',40,0,90,1,960).action,null)
})
test('高亮滞回与实际交互边界分离',()=>{
  assert.equal(reachCue(125,0).visible,false)
  assert.equal(reachCue(136,0,true).visible,true)
  assert.equal(reachCue(136.1,0,true).visible,false)
  assert.equal(reachCue(61,0,true).ready,false)
  assert.equal(reachCue(60,-18).ready,true)
  assert.equal(reachCue(60,18.1).reason,'height')
  assert.equal(reachCue(0,0,true,false).ready,false)
  assert.throws(()=>reachCue(-1,0))
})
test('配额仅结算一次，失败不消耗，旧回调拒收，整数溢出拒绝',()=>{
  const ledger=Object.freeze({coins:0,quota:2,last:0})
  const deal={id:1,count:3,price:5,bonusBp:5000,ok:true}
  assert.equal(settleLot(ledger,{...deal,ok:false}).ledger,ledger)
  const rec=settleLot(ledger,deal)
  assert.deepEqual(rec.ledger,{coins:19,quota:0,last:1})
  assert.equal(settleLot(rec.ledger,deal).paid,0)
  const next=settleLot(rec.ledger,{...deal,id:2})
  assert.equal(next.paid,15)
  assert.equal(settleLot(next.ledger,deal).ledger,next.ledger)
  assert.throws(()=>settleLot(ledger,{...deal,id:2}))
  assert.throws(()=>settleLot({...ledger,coins:Number.MAX_SAFE_INTEGER},deal))
})
test('同价分批不改变收益和配额',()=>{
  for(let i=1;i<=80;i++){
    const ledger={coins:200,quota:i,last:0}, d={id:1,count:84,price:3*i,bonusBp:2710,ok:true}
    const once=settleLot(ledger,d)
    const a=settleLot(ledger,{...d,count:i})
    const b=settleLot(a.ledger,{...d,count:84-i,id:2})
    assert.equal(b.ledger.coins,once.ledger.coins)
    assert.equal(b.ledger.quota,once.ledger.quota)
  }
})
test('队列先入先出，满仓退回，堵塞不会复制',()=>{
  const q={items:Object.freeze([1,2]),cursor:1}
  assert.deepEqual(routeBatch(q,[3,4],[1,0,1],{capacity:3,rate:2}),{
    buffer:{items:[3],cursor:1},out:[[2],[],[1]],returned:[4],sent:2
  })
  assert.deepEqual(routeBatch(q,[3],[0,0]).buffer.items,[1,2,3])
  assert.throws(()=>routeBatch(q,[],[]))
})
test('连续 1000 拍的物料守恒与均衡轮转',()=>{
  let buffer={items:[],cursor:0},deferred=[],received=[[],[],[]]
  for(let n=0;n<1000;n++){
    const b=routeBatch(buffer,[...deferred,n],[1,1,1],{rate:1})
    b.out.forEach((list,i)=>received[i].push(...list))
    buffer=b.buffer;deferred=b.returned
    assert.equal(received.flat().length+buffer.items.length+deferred.length,n+1)
  }
  assert.deepEqual(received.map(v=>v.length),[334,333,333])
  assert.equal(new Set(received.flat()).size,1000)
})
const call=[[0,60],[400,750],[1000,1120]]
test('整句平移不扣分，短间距用最小窗，长间距用比例窗',()=>{
  assert.equal(judgePhrase(call,call.map(([a,b])=>[a+800,b+800])).passed,true)
  const echo=ms=>[[0,40],[400,750],[ms,ms+50]]
  assert.equal(judgePhrase(call,echo(1072)).passed,true)
  assert.equal(judgePhrase(call,echo(1073)).reason,'spacing')
  assert.equal(judgePhrase(call,[[55,95],[400,750],[1000,1050]]).passed,true)
  assert.equal(judgePhrase(call,[[56,95],[400,750],[1000,1050]]).passed,false)
})
test('缺少释放、音数不符、拖短和伪长音均可区分',()=>{
  assert.equal(judgePhrase(call,call.slice(1)).reason,'count')
  assert.equal(judgePhrase(call,[call[0],[400,null],call[2]]).reason,'edge')
  assert.equal(judgePhrase(call,[call[0],[400,450],call[2]]).reason,'duration')
  assert.equal(judgePhrase(call,[[0,340],call[1],call[2]]).reason,'duration')
  assert.throws(()=>judgePhrase([[0,450],[300,400]],call.slice(0,2)))
})
test('沿距离分配进度，端点夹紧，重复点及零长处理',()=>{
  const points=[[0,0],[3,0],[3,0],[3,9]]
  const trail=prepareTrail(points)
  points[1][0]=300
  assert.equal(trail.length,12)
  assert.deepEqual(trail.at(-1),[0,0])
  assert.deepEqual(trail.at(.25),[3,0])
  assert.deepEqual(trail.at(.5),[3,3])
  assert.deepEqual(trail.at(1.1),[3,9])
  assert.deepEqual(prepareTrail([[2,3],[2,3]]).at(.9),[2,3])
  assert.throws(()=>prepareTrail([]));assert.throws(()=>trail.at(NaN))
})
test('极不均匀的直线采样，加密后速度仍恒定',()=>{
  const trail=prepareTrail([[0,0],[1,0],[1.1,0],[500,0],[501,0]])
  for(let k=0;k<=501;k++)assert.ok(Math.abs(trail.at(k/501)[0]-k)<1e-8)
})
test('指定绕行高度时，同一批种子可以形成不同的最短路',t=>{
  for(const climb of [0,2,4]){
    const layouts=new Set()
    let lowest=7
    for(let seed=1;seed<=9999;seed++){
      const board=buildDetour(seed,climb)
      walk(board)
      assert.equal(board.steps,13+2*climb)
      assert.equal(board.fraction,1)
      assert.ok(board.draws<=42)
      lowest=Math.min(lowest,board.placed)
      layouts.add(board.rows.join(''))
    }
    t.diagnostic(JSON.stringify({steps:13+2*climb,distinct:layouts.size,minExtraWalls:lowest}))
    assert.ok(layouts.size>9900)
  }
  assert.throws(()=>buildDetour(1,5))
})
