import {read,get,hash,once} from './shared.mjs'
import {clockRate} from '../../studio/forge/runtime.mjs'
import {createScene as story} from '../../production/forge/story/index.mjs'
import assert from 'node:assert/strict'
const f=get('frozen.json')
assert.equal(hash(f),get('seal.json').sha256)
for(const file of ['studio/forge/runtime.mjs','production/forge/story/index.mjs']){
  assert.equal(hash(read('../../'+file)),f.versions[file],'Clock or story implementation changed since capture')
}
const rates=c=>[clockRate(c,false,0),clockRate(c,true,0),clockRate(c,true,80)]
const tc=f.entries.filter(x=>x.ticket.startsWith('TC')).map(x=>{
  const c=x.before.config
  const same=x.branches.find(b=>b.config.feel===c.feel)
  return [x.ticket,c.tempo,c.feel,rates(c),rates(same.config)]
})
const voice=f.entries.filter(x=>x.slot===2).flatMap(x=>x.branches.map(b=>{
  const conf=b.story.config
  const scene=story(conf)
  const {confirmWindow}=scene.snapshot()
  const ms=Math.round(confirmWindow*1000/60)
  const userMessage=b.story.effect
  const matches=Number.isFinite(ms)&&(ms===0?userMessage.includes('立即'):userMessage.includes(String(ms)))
  return [x.ticket,b.value,confirmWindow,matches]
}))
const result={batch:hash(f),rates:tc,story:voice}
if(process.argv[2]==='--lock')once('probes.json',result)
else assert.equal(hash(get('probes.json')),hash(result))
console.log('Sampled tempo rates changed:',tc.filter(x=>hash(x[3])!==hash(x[4])).length,'of',tc.length)
console.log('Story response checks:',voice.filter(x=>x[3]).length,'of',voice.length)
