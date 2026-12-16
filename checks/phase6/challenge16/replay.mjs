// Internal diagnostic. No saved game object or memory patch is accepted.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {lookup} from '../../../studio/highlights/model.mjs'
import {takeOver} from '../../../studio/highlights/takeover.mjs'
import {moments} from '../../../studio/highlights/moments.mjs'
import {decorate} from '../../../studio/forge/finish.mjs'
import {createScene as workshop} from '../../../production/forge/workshop/index.mjs'
import {createScene as merge} from '../../../production/forge/merge/index.mjs'

export const path = file => new URL(file, import.meta.url)
export const read = file => readFileSync(path(file),'utf8')
export const hash = s => createHash('sha256').update(JSON.stringify(s)).digest('hex')
export const load = () => JSON.parse(read('sample.json'))
const cases = {89:workshop,92:merge}
export function pack(keys){
  const runs=[]
  for(const k of keys){
    assert(Number.isInteger(k)&&k>=0&&k<32)
    if(runs.at(-1)?.[0]===k)runs.at(-1)[1]++
    else runs.push([k,1])
  }
  return runs
}
export function apply(scene,runs){
  let n=0
  for(const [k,count] of runs){
    n+=count
    assert(Number.isInteger(count)&&count>0&&n<=3600)
    assert(Number.isInteger(k)&&k>=0&&k<32)
    const input={left:!!(k&1),right:!!(k&2),up:!!(k&4),down:!!(k&8),action:!!(k&16)}
    for(let i=0;i<count;i++)scene.step(1/60,input)
  }
  return scene.snapshot()
}
// Check a public film cut against the real takeover and a fresh run from zero.
export function cut(num, tick){
  const id='clip-'+num, p=lookup.get(id)
  const entry=JSON.parse(read('../../../studio/highlights/'+p.base+'timeline.json'))[id]
  const frame=tick===undefined?moments.get(id).frame:(tick-entry.firstTick)/entry.stride
  assert(Number.isInteger(frame)&&frame>=0&&frame<entry.frames)
  const factory=decorate(cases[num],false)
  const result=takeOver(factory,p,{[id]:entry},(frame+.5)/30)
  assert.equal(result.tick,tick??moments.get(id).tick)
  const runs=pack(entry.runs.flatMap(([key,n])=>Array(n).fill(key)).slice(0,result.tick))
  const s=apply(factory(p.config),runs)
  assert.deepEqual(s,result.scene.snapshot())
  return {id,config:p.config,tick:result.tick,frame,runs,scene:result.scene,s}
}
export function record(masks,seen){
  const c=cut(89), keys=pack(masks)
  assert.deepEqual(keys.filter(([k])=>k).map(([k])=>k),[16,1,1,16],'键序与可见操作不一致')
  assert.equal(keys.at(-1)[0],0,'未松手')
  const end=apply(c.scene,keys)
  assert.deepEqual(seen,end,'网页末帧不能由源切点和记录的按键重建')
  const {id,config,frame,tick,runs}=c
  return {version:1,id,config,frame,tick,hz:60,source:runs,keys,endTick:tick+masks.length,check:hash(end)}
}
export function replay(doc){
  const c=cut(89)
  const full=[...doc.source,...doc.keys]
  const state=apply(decorate(workshop,false)(doc.config),full)
  const expected=record(doc.keys.flatMap(([k,n])=>Array(n).fill(k)),state)
  assert.deepEqual(doc,expected,'记录不匹配，禁止从头开局冒充接手')
  const s=apply(c.scene,doc.keys)
  assert.deepEqual(s,state)
  assert.deepEqual([s.status,s.move,s.pending,s.selected,s.raw,s.goods,s.score,s.coins,s.level,s.order.units,s.regrow],
    ['playing',0,false,1,2,2,1,3,1,2,0])
  return c.scene
}
export const compact = s => [s.station,s.score,s.raw,s.goods,s.coins,s.revenue,s.event,s.serial]
export const branches = {
  ArrowLeft:{bit:1,want:['采果',1,5,2,3,4,'collected',9]},
  ArrowRight:{bit:2,want:['交单',2,2,0,17,18,'sold',9]}
}
