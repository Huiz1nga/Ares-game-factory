// Second reading, mixed sides. No training or runtime module imports this file.
import {frozen,save,group,readJson} from './frame.mjs'
import {get,read,sha} from '../role-match/source.mjs'
import {storeText} from '../role-match/language.mjs'
import {games} from '../../fusion/weave/components.mjs'
import assert from 'node:assert/strict'

const seed='decision-rank.12M.1'
const order=(label,k)=>sha([seed,label,k])
const sortKey=(label,k)=>((a,b)=>order(label,k(a)).localeCompare(order(label,k(b))))
const eligible=frozen().filter(x=>x.scores.slice(1).some(v=>v.decision==='pass'))
const rival=x=>x.scores.slice(1).some(y=>y.witness)
const batch=eligible.filter(rival).concat(eligible.filter(x=>!rival(x)).sort(sortKey('extra',x=>x.key)).slice(0,16))
const sheet=batch.sort(sortKey('order',x=>x.key)).map((x,j)=>{
 const tail=x.scores.slice(1).filter(y=>y.decision==='pass').sort(sortKey(x.key,y=>y.key))
 tail.sort((a,b)=>Number(!!b.witness)-Number(!!a.witness)||b.score-a.score)
 const other=x.suggestion?tail.find(y=>y.key===x.suggestion.after):tail[0]
 const pair=[x.scores[0],other].sort(sortKey('side'+x.key,y=>y.key))
 const variant=key=>{const [e,p]=key.split('.');return games[e].variants[p]}
 return {number:j+1,x,pair,captions:pair.map(y=>variant(y.key))}
})
const plan=sheet.map(({number,x,pair,captions})=>[number,x.key,pair.map(y=>y.key),captions])
const digest=sha([seed,plan])
if(process.argv.includes('--lock'))save('plan.json',JSON.stringify({seed,digest,plan},null,2))
assert.equal(readJson('plan.json').digest,digest)
assert.deepEqual(readJson('plan.json').plan,plan)

function prompt({x,number,pair,captions}){
 const {r}=x
 const zh=get(r,'schinese'),en=get(r,'english')
 const clip=(s,n=90)=>s?.replace(/《[^》]*》/g,'□').replace(/\s+/g,' ').trim().slice(0,n)
 const summary=[r.summary,zh?.summary||en?.summary].filter(Boolean).map(t=>clip(t)).join(' / ')
 const details=pair.flatMap(y=>{
   const w=y.witness
   if(!w||w.field==='summary')return []
   const b=w.field==='english'?en:zh
   if(!b)return []
   assert.equal(w.digest,b.digest)
   const t=storeText(b)
   for(const [at,size] of [[w.at,w.size],w.constraint,w.objective,...(w.inputs||[])].filter(Boolean)){
    assert.ok(at>=0&&size>0&&at+size<=t.length)
   }
   if(w.front&&w.at<70&&b===zh)return []
   return [clip(t.slice(Math.max(0,w.at-34),w.at+60),95)]
 })
 return [number,r.genre,r.play?.slice(0,4).join('、'),summary,...new Set(details),'L '+captions[0],'R '+captions[1]].join(' | ')
}
if(process.argv.includes('--view')){
 const [start=1,end=sheet.length]=process.argv.slice(process.argv.indexOf('--view')+1).map(Number)
 for(const item of sheet.filter(e=>e.number>=start&&e.number<=end))console.log(prompt(item))
}else if(!process.argv.includes('--lock')){
 const marks=read(new URL('reading.tsv',import.meta.url)).trim().split('\n').slice(1).map(row=>row.split('\t'))
 assert.equal(sheet.length,marks.length)
 const entries=sheet.map(({number,x,pair},i)=>{
    const [n,l,r,reason]=marks[i]
    assert.equal(+n,number)
    assert.ok(/^[0-3]$/.test(l)&&/^[0-3]$/.test(r)&&reason?.length>6)
    const [oi,ni]=x.scores[0].key===pair[0].key?[0,1]:[1,0]
    const before=+[l,r][oi],alternative=+[l,r][ni]
    return {number,key:x.key,group:x.suggestion?.confidence||(rival(x)?'retained':'random'),prior:pair[oi].key,
      alternate:pair[ni].key,before,alternative,after:x.suggestion?alternative:before,reason}
 })
 const stats=a=>({n:a.length,before:a.reduce((s,y)=>s+y.before,0),after:a.reduce((s,y)=>s+y.after,0),
    alternative:group(a,x=>x.alternative>x.before?'better':x.alternative<x.before?'worse':'same')})
 const results={digest,advice:stats(entries.filter(e=>['strong','partial'].includes(e.group))),
    byGroup:Object.fromEntries(['strong','partial','retained','random'].map(k=>[k,stats(entries.filter(e=>e.group===k))])),entries}
 console.log(results.advice,results.byGroup)
 if(process.argv.includes('--seal'))save('readback.json',JSON.stringify(results,null,2))
 else assert.deepEqual(readJson('readback.json'),results)
}else console.log({seed,digest,count:sheet.length})
