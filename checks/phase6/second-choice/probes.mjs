import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {clockRate} from '../../../studio/forge/runtime.mjs'
import {wrapGoal} from '../../../production/goals/index.mjs'
import {decorate} from '../../../studio/forge/finish.mjs'
const {rows}=JSON.parse(readFileSync(new URL('evidence.json',import.meta.url),'utf8'))
function press(scene,k,n=1,r=7){
  for(let j=0;j<n+r;j++)scene.step(1/60,j<n&&k?{[k]:true}:{})
}
async function pair(rule,run,check){
  const row=rows.find(x=>x.action&&x.b.key===rule)
  assert.ok(row)
  const c=row.b.config
  const create=decorate(wrapGoal((await import('../../../production/forge/'+c.engine+'/index.mjs')).createScene))
  const states=[false,true].map(alt=>run(create(c),alt,row))
  check(...states)
  console.log(JSON.stringify({num:row.num,rule,states}))
}
// Game ticks, not elapsed wall time. Never mutates the snapshot.
await pair('merge.pulse',(s,alt)=>{
  const start=s.snapshot()
  const pos=start.cursor
  const value=start.board[pos]
  const directions=[['left',-1],['down',start.cols],['right',1],['up',-start.cols]]
  const adjacent=i=>directions.map(([k,d])=>[k,i+d]).filter(([,j])=>j>=0&&j<start.board.length&&Math.abs(i%start.cols-j%start.cols)<=1)
  const wrong=adjacent(pos).find(([,j])=>start.board[j]!==value)
  const path=adjacent(pos).filter(([,j])=>start.board[j]===value)
    .flatMap(([key,j])=>adjacent(j).filter(([,end])=>end!==pos&&start.board[end]===value).map(([k])=>[key,k]))
  const keys=alt?['action',...path[0],'action']:['action',wrong[0]]
  for(const k of keys)press(s,k)
  const {event,moves,score,cleared,board}=s.snapshot()
  return {keys,event,moves,score,cleared,sameBoard:start.board.every((x,i)=>x===board[i])}
},(a,b)=>{assert.ok(a.sameBoard&&a.event==='blocked'&&!a.moves);assert.ok(b.cleared>=3&&b.score>0)})
await pair('dispatch.switch',(s,alt)=>{
  press(s,'action',1,30)
  press(s,alt?'left':null,1,30)
  press(s,'action',1,221)
  const {dispatches,lanes,hint,tick}=s.snapshot()
  return {tick,dispatches,stock:lanes.slice(0,2).map(x=>x.stock),hint}
},(a,b)=>{assert.equal(a.dispatches,2);assert.equal(b.dispatches,2);assert.ok(a.stock.includes(0)&&b.stock.every(n=>n>0))})
await pair('quest.switch',(s,alt)=>{
  press(s,alt?'right':null,1,26)
  press(s,'action',1,24)
  press(s,'action',16,0)
  const {active,height,jumps}=s.snapshot()
  return {trait:active.at(-1).trait,height,jumps}
},(a,b)=>{assert.equal(a.jumps,1);assert.equal(b.jumps,1);assert.notEqual(a.height,b.height)})
await pair('pulse.pulse',(s,alt,row)=>{
  const wait=s.snapshot().next.ticksUntil-1
  const early=alt?13:0
  press(s,null,wait-early,0)
  press(s,'action',1,26+early)
  const {hits,misses,last}=s.snapshot()
  return {early,hits,misses,last,before:clockRate(row.a.config,true,0),after:clockRate(row.b.config,true,0)}
},(a,b)=>{assert.ok(a.hits&&!a.misses&&b.misses&&!b.hits);assert.equal(a.after,1)})

