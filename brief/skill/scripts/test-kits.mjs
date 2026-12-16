import {test} from 'node:test'
import assert from 'node:assert/strict'
import '../kits/runtime.js'
import '../kits/grid.js'
import '../kits/platform.js'
import '../kits/market.js'
const {grid,platform,market,seed} = globalThis.ZC
const board=['######','#-.-.#','#-$-$#','#--@-#','######']
test('grid solves, replays, restores, rejects after a win',()=>{
 const g=grid({map:board}),init=g.state(),a=g.solve()
 assert.equal(a.result,'solved');assert.deepEqual(g.state(),init)
 const snapshots=[]
 for(const d of a.path){snapshots.push(g.state());assert(g.move(d).ok)}
 assert.equal(g.state().matched,2);assert.equal(g.state().status,'won')
 assert(!g.move('R').ok)
 for(const state of snapshots.reverse()){assert(g.undo());assert.deepEqual(g.state(),state)}
 assert(!g.undo());assert.deepEqual(g.reset(),init)
})
test('grid prevents wrap, rejects walls and double pushes, copies output',()=>{
 const g=grid({map:['@$$','-..']})
 const bad=g.state();bad.boxes.pop();bad.player.x=9
 for(const d of ['L','R','U','constructor','_',''])assert(!g.move(d).ok)
 assert.equal(g.state().boxes.length,2);assert.equal(g.state().moves,0);assert(!g.undo())
 g.move('D');assert(!g.move('L').ok)
})
test('grid supports optional steps, locks, collectibles and exit',()=>{
 const g=grid({map:['@DE','k#o','---'],maxMoves:6})
 assert(!g.move('R').ok)
 const a=g.solve()
 assert.equal(a.result,'solved')
 assert.equal(a.path.length,6);assert.equal(a.path[0],'D')
 for(const d of a.path)g.move(d)
 assert.equal(g.state().status,'won')
 assert.equal(g.state().moves,6)
 assert.equal(grid({map:['@DE','k#o','---'],maxMoves:5}).solve().result,'unsolvable')
})
test('grid distinguishes proof, exhausted budget and a recoverable fail',()=>{
 assert.equal(grid({map:['$@','-.']}).solve().result,'unsolvable')
 assert.equal(grid({map:board}).solve({limit:1}).result,'budget')
 const g=grid({map:['@!E','---']});g.move('R')
 assert.equal(g.state().reason,'hazard');assert(g.undo())
 assert.equal(g.solve().path,'DRRU')
 const b=grid({map:['@-E','---'],maxMoves:2,allowUndo:false});b.move('D');b.move('R')
 assert.equal(b.state().reason,'limit');assert(!b.undo())
 assert.equal(b.reset().status,'playing')
})
test('grid rejects malformed maps and impossible invariants',()=>{
 for (const map of [['@','--'],['@o','$-'],['@D','-E'],['@@','..'],['-@','--'],['@E','@?']])assert.throws(()=>grid({map}))
})
const flat={width:1070,killY:660,start:{x:40,y:400},solids:[{x:0,y:400,w:1070,h:100}],exit:{x:1000,y:300,w:40,h:100}}
function run(opts,seconds,hz,input){
 const game=platform(opts),events=[]
 for(let i=0;i<Math.round(seconds*hz);i++)events.push(...game.step(1/hz,input(i/hz)))
 return {state:game.state(),events}
}
test('platform step is stable at 30, 60 and 120 Hz and variable height is meaningful',()=>{
 const f=t=>({axis:1,jump:t<0.5})
 const a=run(flat,1,30,f)
 for(const hz of [60,120])assert.deepEqual(run(flat,1,hz,f),a)
 assert.deepEqual(a.events.map(e=>e.type),['jump','land'])
 const height=cut=>run(flat,.32,120,t=>({jump:t<cut})).state.y
 assert(height(.6)+45 < height(.06))
})
test('platform has coyote grace and no accidental midair jump',()=>{
 const land={...flat,solids:[{x:0,y:400,w:68,h:100}]}
 const f=t=>run(land,.6,120,i=>({axis:1,jump:i>=t})).events
 assert(f(.25).some(e=>e.type==='jump'))
 assert(!f(.42).some(e=>e.type==='jump'))
})
test('jump buffer fires once when pressing before landing, and very short taps survive',()=>{
 const land={...flat,start:{x:40,y:300}}
 const a=run(land,.6,120,t=>({jump:t>=.26}))
 assert.deepEqual(a.events.map(e=>e.type),['land','jump'])
 const b=platform(flat);b.step(.001,{press:true})
 assert.equal(b.step(.009)[0].type,'jump')
})
test('platform resolves ceilings, walls and one-way floors',()=>{
 const overhead={x:0,y:300,w:80,h:10}
 const a=run({...flat,solids:[...flat.solids,overhead]},.8,60,()=>({jump:true}))
 assert.deepEqual(a.events.map(e=>e.type),['jump','bump','land'])
 const b=run({...flat,solids:[...flat.solids,{...overhead,oneWay:true}]},.85,60,()=>({jump:true}))
 assert.equal(b.state.y,300)
 const c=run({...flat,solids:[...flat.solids,{x:200,y:300,h:100,w:2}],speed:1800,accel:80000},.7,60,()=>({axis:1}))
 assert.equal(c.state.x,187)
})
test('platform checkpoint restore, item policy and full reset',()=>{
 const flags=[{x:150,y:360,w:20,h:40,spawn:{x:165,y:400}}],items=[{x:225,y:370,w:15,h:30}]
 const hazards=[{x:275,y:395,w:20,h:5}]
 for(const keepItems of [true,false]){
  const a=platform({...flat,flags,items,hazards,keepItems,lives:2});let ev=[]
  for(let i=0;i<150&&!ev.some(e=>e.type==='respawn');i++)ev.push(...a.step(1/120,{axis:1}))
  assert.deepEqual(ev.map(e=>e.type),['flag','item','fall','respawn'])
  assert.equal(a.state().x,165);assert.equal(a.state().collected.length,Number(keepItems))
  for(let i=0;i<120;i++)a.step(1/120,{axis:1})
  assert.equal(a.state().status,'lost');assert.equal(a.state().lives,0)
  assert.equal(a.reset().checkpoint,-1);assert.equal(a.state().deaths,0)
 }
})
test('platform locked exit and one-time success',()=>{
 const opts={...flat,exit:{x:120,y:370,w:10,h:30}}
 const a=run({...opts,items:[{x:800,y:370,w:10,h:20}]},1,60,()=>({axis:1}))
 assert.deepEqual(a.events.map(e=>e.type),['locked'])
 const b=run(opts,1,60,()=>({axis:1}))
 assert.deepEqual(b.events.map(e=>e.type),['won']);assert.equal(b.state.status,'won')
 assert.throws(()=>platform({...flat,start:{x:40,y:410}}))
})
const shop={stock:{fruit:3},cash:2,duration:20,goalOrders:2,target:10,
 recipes:[{id:'press',takes:{fruit:1},gives:{juice:1},cost:1,seconds:3}],
 orders:[{id:'first',at:1,need:{juice:1},price:5,ttl:9},{id:'second',at:8,need:{juice:1},price:6}],
 events:[{id:'rent',at:20,cost:1}]}
test('market transactions are atomic even for repeated taps and wrong offers',()=>{
 const g=market(shop)
 assert.equal(g.serve('first').reason,'inactive')
 assert(g.craft('press').ok)
 const before=g.state();before.jobs[0].gives.juice=900
 assert.equal(g.craft('press').reason,'busy');assert.equal(g.state().stock.fruit,2)
 g.advance(3);assert.equal(g.state().stock.juice,1)
 const s=g.state();assert.equal(g.serve('first',{juice:2}).reason,'wrong');assert.deepEqual(g.state(),s)
 assert(g.serve('first',{juice:1}).ok);assert(!g.serve('first').ok)
 assert.equal(g.state().cash,6);assert.equal(g.state().sales,5);assert.equal(g.state().stock.juice,0)
 assert(g.craft('press').ok);g.advance(5)
 assert(g.serve('second').ok);assert(g.state().reached)
 g.advance(12);assert.equal(g.state().cash,10);assert.equal(g.state().status,'won')
 assert.equal(g.craft('press').reason,'closed')
 assert.deepEqual(g.reset(),market(shop).state())
})
test('market timeline is stable across a pause, expiry at the boundary wins over delivery',()=>{
 const a=market(shop),b=market(shop);a.craft('press');b.craft('press')
 a.advance(20);for(let i=0;i<80;i++)b.advance(.25)
 assert.deepEqual(a.state(),b.state());assert.deepEqual(a.drain(),b.drain())
 assert.equal(a.state().status,'lost');assert.deepEqual(a.state().missed,['first','second'])
 b.reset();b.craft('press');b.advance(10)
 assert.equal(b.serve('first').reason,'inactive')
 assert.equal(b.state().stock.juice,1)
})
test('market debits, inventory and identifiers are checked',()=>{
 const g=market({...shop,stock:{fruit:0}})
 assert.equal(g.craft('press').reason,'stock')
 assert.equal(market({...shop,cash:0}).craft('press').reason,'funds')
 assert.throws(()=>market({...shop,recipes:[{id:'free',gives:{fruit:1}}]}))
 assert.throws(()=>market({...shop,stock:{constructor:12}}))
 assert.throws(()=>market({...shop,orders:[shop.orders[0],shop.orders[0]]}))
 assert.throws(()=>g.advance(-1))
})
test('separate seeded random streams reproduce independently',()=>{
 const a=seed(123),b=seed(123),fx=seed(9)
 for(let i=0;i<200;i++){fx();assert.equal(a(),b())}
})
