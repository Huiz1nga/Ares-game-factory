// 独立抽样。按来源及规则分层，按完整源文本摘要排序。只在控制台临时展开上下文。
import {records} from '../../live-catalog.mjs'
import {assess} from '../../intent-review/index.mjs'
import {handlingFor} from '../index.mjs'
import {fromRecord} from '../chinese.mjs'
import {loadItem,verify} from '../build.mjs'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const sha=s=>createHash('sha256').update(s).digest('hex')
const detail=process.argv.includes('--show')
const groups=new Map(),totals={},bands={},labels={},items=[]
const tally=(o,k)=>{o[k]=(o[k]||0)+1}
let checked=0,products=0,rows=0
const guard={rowsWithPass:0,rowsWithStrongPass:0,decisions:{},issues:{}}
for(const r of records){
  const candidates=handlingFor(r)
  if(!candidates.length)continue
  rows++
  const results=candidates.map(c=>assess(r,2,c))
  if(results.some(x=>x.decision==='pass'))guard.rowsWithPass++
  if(results.some((x,i)=>x.decision==='pass'&&candidates[i].confidence==='strong'))guard.rowsWithStrongPass++
  for(const x of results){
    tally(guard.decisions,x.decision)
    if(x.issue)tally(guard.issues,x.issue)
  }
  const item=candidates.some(c=>c.store)?await loadItem(r.steamId):null
  if(item){
    assert.ok(verify(r,item))
    products++
  }
  for(const c of candidates){
    const {rule,confidence}=c
    const code=rule.split('.').at(-1)
    const hit=c.store?c.store.evidence[0]:fromRecord(r).find(h=>h.code===code)
    const {at,size,field}=hit
    const source=c.store?item.summary+'\n'+item.description:
      field==='summary'?r.summary:r.play[Number(field.slice(5))]
    assert.ok(source&&at>=0&&size>0&&at+size<=source.length&&hit.code===code)
    const span=source.slice(at,at+size)
    assert.ok(!/[\n?？!！。；;]/.test(span))
    if(c.store){
      assert.ok(item&&item.digest===c.store.digest&&item.id===c.store.appid)
      assert.ok(at+size<=item.summary.length||at>item.summary.length)
    }
    const note={ref:r.id,rule,confidence,field:field||'store',at,size,tokenHash:sha(span),sampleKey:sha([rule,source].join('\n'))}
    if(!groups.has(rule))groups.set(rule,[])
    groups.get(rule).push({note,excerpt:source.slice(Math.max(0,at-33),at)+'【'+span+'】'+source.slice(at+size,at+size+23)})
    tally(totals,c.feel+'.'+c.tempo)
    tally(bands,c.confidence)
    tally(labels,c.origin)
    checked++
  }
}
for(const k of [...groups.keys()].sort()){
  const all=groups.get(k).sort((a,b)=>a.note.sampleKey.localeCompare(b.note.sampleKey))
  const unique=[...new Map(all.map(o=>[o.note.sampleKey,o])).values()]
  for(const {note,excerpt} of unique.slice(0,2)){
    items.push(note)
    if(detail)console.log(items.length,k.slice(9),excerpt.replace(/\n/g,' '))
  }
}
const result={internal:true,humanEvidence:false,rows,products,checked,totals,bands,labels,guard,
  strata:groups.size,selected:items.length,sampleBands:items.reduce((v,s)=>{tally(v,s.confidence);return v},{}),items}
const path=new URL('../review.json',import.meta.url)
if(process.argv.includes('--record'))await writeFile(path,JSON.stringify(result,null,2)+'\n')
else assert.deepEqual(JSON.parse(await readFile(path,'utf8')),result)
console.log({...result,items:undefined})
