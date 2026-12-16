// Same-frame diagnostic, not an independent estimate of performance.
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync} from 'node:fs'
import {sample,seed} from './sample.mjs'
import {digest} from './corpus.mjs'
import {sceneryFor} from './index.mjs'

const raw=readFileSync(new URL('judgments.txt',import.meta.url),'utf8').replace(/^\uFEFF/,'').trim().replace(/\r\n/g,'\n')
const frame=sample(), labels=raw.split('\n')
assert.equal(frame.length,labels.length)
const counts={initial:{},vetoed:{},retained:{},abstain:{}}, risks=[], misses=[]
function count(group,rating) {counts[group][rating]=(counts[group][rating]??0)+1}
const entries=frame.map(({ticket,r,choice,status,hits,ignored,guard},i)=>{
  const [key,rating,reason]=labels[i].split(' ')
  assert.ok(key===ticket&&reason&&rating.length===1&&(choice?'SWX':'KFU').includes(rating))
  const kept=sceneryFor(r)
  assert.equal(Boolean(kept),Boolean(choice&&!guard))
  if(choice){
    count('initial',rating)
    count(guard?'vetoed':'retained',rating)
    if(kept&&rating!=='S')risks.push(ticket)
  }else{
    count('abstain',rating)
    if(rating==='F')misses.push(ticket)
  }
  const spans=(choice?[choice]:hits.length?hits:ignored).map(h=>[h.field,h.at,h.size,h.code])
  return [ticket,r.steamId,status,spans,rating,guard||kept?.motif||null]
})
const summary={seed,size:frame.length,counts,risks,misses,judgmentsSHA256:digest(raw),frameSHA256:digest(JSON.stringify(entries.map(x=>x.slice(0,4))))}
const artifact=JSON.stringify({...summary,columns:['ticket','app','initial','spans','rating','decision'],entries},null,0)+'\n'
const file=new URL('review.json',import.meta.url)
if(process.argv[2]==='--save')writeFileSync(file,artifact,'utf8')
else assert.equal(readFileSync(file,'utf8').replace(/\r\n/g,'\n')===artifact,true,'Review inputs changed')
console.log(summary)
