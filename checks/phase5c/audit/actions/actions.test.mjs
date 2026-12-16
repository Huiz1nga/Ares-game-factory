// Fabricated states, not application fixtures. No files, historical questions or application tests read.
import test from 'node:test'
import assert from 'node:assert/strict'
import {change,circuitScore} from './events.mjs'
import {contracts,current,pending,validate} from './contracts.mjs'
import {probe,contrastConfig,shiftPress} from './probe.mjs'
import {effects,group,secondary,receiptKey} from './reduce.mjs'
import {jsonHash,hash} from '../draw.mjs'

const press=()=>({tick:1,edge:true,action:true})
test('9 current and 5 forward contracts are disjoint and fail closed',()=>{
  assert.equal(current.length,9);assert.equal(pending.length,5)
  assert.equal(Object.keys(contracts).length,14)
  for(const e of [...current,...pending])assert.throws(()=>validate(e,{status:'won',score:5,target:5}))
})
test('a story preview cannot bank a resource or a point, and a reply binds the actual actor',()=>{
  const committed={oil:3,rope:1,fox:2,owl:2},stock={...committed,fox:3}
  const a={phase:'choice',score:0,history:[],committed},b={...a,phase:'reply',stock,actor:1}
  assert.deepEqual(change('story',a,b,press()),['preview'])
  assert.throws(()=>change('story',a,{...b,score:1},press()))
  const c={...b,committed:stock,history:[{actor:1,delta:{oil:0,rope:0,fox:1,owl:0},correct:null}],score:1}
  assert.deepEqual(change('story',b,c,press()),['commit'])
  assert.throws(()=>change('story',{...b,actor:0},c,press()))
})
test('cursor motion, waiting and illegal turns have different evidence',()=>{
  const a={score:0,turn:0,cursor:3,waitCell:0,legal:[1],land:[0],buds:[1]}
  assert.deepEqual(change('tactics',a,{...a,cursor:1},press()),[])
  const last={cell:0,turn:1,earned:0}
  assert.deepEqual(change('tactics',a,{...a,turn:1,cursor:0,last},press()),['wait'])
  assert.throws(()=>change('tactics',a,{...a,turn:1,cursor:3,last:{...last,cell:3}},press()))
})
test('a real circuit move can illuminate two targets or lose both, disconnected declarations fail',()=>{
  const tile=(ports,source=0,goal=0)=>({ports,source,goal,partner:-1})
  const a={cols:3,rows:2,moves:0,limit:4,score:0,cursor:1,pattern:'sweep',
    tiles:[tile(2,1),tile(5,0,1),tile(8,0,1),tile(0),tile(0),tile(0)]}
  const b=structuredClone(a)
  b.tiles[1].ports=10;b.score=2;b.moves=1
  assert.equal(circuitScore(b),2)
  assert.deepEqual(change('circuit',a,b,press()),['rotate'])
  assert.deepEqual(change('circuit',b,{...a,moves:2},press()),['rotate'])
  assert.throws(()=>change('circuit',a,{...a,score:2},press()))
})
test('shop income without shipping and fabricated stock are rejected',()=>{
  const a={score:0,raw:0,goods:1,picked:2,produced:1,shipped:0,level:0,recipe:2,coins:5,
    upgrade:{invested:0,wood:0},order:{units:1,reward:4,accepted:true},spent:0,revenue:0,selected:2}
  const b={...a,goods:0,coins:9,revenue:4,shipped:1,score:1}
  assert.deepEqual(change('workshop',a,b,press()),['deliver'])
  assert.throws(()=>change('workshop',a,{...b,goods:1},press()))
  assert.throws(()=>change('workshop',a,{...b,coins:12},press()))
})
test('cue, movement, rebound and delayed delivery are separate edges',()=>{
  const ctx=press()
  const a={phase:'window',score:0,round:2,charge:1,requiredCharge:1,requiredAim:1,earlyWindow:3,lateWindow:4,hp:2}
  const b={...a,phase:'return',aim:1,beatOffset:0}
  const c={...b,phase:'cheer',score:1,charge:0}
  assert.throws(()=>change('duel',a,{...b,aim:-1},ctx))
  assert.throws(()=>change('duel',b,c,ctx))
  assert.deepEqual(change('duel',a,b,ctx),['return'])
  assert.deepEqual(change('duel',b,c,ctx),['resolve'])
})
test('deck cannot keep the spent card or mint energy',()=>{
  const card={id:1,cost:1},draw={id:2,cost:0}
  const a={phase:'play',score:0,selected:0,plays:0,hand:[card],drawPile:[draw],discard:[],deckSize:2,
    energy:2,generated:0,light:0,need:3,spent:0,recovered:0,overflow:0}
  const b={...a,hand:[draw],drawPile:[],discard:[card],plays:1,spent:1,generated:3,energy:1,score:1,last:{id:1}}
  assert.deepEqual(change('deck',a,b,press()),['spend'])
  assert.throws(()=>change('deck',a,{...b,hand:[card]},press()))
  assert.throws(()=>change('deck',a,{...b,energy:2},press()))
})
test('the pre-click target must be both exposed and actually within reach',()=>{
  const a={x:2,y:3,tick:1,radius:2,subject:{x:3,y:3},visible:true,aligned:true,ready:true,focus:1,score:0,clicks:0,captured:[]}
  const b={...a,score:1,clicks:1,captured:[{x:3,y:3,tick:1}]}
  assert.deepEqual(change('aim',a,b,press()),['capture'])
  assert.throws(()=>change('aim',{...a,visible:false},b,press()))
  assert.throws(()=>change('aim',{...a,x:10},b,press()))
})
test('a placed item must be adjacent, authorized and occupy only its destination',()=>{
  const a={score:0,turn:0,board:[1,null,null,null],available:[1,2,3],cols:2,request:{at:0,kind:3},decor:[]}
  const b={...a,score:1,turn:1,cursor:1,board:[1,3,null,null],decor:[{cell:1}]}
  assert.deepEqual(change('collect',a,b,press()),['place'])
  assert.throws(()=>change('collect',a,{...b,cursor:3},press()))
  assert.throws(()=>change('collect',a,{...b,board:[1,3,3,null]},press()))
})
const config={engine:'pulse',seed:42,target:5,difficulty:'normal',pattern:'sweep',world:'alpine',feel:'flow'}
function rhythm(c){
  const beats=c.pattern==='sweep'?[25,66,101,144,181]:[36,80,107,159,200]
  let tick,held,hits
  function reset(){tick=hits=0;held=false}
  reset()
  function snapshot(){return {beatIndex:hits,beatFrame:beats[hits]??250,inputWindow:c.feel==='flow'?4:1,lane:0,cueLane:0,
    hits,misses:0,combo:hits,target:5,score:hits,status:hits===5?'won':'playing'}}
  return {reset,snapshot,step(dt,input){
    tick++
    if(input.action&&!held&&Math.abs(tick-beats[hits])<=snapshot().inputWindow)hits++
    held=input.action
  }}
}
const timingRun=()=>probe(rhythm,config,(s,t)=>s.beatFrame===t+1?16:0)
test('timing probes retain shifted last hits, reject off-beat, and measure the effective window',()=>{
  const r=timingRun()
  assert.equal(r.offBeat,0)
  assert.equal(r.timing.changes,2)
  assert.equal(shiftPress([0,16],4).at(-1),16)
  assert.throws(()=>change('pulse',{score:0,beatIndex:0,beatFrame:8,inputWindow:1},{score:1},press()))
})
test('an effect needs both structural and pixel evidence and exactly one ablated slot',()=>{
  const r=timingRun(),strong={distance:[.31,.4,.45]},weak={distance:[.05,.14,.06]}
  const v={engine:'pulse',stable:true,pixels:strong,structural:weak}
  assert.equal(effects(r,v).art,false)
  assert.equal(effects(r,{...v,structural:strong}).art,true)
  r.controls.world={...contrastConfig(config,'world'),seed:43}
  assert.throws(()=>effects(r,v))
})
test('clustering is invariant to engine and cosmetic aliases',()=>{
  const a=timingRun(),b={...a,title:'B',world:'ink',engine:'invented',seed:197}
  assert.equal(group([a,b]).unique,1)
  assert.equal(group([]).largest,null)
})
test('missing rows, untrusted app outputs, wrong order and duplicate submissions never earn credit',()=>{
  const frame=Array.from({length:1000},(_,i)=>jsonHash(['fake',i])),build=jsonHash('version')
  const r={n:1,build,request:frame[0],probe:timingRun(),status:'ready',labels:['direct','direct','rule']}
  const reviewer={build,index:[],indexHash:jsonHash([]),reader:()=>null}
  const a=secondary(frame,[r],reviewer)
  assert.equal(a.missing,999);assert.equal(a.secondaryVerified,0)
  assert.throws(()=>secondary(frame,[r,r],reviewer))
  const proof={distance:[.5,.6,.7]}
  r.visual={engine:'pulse',stable:true,pixels:proof,structural:proof}
  const store=new Map()
  const put=x=>{const data=Buffer.from(JSON.stringify(x)),h=hash(data);store.set(h,data);return h}
  const refs=['independentCapture','threeRoles','controlIntegrity','objective','replay','geometry',
    'inputResponse','play/direct','art/direct','feel/rule','originalOrder','rhythmWindow']
  const index=refs.map(kind=>put({ticket:receiptKey(build,1,frame[0],jsonHash(r),kind),files:[put(['fake',kind])],
    basis:'isolated mock',verdict:'verified'}))
  const valid={build,index,indexHash:jsonHash(index),reader:key=>store.get(key)}
  const b=secondary(frame,[r],valid)
  assert.equal(b.originalWithRules,1);assert.equal(b.originalDirect,0)
  assert.equal(secondary(frame,[{...r,request:frame[2]}],valid).secondaryVerified,0)
  assert.equal(secondary(frame,[{...r,labels:['direct','direct','direct']}],valid).secondaryVerified,0)
})

