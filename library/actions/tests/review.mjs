// 重建未加复核限制时的抽样总体。抽签与判读不更换样本，不向生产规则传入 ID。
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {records} from '../../live-catalog.mjs'
import {actionsFor} from '../index.mjs'

const pilot=JSON.parse(await readFile(new URL('./pilot.json',import.meta.url)))
const denied=new Set(pilot.tokens)
const salt='second-review-'+pilot.selection.slice(0,20)
const hash=s=>createHash('sha256').update(s).digest('hex')
const {build}=await import('../build.mjs')
const {format}=await import('../format.mjs')
const pre=new Map((await build({beforeReview:true})).data)
const sample=new Map()
for(const r of records)for(const v of format(r,pre)){
  if(denied.has(hash([pilot.salt,r.id,v.rule].join('/'))))continue
  const field=v.store?'store':v.archive.field
  const group=[v.engine,v.confidence,field].join('/')
  const keys=sample.get(group)||[]
  keys.push({id:r.id,rule:v.rule,group,order:hash([salt,r.id,v.rule].join('/'))})
  sample.set(group,keys)
}
const slots=[...sample].sort(([a],[b])=>a<b?-1:1).flatMap(([,rows])=>
  rows.sort((a,b)=>a.order<b.order?-1:1).slice(0,2))
const review=[]
for(const [i,pick] of slots.entries()){
  const r=records.find(x=>x.id===pick.id),v=format(r,pre).find(x=>x.rule===pick.rule)
  const q=v.store?.evidence[0]||v.archive
  let item
  if(v.store){
    item=JSON.parse(await readFile(new URL('../../../.local/semantics/english-'+r.steamId+'.json',import.meta.url),'utf8'))
    assert.equal(item.id,v.store.appid)
    assert.equal(hash([item.name,item.summary,item.description].join('\n')),v.store.digest)
  }
  const source=item?item.summary+'\n'+item.description:q.field==='play'?r.play[q.at]:r.summary
  const at=q.field==='play'?0:q.at
  assert.ok(0<=at&&q.size>0&&at+q.size<=source.length)
  // --inspect 只在本地终端短暂读取上下文，不把正文或终端输出写进报告。
  if(process.argv.includes('--inspect')){
    const left=source.slice(Math.max(0,at-31),at).replaceAll('\n',' ')
    const right=source.slice(at+q.size,at+q.size+28).replaceAll('\n',' ')
    console.log(i+1,q.code,left+'['+source.slice(at,at+q.size)+']'+right)
  }
  review.push({id:r.id,group:pick.group,rule:v.rule,label:v.label,position:q,released:actionsFor(r).some(x=>x.rule===v.rule)})
}
console.log('strata',sample.size,'sample',slots.length,'selection',hash(JSON.stringify(slots)))
if(process.argv.includes('--write')){
  const reads=JSON.parse(await readFile(new URL('./ratings.json',import.meta.url)))
  assert.equal(reads.selection,hash(JSON.stringify(slots)),'候选版本不同，不能沿用审读结果')
  const counts={}
  for(const [i,row] of review.entries()){
    const [rating,note]=reads.rows[i]
    assert.ok(['一致','仅局部','待核'].includes(rating)&&note,'漏读 '+(i+1))
    row.rating=rating;row.note=note
    counts[rating]=(counts[rating]||0)+1
  }
  assert.equal(reads.rows.length,review.length)
  const kept=review.filter(x=>x.released)
  const data={released:kept.length,pendingReleased:kept.filter(x=>x.rating==='待核').length,scope:'内部模型独立复读，按引擎、置信和证据字段分层，每层最多两项。没有真人样本，不推算全库准确率。',salt,groups:sample.size,sample:review.length,selection:reads.selection,counts,review}
  await writeFile(new URL('../review.json',import.meta.url),JSON.stringify(data,null,2)+'\n')
  console.log(counts,data.released,data.pendingReleased)
}
