import test from 'node:test'
import assert from 'node:assert/strict'
import '../kits/runtime.js'
import '../kits/grid.js'
import '../kits/platform.js'
import '../kits/market.js'
const {grid,platform,market}=globalThis.ZC
test('full slide can collect, unlock and win on the last turn, then be undone atomically',()=>{
 const g=grid({map:['@okDo-E-','--------'],slide:true,maxMoves:1})
 const before=g.state()
 const path=g.solve()
 assert.equal(path.path,'R')
 assert.deepEqual(g.state(),before)
 const e=g.move('R')
 assert.equal(e.status,'won')
 assert.deepEqual(e.trail.map(t=>t.picked),['o','k',null,'o',null,null])
 assert.equal(g.state().player.x,6)
 assert.equal(g.state().moves,1)
 assert(!g.move('U').ok)
 assert(g.undo())
 assert.deepEqual(g.state(),before)
})
test('slide honours walls, hazards, stops and history limits, with the same moves in the solver',()=>{
 const g=grid({map:['@--#E','--!#-','o----'],slide:true,historyLimit:2})
 assert.equal(g.solve().path,'DRU')
 assert(!g.move('U').ok)
 assert.equal(g.move('R').trail.length,2)
 assert(!g.move('R').ok)
 assert.equal(g.move('D').status,'lost')
 assert.equal(g.state().reason,'hazard')
 assert(g.undo());assert(g.undo())
 for(const c of g.solve().path)assert(g.move(c).ok)
 assert.equal(g.state().status,'won')
 assert(g.undo());assert(g.undo());assert(!g.undo())
 const one=grid({map:['@o--','###E'],slide:true,maxMoves:1})
 assert.equal(one.move('R').status,'lost')
 assert.equal(one.state().player.x,3)
 assert.throws(()=>grid({map:['@$.','---'],slide:true}))
})
test('bounce on landing preserves its impulse without holding jump and never clips through ceilings',()=>{
 const base={start:{x:60,y:130},width:260,killY:430,gravity:1200,jumpSpeed:350,
  body:{w:18,h:25},solids:[{x:0,y:155,w:160,h:12,bounce:570}],exit:{x:221,y:110,w:22,h:38}}
 const a=platform(base)
 const events=[]
 let minY=200
 for(let i=0;i<80;i++){events.push(...a.step(1/120));minY=Math.min(minY,a.state().y)}
 assert.deepEqual(events.map(e=>e.type),['land','bounce'])
 assert.equal(events[1].speed,570)
 assert(minY<26&&minY>18)
 a.reset();assert.equal(a.state().vy,0)
 const b=platform({...base,solids:[...base.solids,{x:10,y:32,w:100,h:10}]})
 const clipped=[]
 for(let i=0;i<70;i++){clipped.push(...b.step(1/120));assert(b.state().y>=67-1e-6)}
 assert(clipped.some(e=>e.type==='bump'))
 assert.throws(()=>platform({...base,solids:[{...base.solids[0],bounce:-5}]}))
})
const stall={cash:1,duration:20,target:6,earlyClose:true,recipes:[{id:'weave',cost:4,seconds:2,gives:{cloth:1}}],orders:[{id:'one',deposit:6,need:{cloth:1},price:10,ttl:9}]}
test('order advances fund the first craft and never count twice as sales or as a win',()=>{
 const m=market(stall)
 const start=m.state()
 assert.equal(start.deposits,6)
 assert.equal(start.cash,7)
 assert.equal(start.earnedCash,1)
 assert.equal(start.status,'playing')
 assert(m.craft('weave').ok)
 assert(!m.serve('one').ok)
 m.advance(2)
 const result=m.serve('one')
 assert.equal(result.balance,4)
 assert.equal(m.state().cash,7)
 assert.equal(m.state().deposits,0)
 assert.equal(m.state().sales,10)
 assert.equal(m.state().status,'won')
 assert(!m.serve('one').ok)
 assert.deepEqual(m.reset(),start)
 assert.throws(()=>market({...stall,orders:[{...stall.orders[0],deposit:11}]}))
})
test('expiration returns deposits exactly once and unfunded refunds end a shift',()=>{
 const m=market({...stall,orders:[{...stall.orders[0],at:3}]})
 assert.equal(m.state().cash,1)
 m.advance(11);assert.equal(m.state().cash,7)
 m.advance(1);assert.equal(m.state().cash,1)
 m.advance(7);assert.equal(m.state().deposits,0)
 assert.equal(m.drain().filter(e=>e.type==='refund').length,1)
 const short=market(stall)
 short.craft('weave');short.advance(9)
 assert.equal(short.state().status,'lost')
 assert.equal(short.state().reason,'debt')
 assert.equal(short.state().deposits,0)
})

test('deposits arriving when another expires are settled as one batch',()=>{
 const a={...stall.orders[0],ttl:5},b={...a,id:'two',at:5,ttl:12}
 for(const orders of [[a,b],[b,a]]){
  const m=market({...stall,orders})
  m.craft('weave');m.advance(5)
  assert.equal(m.state().cash,3);assert.equal(m.state().deposits,6)
  assert.equal(m.state().status,'playing')
  assert(m.serve('two').ok)
  assert.equal(m.state().cash,7)
 }
})
