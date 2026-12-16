// Simulate just the closed A branch locally. Never patch the host, evaluate
// remote code, write back a grade, or treat branch acceptance as integration.
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {localizedWitness} from '../store-zh/index.mjs'
import {candidates,reviewCandidates} from './index.mjs'
import {consequenceWitness,reviewWitness} from './witness.mjs'

const all=process.argv.includes('--all')
const list=all?reviewCandidates:candidates
const check=all?reviewWitness:consequenceWitness
const probes=[
  v=>v.rule+='x',v=>v.source+='x',v=>v.origin+='x',v=>v.reason+='x',v=>v.limit+='x',
  v=>v.cues.push('新增'),v=>v.rank=1,v=>v.confidence='partial',v=>v.engine+='x',v=>v.pattern+='x',
  v=>v.witness.relation+='x',v=>v.witness.words[0]+='x',v=>v.witness.words.reverse(),
  v=>v.store.appid++,v=>v.store.digest='0'.repeat(64),v=>v.store.locale='wrong',
  v=>v.store.evidence[0].at++,v=>v.store.evidence[0].size++,v=>v.store.evidence[0].code+='x',
  v=>v.store.lang='wrong',v=>v.store.evidence.push(v.store.evidence[0]),
  v=>v.store.evidence=null,v=>v.tempo=2,v=>v.feel='snap',v=>v.world='ink'
]
let claims=0,host=0,dropped=0
for(const r of records){
  for(const x of list(r)){
    claims++
    const words=check(r,0,x)
    assert.deepEqual(words,x.witness.words)
    assert.notEqual(words,x.witness.words)
    const live=localizedWitness(r,0,x)
    if(live.length){
      assert.deepEqual(live,words)
      host++
    }
    for(const s of [1,2])assert.deepEqual(check(r,s,x),[])
    assert.deepEqual(check({...r,steamId:r.steamId+100},0,x),[])
    for(const mutate of probes){
      const y=structuredClone(x)
      mutate(y)
      assert.deepEqual(check(r,0,y),[])
      dropped++
    }
  }
}
assert.ok(claims)
console.log({claims,localMatched:claims,wrongSlotRejected:2*claims,wrongProductRejected:claims,
  tamperedRejected:dropped,currentHostMatched:host})
if(process.argv.includes('--require-host'))assert.equal(host,claims,'Main A prefix has not been registered yet')
