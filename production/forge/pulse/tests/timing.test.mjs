import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
const base={engine:'pulse',world:'neon',feel:'snap',pattern:'pulse',difficulty:'normal',seed:73,target:3}
const dt=1/60
const scene=opts=>createScene({...base,...opts})
function until(g,t,key=false) {
  while(g.snapshot().tick<t && g.snapshot().status==='playing')g.step(dt,{action:key})
}
test('配置、零步长、公开快照隔离和离线模块',()=>{
  for(const [k,v] of Object.entries({seed:0,target:4,difficulty:'x',world:'y',feel:'q',pattern:'',engine:'drive'}))
    assert.throws(()=>scene({[k]:v}),TypeError)
  assert.throws(()=>scene({seed:9999.5}),TypeError)
  const g=scene(), initial=g.snapshot()
  const other=g.snapshot();other.next.start=0
  g.step(0,{action:true})
  assert.deepEqual(g.snapshot(),initial)
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/\b(?:document|window|import|eval|fetch|WebSocket|XMLHttpRequest|requestAnimationFrame|setTimeout|setInterval|localStorage)\b|Math\.random/)
  assert.equal(src.match(/\bexport\b/g).length,1)
})
test('前后判定窗均含等号，超出一帧失败。手感确实影响相同输入',()=>{
  function strike(feel,delta,difficulty='normal'){
    const g=scene({feel,difficulty})
    until(g,g.snapshot().next.start+delta-1)
    g.step(dt,{action:true})
    return g.snapshot()
  }
  for(const feel of ['snap','weight','flow'])for(const difficulty of ['easy','normal','hard']){
    const a=scene({feel,difficulty}).snapshot()
    for(const sign of [-1,1]){
      const windowTicks=sign<0?a.earlyTicks:a.lateTicks
      assert.equal(strike(feel,sign*windowTicks,difficulty).hits,1)
      assert.equal(strike(feel,sign*(windowTicks+1),difficulty).misses,1)
      assert.equal(strike(feel,sign*a.tightTicks,difficulty).perfect,1)
      assert.equal(strike(feel,sign*(a.tightTicks+1),difficulty).perfect,0)
    }
  }
  assert.deepEqual(['snap','weight','flow'].map(f=>[strike(f,-7).hits,strike(f,8).hits]),[[0,0],[0,1],[1,0]])
  const g=scene()
  until(g,140);g.step(dt,{action:true})
  assert.equal(g.snapshot().accuracy,.6)
})
test('长音必须按下再松开，松早松晚都消耗一次生命',()=>{
  for(const delta of [-7,-6,0,6,7]){
    const g=scene({pattern:'sweep'}),{start,end}=g.snapshot().next
    until(g,start-1);until(g,end+delta-1,true)
    assert.equal(g.snapshot().hits,0)
    assert.equal(g.snapshot().holding,true)
    g.step(dt,{})
    const s=g.snapshot()
    assert.equal(s.holding,false)
    assert.equal(s.hits,Number(Math.abs(delta)<=6))
    assert.equal(s.lives,3-Number(Math.abs(delta)>6))
    if(delta===-7)assert.equal(s.last,'short')
    if(delta===7)assert.equal(s.last,'over')
  }
})
test('双按与错侧不能得分，连击只补两次。seed 改谱，换世界不改谱',()=>{
  for(const both of [false,true]){
    const g=scene({pattern:'switch'}), {start,key}=g.snapshot().next
    until(g,start-1);g.step(dt,{left:both||key==='right',right:both||key==='left'})
    const s=g.snapshot()
    assert.deepEqual([s.misses,s.last,s.combo,s.hits],[1,'wrong',0,0])
  }
  function run(options) {
    const g=scene({pattern:'switch',target:7,...options}), drive=makeDriver(), notes=[]
    let s=g.snapshot()
    while(s.status==='playing'&&s.tick<3500) {
      if(s.next.ticksUntil===1)notes.push([s.next.start,s.next.key])
      g.step(dt,[0,5,10].includes(s.next.id)?{}:drive(s,s.tick));s=g.snapshot()
    }
    assert.deepEqual([s.status,s.misses,s.repairs,s.lives],['won',3,2,2])
    return notes
  }
  assert.deepEqual(run({}),run({world:'ink'}))
  assert.notDeepEqual(run({}),run({seed:9999}))
})
function rig(){
  const nodes=new Set(),events=[], clock={value:0}
  const param={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}}
  const node=()=>({gain:{...param},frequency:{...param},connect(){nodes.add(this)},disconnect(){nodes.delete(this)},
    start(t){events.push([clock.value,t])},stop(){}})
  return {nodes,events,clock,ctx:{destination:{},get currentTime(){return clock.value},state:'running',createOscillator:node,createGain:node}}
}
test('合成器 · 启停、无重复排程、暂停清空、跨上下文和重置',()=>{
  const g=scene(), a=rig(), b=rig()
  assert.equal(g.audio(null,true),false)
  assert.equal(g.audio(a.ctx,true),true)
  const before=a.events.length
  assert.ok(before>0)
  g.audio(a.ctx,true);assert.equal(a.events.length,before)
  for(let i=1;i<=130;i++){a.clock.value=i/60;g.step(dt,{})}
  assert.ok(a.events.length>before)
  assert.ok(a.events.every(([t,when])=>when>=t && when<=t+.090001))
  g.audio(b.ctx,true);assert.equal(a.nodes.size,0)
  b.ctx.state='suspended';g.step(dt,{});assert.equal(b.nodes.size,0)
  b.ctx.state='running';g.reset();assert.ok(b.nodes.size>0)
  g.audio(b.ctx,false);assert.equal(b.nodes.size,0)
  assert.equal(g.audio({state:'closed'},true),false)
  g.dispose();g.dispose()
  assert.equal(g.audio(a.ctx,true),true)
  g.dispose();assert.equal(a.nodes.size,0)
})
test('四世界三路线三速度合成与静音逐帧同局，含错拍和恢复',()=>{
  for(const world of ['alpine','neon','dusk','ink'])for(const pattern of ['pulse','sweep','switch'])
    for(const difficulty of ['easy','normal','hard']){
      const opt={world,pattern,difficulty}, a=rig(), on=scene(opt), off=scene(opt), play=makeDriver(opt)
      assert.ok(on.audio(a.ctx,true))
      let s=off.snapshot()
      while(s.status==='playing'&&s.tick<1800){
        const input=s.next.id===2?{}:play(s,s.tick)
        a.clock.value=(s.tick+1)/60
        on.step(dt,input);off.step(dt,input)
        s=off.snapshot();assert.deepEqual(on.snapshot(),s)
      }
      assert.equal(s.status,'won');assert.ok(a.events.length>20)
      on.dispose();assert.equal(a.nodes.size,0)
    }
})
