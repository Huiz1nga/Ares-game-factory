// 两个真实组件，只操作公开接口。按键间隔为 10 帧，首帧按下，随后松开 9 帧。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createScene as makeStory} from '../../../production/forge/story/index.mjs'
import {createScene as makeIdle} from '../../../production/forge/idle/index.mjs'
import {engines,linkFor,judge} from './pairing.mjs'
for(const engine of engines()){
 const url=new URL('../../../production/forge/'+engine+'/index.mjs',import.meta.url)
 assert.ok(readFileSync(url,'utf8').includes('export function createScene('))
 assert.ok(linkFor({engine}).later)
}
assert.equal(engines().length,25)
function tap(g,key){
 g.step(1/60,key?{[key]:true}:{})
 for(let j=1;j<=9;j++)g.step(1/60,{})
 return g.snapshot()
}
let n=0,discountedButShort=0,sample={}
for(const world of ['ink','dusk','neon','alpine'])for(const seed of [1,41,367,1801,8390,9999]){
 const base={world,seed,pattern:'pulse',target:3,feel:'snap',difficulty:'easy'}
 const story=['left','right'].map(first=>{
  const g=makeStory({...base,engine:'story'})
  const start=JSON.stringify(g.snapshot())
  tap(g,first)
  const follow=Array(4).fill('action')
  const s=follow.map(k=>tap(g,k)).at(-1)
  assert.equal(s.score,2)
  const costs=[0,1].map(actor=>{
   const opt=s.options.find(o=>o.actor===actor)
   assert.equal(opt.aided,s.memory.actor===actor)
   if(opt.aided&&opt.warning)discountedButShort++
   const cost=-(actor?opt.delta.rope:opt.delta.oil)
   assert.equal(cost,opt.aided?2:3)
   return cost
  })
  return {start,first,follow,carry:s.memory.actor,effect:costs.join('/')}
 })
 assert.equal(judge(...story).ok,true)
 const idle=['action',''].map(key=>{
  const g=makeIdle({...base,engine:'idle'})
  const start=JSON.stringify(tap(g,'action'))
  tap(g,key)
  const follow=['right','action','right','action']
  const [,burst,,last]=follow.map(k=>tap(g,k))
  assert.equal(burst.heat,key?1:0)
  assert.equal(last.capacity,key?4:2)
  assert.equal(last.heat,0)
  return {start,first:key||'wait',follow,carry:burst.heat,effect:last.capacity}
 })
 assert.equal(judge(...idle).ok,true)
 n++
 if(n===1){
  const short=a=>a.map(({start,...rest})=>rest)
  sample={base,story:short(story),idle:short(idle)}
 }
}
console.log(JSON.stringify({catalog:engines().length,actualEngineCount:2,pairedRunsPerEngine:n,individualRuns:4*n,discountedButShort,sample},null,2))
