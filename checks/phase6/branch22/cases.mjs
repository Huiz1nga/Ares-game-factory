import {readFileSync as read} from 'node:fs'
import {factory,buttons,displaySchedule} from '../../phase5c/playback.mjs'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {takeKit} from '../../../studio/highlights/portable/take.mjs'
import {explainers} from '../../../studio/highlights/portable/outcomes.mjs'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {digest} from '../../phase5/common.mjs'
import assert from 'node:assert/strict'
export const root=new URL('../../../',import.meta.url)
export const readCase=p=>JSON.parse(read(new URL(p,root),'utf8'))
export const dirs=["studio/orchard/counter22","checks/phase6/turn22","checks/phase6/veer22"]
import {differences} from '../../../studio/highlights/portable/differences.mjs'
export const ticks=runs=>runs.reduce((n,[,t])=>n+t,0)
export const kit=batonKit(),takes=takeKit()
export function run(c,scene,runs){
  const events=[[0,scene.snapshot().score]]
  let i=0
  for(const [m,n] of runs)for(let j=0;j<n;j++){
    scene.step(1/60,buttons(m));i++
    const s=scene.snapshot()
    if(s.score!==events.at(-1)[1])events.push([i,s.score])
  }
  return {schedule:displaySchedule(c,{runs,events},3),s:scene.snapshot()}
}
export async function item(dir){
  const {recipe,lead,clip,alternative,fork}=readCase(dir+'/example.json')
  const c=readRecipe(recipe).config,make=await factory(c)
  const track=kit.track(make(c))
  const before=run(c,track.scene,lead).s
  const after=run(c,track.scene,clip).s
  const auth=run(c,make(c),lead.concat(clip))
  const source=takes.prepare(make,c,kit,track.capture())
  const until=ticks(lead)+ticks(clip)
  const cut=source.select(until,ticks(clip))
  assert.deepEqual(before,cut.before)
  assert.deepEqual(after,cut.after)
  assert.deepEqual(auth.s,cut.after)
  assert.equal(cut.count,ticks(clip))
  const next=run(c,cut.start().scene,alternative)
  assert.equal(ticks(alternative),cut.count)
  assert.notEqual(digest(after),digest(next.s))
  const host=await makePortable(recipe),file=await makePortable(recipe,undefined,{take:cut.file})
  const stored=decodeReturn(file.html)
  assert.deepEqual(stored.take,cut.file)
  assert(!stored.point&&!stored.ticket&&!stored.discarded)
  const raw=(await import(new URL(dir+'/compare.mjs',root))).compare
  const compare=differences[c.engine],flatten=r=>r.flatMap(([m,n])=>Array(n).fill(m))
  assert.equal(compare.toString().replace('function '+c.engine+'(','function compare('),raw.toString())
  const control=flatten(clip),trial=flatten(alternative)
  assert.equal(control.findIndex((m,i)=>trial[i]!==m),fork)
  const branch=raw(c,after,next.s)
  assert.deepEqual(branch,compare(c,after,next.s))
  assert(branch?.detail&&branch.headline)
  assert.equal(raw(c,after,after),null)
  const suffix=v=>run(c,cut.branch(fork).scene,kit.pack(v.slice(fork),v.length-fork))
  const alt=suffix(trial),restore=suffix(control)
  assert.deepEqual(alt.s,next.s)
  assert.deepEqual(restore.s,after)
  const label=explainers[c.engine]?.(c,before,after)
  return {c,recipe,make,host,file,cut,auth,next,source,label,fork,branch,alt,restore,origin:cut.branch(fork).s,
    same:run(c,cut.start().scene,clip),clip,lead,alternative}
}
