// Rebuild the report offline. No live catalogue or authoring dependency.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {isDeepStrictEqual as same} from 'node:util'

const url=f=>new URL(f,import.meta.url)
const load=f=>readFileSync(url(f),'utf8')
const parse=f=>JSON.parse(load(f))
const hash=f=>createHash('sha256').update(readFileSync(url(f))).digest('hex')
const time=parse('time.json'), fixed=parse('fixed.json')
assert.deepEqual(fixed.digests,time.requirements)
assert.equal(fixed.time,time.lockedAt)
assert.ok(Date.parse(time.observedAt)>Date.parse(fixed.time))
for(const [f,h] of Object.entries(fixed.digests))assert.equal(hash(f),h,f)
assert.equal(hash('observations.json'),time.observations)
const {scene,start,fixture}=parse('observations.json')
assert.equal(scene.length,60)
assert.equal(scene.length,fixed.count)
assert.equal(new Set(fixture.references).size,3)
assert.deepEqual(fixture.references,start.recipe.ids)
assert.deepEqual(fixture.settings,{seed:2837,target:7,difficulty:'hard'})
assert.deepEqual(start.recipe.options.picks,['~jump.sweep','~dusk.base','~weight.standard'])

const psv=(file,n)=>load(file).trim().split(/\r?\n/).slice(1).map((line,i)=>{
 const fields=line.split('|')
 assert.equal(fields.length,n)
 assert.equal(fields[0],scene[i].id)
 assert.equal(+fields[0],i+1)
 return fields
})
const notes=psv('notes.psv',3), inputs=psv('requests.psv',10)
assert.equal(inputs.length,60)
assert.equal(notes.length,60)
const split=s=>s==='-'?[]:s.split(',')
const slots=['玩法','画面','手感']
const actions=r=>r.options.map(o=>o.code)
const akey=c=>c.engine+'.'+c.pattern
const names=['action','focus','optional-action']
const entries=scene.map(({id,initial,attempt,consequence},i)=>{
 const [,group,edit,level,action,world,feel,exclude,why,idea]=inputs[i]
 const [,initialNote,afterNote]=notes[i]
 assert.equal(afterNote!=='-',!!consequence,id)
 assert.equal(!!attempt.answers,!!consequence,id)
 assert.ok(!initial.options.length||!initial.focus.length)
 const first=initial.focus[0]?{focus:initial.focus[0].key}:initial.options[0]?{code:initial.options[0].code}:null
 assert.deepEqual(attempt.answers,first,id)
 if(first){
   const kind=(initial.status==='clarify'?'':'optional-')+(first.code?'action':'focus')
   assert.equal(attempt.kind,kind)
   assert.ok(names.includes(kind))
 }else assert.equal(attempt.kind,'none')
 return {id,group,edit,level,action:split(action),world,feel,exclude:split(exclude),why,idea,
   initial,attempt,consequence,initialNote,afterNote}
})
assert.equal(new Set(entries.map(c=>c.idea)).size,60)
const flag=(e,code)=>e.exclude.some(x=>x===code||x===code.split('.')[0])
const checkSlot=(e,r)=>{
 if(e.edit==='无'||!r.config||!r.recipe)return null
 const {ids,options}=r.recipe, base=start.recipe
 const other=slots.filter(k=>k!==e.edit)
 const keys=[['engine','pattern'],['world','look','grade'],['feel','tempo']]
 const changed=slots.filter((k,i)=>options.picks[i]!==base.options.picks[i]||
   keys[i].some(x=>r.config[x]!==start.config[x]))
 return {refs:same(ids,base.ids),locked:same(r.locked,other),
   settings:Object.entries(fixture.settings).every(([k,v])=>r.config[k]===v&&options[k]===v),
   otherKept:other.every(k=>!changed.includes(k)),changed}
}
// Compare only declared observable fields. A matching code cannot establish the user's whole idea.
function readStage(e,r){
 const c=r.config
 const out={id:e.id,status:r.status,kind:e.attempt.kind,configured:!!c,
   flaggedOptions:actions(r).filter(a=>flag(e,a)),limits:r.limits.map(l=>l.id),
   slot:checkSlot(e,r),avoid:r.avoid.length>0,items:r.options.length+r.focus.length,
   offered:actions(r),confirm:r.confirm}
 if(!c)return out
 const a=akey(c),restore=start.config
 const action=e.action[0]==='?'?'待定却已指定':e.action[0]==='='?(a===akey(restore)?'沿用':'被改动'):
   e.action.length>1?'仅一项':e.level==='类别'?'仅大类':e.action.includes(a)?'对应':'偏离'
 const field=(key,expect)=>{
   if(expect==='-')return '未指定'
   if(expect==='?')return '待定却已指定'
   if(expect==='=')return c[key]===restore[key]?'沿用':'被改动'
   const match=expect==='mono'?c.world===restore.world&&c.look==='mono':c[key]===expect
   return match?'对应':'偏离'
 }
 return {...out,action,world:field('world',e.world),feel:field('feel',e.feel),
   flagged:[a,c.world,c.feel].filter(code=>flag(e,code))}
}
const ids=rows=>rows.map(r=>r.id)
const list=(rows,predicate)=>ids(rows.filter(predicate))
function groupBy(rows,field){
 const out={}
 for(const row of rows)if(row[field]!==undefined)(out[row[field]]??=[]).push(row.id)
 return out
}
function summarize(rows){
 const edits=rows.filter(r=>r.slot)
 return {total:rows.length,status:groupBy(rows,'status'),
  configs:list(rows,r=>r.configured),action:groupBy(rows,'action'),world:groupBy(rows,'world'),feel:groupBy(rows,'feel'),
  withAvoid:list(rows,r=>r.avoid),
  emptyClarify:list(rows,r=>r.status==='clarify'&&!r.items),
  configFlags:rows.filter(r=>r.flagged?.length).map(({id,flagged})=>[id,...flagged]),
  optionFlags:rows.filter(r=>r.flaggedOptions.length).map(({id,flaggedOptions})=>[id,...flaggedOptions]),
  limits:rows.filter(r=>r.limits.length).map(({id,limits})=>[id,...limits]),
  edits:edits.map(({id,slot})=>({id,...slot})),
  noChange:list(edits,r=>!r.slot.changed.length),
  notKept:list(edits,r=>!r.slot.refs||!r.slot.otherKept||!r.slot.settings||!r.slot.locked)}
}
const stages={initial:entries.map(e=>readStage(e,e.initial))}
for(const kind of names)stages[kind]=entries.filter(e=>e.attempt.kind===kind).map(e=>readStage(e,e.consequence))
const summary={scope:'synthetic-internal-inspection-only',observations:time.observations,notes:hash('notes.psv'),
 calls:Object.values(stages).flat().length,byLevel:groupBy(entries,'level'),
 groups:Object.fromEntries([...new Set(entries.map(e=>e.group))].map(g=>{
   const rows=entries.filter(e=>e.group===g).map(e=>readStage(e,e.initial))
   return [g,{initial:groupBy(rows,'status'),branches:groupBy(rows,'kind')}]
 })),stages:Object.fromEntries(Object.entries(stages).map(([k,rows])=>[k,summarize(rows)]))}
const pretty=x=>JSON.stringify(x,null,2)+'\n'
if(process.argv.includes('--preview'))console.log(pretty(summary.stages))

const statusLabel={review:'待确认',clarify:'追问',partial:'仅部分可做'}
const heading={action:'动作首项',focus:'片段首项','optional-action':'待确认页备选'}
const show=s=>String(s).replaceAll('|','\\|').replace(/\r?\n/g,' ')
const joined=(label,arr)=>arr?.length?label+' '+arr.join('、'):''
const parts=(...arr)=>arr.filter(Boolean).map(show).join('<br>')
function render(e,r){
 const x=readStage(e,r)
 const c=r.config
 const base=parts(statusLabel[r.status]||r.status,r.question,r.explanation,
   c&&[akey(c),c.world,c.look,c.feel,c.tempo].filter(Boolean).join(' / '),
   r.decision?.verb,
   joined('要求确认',r.confirm),joined('默认',r.defaults),
   joined('限制',r.limits.map(l=>l.detail)),joined('锁定',r.locked))
 const options=parts(...r.options.map(o=>o.code+' '+o.action),
   ...r.focus.map(o=>o.key+' '+o.text),
   joined('避开',r.avoid),joined('撤回',r.withdrawn),joined('搁置',r.parked))||'—'
 const marks=parts(x.configured&&'动作'+x.action+'，画面'+x.world+'，手感'+x.feel,
   x.slot&&('实际改动 '+(x.slot.changed.join('、')||'无')),
   joined('当前触及禁区',x.flagged),joined('备选触及禁区',x.flaggedOptions))
 return [base,options,marks]
}
const md=['# 60 条新需求的逐句复核','',
 '先读原话一列，再看预先约定的动作、画面、手感。等号表示沿用，问号表示需要先问，短线表示未声明。每一行首项均由接口实际返回。首项只是压力演练，未替作者提交确认。','',
 '“触及禁区”按事前的代码或家族标记，文字的真实含义另见逐句复核。仅比较可观察配置，细节、美术、关卡功能和接受意愿均不能从代码相同推断。完整的保留和排除列表见 observations.json。','']
for(const group of [...new Set(entries.map(e=>e.group))]){
 md.push('## '+group,'','|编号与原话|事前目标|原话返回|可选动作或片段与排除|逐句复核|','|---|---|---|---|---|')
 for(const e of entries.filter(e=>e.group===group)){
   const [report,choices,marks]=render(e,e.initial)
   const target=parts(e.level+(e.edit!=='无'?' · 只改'+e.edit:''),[e.action.join(' 或 '),e.world,e.feel].join(' / '),joined('禁区',e.exclude),e.why)
   md.push('|'+[parts('**'+e.id+'**',e.idea),target,report,choices,parts(marks,e.initialNote)].join('|')+'|')
   if(e.consequence){
     const [next,opts,check]=render(e,e.consequence)
     const pick=e.attempt.answers.code??e.initial.focus[0].text
     md.push('|'+[e.id+' → '+heading[e.attempt.kind],show(pick),next,opts,parts(check,e.afterNote)].join('|')+'|')
   }
 }
 md.push('')
}
if(!process.argv.includes('--preview')){
 const artifacts={'summary.json':pretty(summary),'REVIEW.md':md.join('\n')}
 if(process.argv.includes('--record')){
   for(const f in artifacts)assert.ok(!existsSync(url(f)),f+' 已存在，保留原文件')
   for(const [f,body] of Object.entries(artifacts))writeFileSync(url(f),body,{flag:'wx'})
 }
 for(const [f,body] of Object.entries(artifacts))assert.ok(load(f)===body,f+' 复算结果不一致')
 console.log('需求、时序、首项来源、配方、逐句与分组记录已复核')
 for(const [k,v] of Object.entries(summary.stages)){
   console.log(k,v.total,Object.fromEntries(Object.entries(v.status).map(([s,items])=>[s,items.length])),
     '无可提交项的追问',v.emptyClarify.length,'当前触及禁区',v.configFlags,'备选触及禁区',v.optionFlags)
 }
}

