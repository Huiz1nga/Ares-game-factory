// Secondary diagnostic. Never used to pick the product's lines or count a first-use success.
import {cards,read,sha,save} from './common.mjs'
import {parseIdea,plan} from '../../../studio/forge/all.mjs'
import {games} from '../../../fusion/weave/components.mjs'
import assert from 'node:assert/strict'
const obs=JSON.parse(read('observations.json'))
for(const [f,digest] of Object.entries(obs.versions))if(f.endsWith('.mjs')&&!f.endsWith('/app.mjs'))assert.equal(sha(read('../../../'+f)),digest,f+' changed. Keep the previous diagnostic separate.')
function check(text){
  const s=parseIdea(text)
  if(!s.matched)return {state:'stopped',problem:s.problem||''}
  const p=plan(s.ids,{picks:s.picks,difficulty:s.difficulty})
  const v=p.selections[0]
  return {state:p.status,play:v?.key||null,action:v?games[v.engine].variants[v.pattern]:null}
}
const variants=[]
for(const {id,idea} of cards){
  const parts=idea.split(/[，。！？；]/).filter(Boolean)
  const neg=t=>/^(?:也?不想|也?不要|也?不用|别)/.test(t)
  const kept=parts.filter(t=>!neg(t))
  if(kept.length===parts.length)continue
  const before=check(idea),rejoined=check(parts.join('，')),after=check(kept.join('，'))
  const seen=obs.items.find(r=>r.id===id)
  assert.equal(before.state,seen.plan?.status||'stopped')
  assert.equal(before.play,seen.actual?.keys[0])
  variants.push({id,excluded:parts.filter(neg),before,rejoined,after})
  console.log(id,before.state,rejoined.state,after.state,after.play)
}
if(process.argv.includes('--check'))assert.deepEqual(JSON.parse(read('contrast.json')),variants)
else save('contrast.json',variants)
