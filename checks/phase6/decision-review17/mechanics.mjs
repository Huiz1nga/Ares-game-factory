// New synthetic positions only. No evaluation prompts, old tapes or author identities.
import assert from 'node:assert/strict'
import {createScene} from '../../../production/forge/tactics/index.mjs'
import {clockRate,edgeBuffer,advanceClock} from '../../../studio/forge/runtime.mjs'
const scenes=[
  ['ink','weight','think'],['alpine','weight','think'],['dusk','weight','think'],
  ['dusk','weight','steady'],['neon','snap','quick'],['ink','flow','watch']
]
const config=(seed,[world,feel,tempo]=scenes[0],pattern='switch')=>({
  engine:'tactics',world,feel,tempo,pattern,seed,difficulty:'normal',target:5
})
function start(c){
  const g=createScene(c),edges=edgeBuffer(),state=()=>g.snapshot()
  let debt=0
  function ticks(key,n){
    for(let i=0;i<n;i++){
      edges.push(key)
      // None of these clocks uses award time. One display interval = 1/60 s.
      debt=advanceClock(debt,clockRate(c,!!key,0)/60,dt=>{
        const k=edges.take()
        g.step(dt,{left:!!(k&1),right:!!(k&2),up:!!(k&4),down:!!(k&8),action:!!(k&16)})
      })
    }
  }
  const tap=key=>{ticks(key,2);ticks(0,5)}
  function choose(cell){
    const {cursor,turn,cols}=state()
    const dx=cell%cols-cursor%cols,dy=Math.floor(cell/cols)-Math.floor(cursor/cols)
    for(let n=0;n<Math.abs(dx);n++)tap(dx<0?1:2)
    for(let n=0;n<Math.abs(dy);n++)tap(dy<0?4:8)
    assert.equal(state().cursor,cell)
    tap(16)
    const s=state()
    assert.equal(s.turn,turn+1)
    return s
  }
  return {choose,ticks,state}
}
const legal=s=>[...new Set([...s.legal,s.waitCell])].sort((a,b)=>a-b)
function outcome({turn,score,hp,unit,foes,legal,status,last}){
  return {turn,score,hp,unit,foes,legal,status,last}
}
// Same two-step input sequences. Compare game consequences, not wall time or artwork.
function tree(config){
  const routes=[]
  for(const a of legal(start(config).state())){
    const first=start(config).choose(a)
    for(const b of legal(first)){
      const g=start(config)
      const s=g.choose(a),t=g.choose(b)
      routes.push([a,b,outcome(s),outcome(t)])
    }
  }
  return routes
}
for(const seed of [137,571,901]){
  const expected=tree(config(seed))
  for(const style of scenes.slice(1))assert.deepEqual(tree(config(seed,style)),expected)
  console.log('seed',seed,'all',scenes.length,'settings agree on',expected.length,'legal two-turn paths')
}
const long=scenes.map(style=>{
  const g=start(config(137,style))
  g.ticks(2,18);g.ticks(0,8)
  return [style.join('/'),g.state().cursor]
})
// snap repeats with held counts 11 and 16 within the 18 display intervals.
assert.deepEqual(long.map(x=>x[1]),[18,18,18,18,20,19])
console.log('hold right 18 display frames, release 8:',long)
// Intercept now or wait. No way to change an already committed turn by idling.
for(const wait of [true,false]){
  const g=start(config(137)),s=g.state()
  const cell=wait?s.waitCell:s.foes[0].next[0]
  const a=g.choose(cell)
  g.choose(a.waitCell)
  const b=g.choose(a.waitCell)
  assert.deepEqual([a.score,b.hp],wait?[0,1]:[1,2])
  console.log('switch',cell,'score at turn 1',a.score,'hp at turn 3',b.hp)
}
// Existing alternative: put a light on an adjacent square one turn early.
// Look for both a success and a miss, with no immediate reward and the same second action.
const other=config(137,scenes[0],'pulse')
const results=[]
for(const cell of start(other).state().legal){
  const g=start(other)
  const a=g.choose(cell)
  if(a.score)continue
  const b=g.choose(a.waitCell)
  assert(b.cool.some(t=>t.cell===cell)&&!b.legal.includes(cell))
  results.push({cell,now:a.score,afterWait:b.score,lit:b.last.lit,cool:b.cool})
}
const success=results.find(x=>x.afterWait===1&&x.lit.includes(x.cell))
const miss=results.find(x=>x.afterWait===0)
assert(success&&miss)
console.log('pulse',JSON.stringify({success,miss}))
