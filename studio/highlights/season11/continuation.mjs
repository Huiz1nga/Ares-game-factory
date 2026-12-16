// 三段编辑部续玩记录只用于证明片尾能接着玩，不属于视频，也不参与选段。
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {base,read,digest,decode,expand,pack} from './choreography.mjs'
import {clips} from './manifest.mjs'
import {takeOver} from '../takeover.mjs'
import {decorate} from '../../forge/finish.mjs'

const taps=(...actions)=>actions.flatMap(m=>[[m,3],[0,18]])
const routes=[
  taps(4,2,2,16,2,2,16),
  [[1,45],[2,31],[1,44],[2,51]].flatMap(([dir,n])=>[[0,80],[dir,n],[0,40],[16,66],[0,127]]),
  taps(1,1,16,16,1,16,16)
]
const timeline=read('timeline.json'),proof=read('choices.json'),origins=read('origins.json'),results=[]
for(const [i,c] of clips.entries()){
  const {createScene}=await import('../../../'+origins[i].component.path)
  const {scene,tick}=takeOver(decorate(createScene,false),{id:c.id,ids:c.recipe.ids,config:c.config,recipe:c.recipe},timeline,c.handoff.seek)
  assert.equal(tick,c.handoff.tick)
  for(const m of expand(proof[i].afterRuns))scene.step(1/60,decode(m))
  const opening=scene.snapshot()
  assert.equal(digest(opening),proof[i].endHash)
  assert.equal(opening.status,'playing')
  const events=[],pressed=[]
  let prior=opening
  for(const m of expand(routes[i])){
    assert.equal(prior.status,'playing')
    scene.step(1/60,decode(m))
    pressed.push(m)
    const s=scene.snapshot()
    if(s.score!==prior.score)events.push([c.lastTick+pressed.length,s.score])
    prior=s
    if(s.status!=='playing')break
  }
  assert.equal(prior.status,'won')
  assert.equal(prior.score,c.config.target)
  results.push({id:c.id,afterVideo:true,startsAfter:c.lastTick,startHash:digest(opening),runs:pack(pressed),events,
    tick:c.lastTick+pressed.length,score:prior.score,status:prior.status,finalHash:digest(prior)})
  console.log(c.id,'从接手点到片尾',opening.score,'→ 片外续玩',prior.score,prior.status)
}
if(process.argv.includes('--record'))writeFileSync(base('continuation.json'),JSON.stringify(results,null,2)+'\n')
else assert.deepEqual(results,read('continuation.json'))
