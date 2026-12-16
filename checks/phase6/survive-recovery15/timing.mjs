// Complementary fixed-step check of the *published* checkpoint, not a reconstruction
// of the real browser clock. Consume only the public feed URL and production API.
import assert from 'node:assert/strict'
import {lookup} from '../../../studio/highlights/model.mjs'
import {moments,momentTime} from '../../../studio/highlights/moments.mjs'
import {takeOver} from '../../../studio/highlights/takeover.mjs'
import {createScene} from '../../../production/forge/survive/index.mjs'
import {coachFor} from '../../../studio/forge/coach.mjs'
import {origin,sha} from './browser.mjs'

const post=lookup.get('clip-91'),moment=moments.get(post.id)
const url=new URL(post.base+'timeline.json',origin+'/studio/highlights/')
assert.equal(url.origin,origin)
const response=await fetch(url,{redirect:'error'})
assert.ok(response.ok)
const bytes=Buffer.from(await response.arrayBuffer())
const {scene,tick}=takeOver(createScene,post,JSON.parse(bytes),momentTime(moment))
const coach=coachFor(post.config.engine), samples=[]
let previous
for(let frame=0;frame<=120;frame++){
  const s=scene.snapshot()
  const tip=coach(post.config,s,'playing')
  const text=tip?.text||s.hint
  if(previous!==text||s.status!=='playing')samples.push({frame,status:s.status,hp:s.hp,score:s.score,
    invSeconds:+s.inv.toFixed(3),cooldownSeconds:+s.cooldown.toFixed(3),advice:tip?.kind??null,text})
  previous=text
  if(s.status!=='playing')break
  scene.step(1/60,{})
}
console.log(JSON.stringify({url:url.href,sha256:sha(bytes),tick,input:'none',samples},null,2))
assert.equal(tick,moment.tick)
assert.equal(samples[0].hp,1)
assert.equal(samples[0].score,1)
assert.equal(samples.at(-1).status,'lost')
