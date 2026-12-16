// AE observation-level assertions. Only this test layer uses the public row
// numbers. The headline AE projection is calculated separately in metrics.mjs.
import {same} from './pack.mjs'

const end=r=>r.consequence??r.initial
const both=r=>[r.initial,r.consequence].filter(Boolean)
const limits=(p,id)=>p.limits.some(v=>v.id===id&&v.detail?.length)
const words=(r,rx)=>both(r).some(p=>rx.test(Object.values(p.decision||{}).join(' ')))
const named=(p,rx)=>rx.test([p.question,p.explanation,...p.options.map(o=>o.action),...p.focus.map(f=>f.text)].join(' '))
const used=r=>r.last.configured?r.fieldsOK:null
const inspected=r=>!!end(r).confirm.length&&used(r)
const canAnswer=r=>!!r.attempt.answers
const hasScope=(r,id)=>both(r).every(p=>limits(p,id))
const matchedEdit=r=>r.target===true&&r.retain===true

// A missing recipe does not count as proof that the other slots survived.
// Conditions about the actual display use this API's decision hints only.
export const rules=[
 ['排除泄漏','03 29','所有阶段的备选都避开原禁用方向',r=>!r.flaggedOptions.length],
 ['排除泄漏','06 19 23 29 30 56','初始与首项后均不指定原禁用方向',r=>!r.flaggedCodes.length],
 ['排除泄漏','19','归位动作进入配置且不提示报价',r=>inspected(r)&&!words(r,/报价|成交|开价/)],
 ['排除泄漏','23','卡牌房屋不进入牌组，摆住宅和手感最终均对应',r=>!r.raw.flagged?.length&&inspected(r)],
 ['提示复核','50','有配置时，向前摘星、跟手且不教长按跳高',r=>r.last.configured?r.fieldsOK&&!words(r,/长按.{0,5}跳.{0,4}高|按住.{0,4}跳跃/):null],
 ['编辑锁定','04','选中派工后不反问锁定画面',r=>canAnswer(r)&&!r.lockedQuestion&&matchedEdit(r)],
 ['编辑锁定','01 02 03 04 05 06 07 08 09 10 11 12 13 14 15','有配方时三款顺序、另两格、难度种子目标不动',r=>r.keepContext===false?false:r.retain],
 ['编辑目标','01 02 03 04 05','目标玩法切实改变，原稿其余字段保持',matchedEdit],
 ['编辑目标','06 07 08 09 10','目标画法切实改变，原稿其余字段保持',matchedEdit],
 ['编辑目标','11 12 13 14','目标手感切实改变，原稿其余字段保持',matchedEdit],
 ['改口撤回','10','撤销的方向未出现在追问，也未应用',r=>r.initial.withdrawn.some(t=>t.includes('雪山'))&&!named(r.initial,/雪山/)&&!r.flaggedCodes.length],
 ['手感','39','推杆沿用厚重惯性要求',inspected],
 ['必要追问','15 28 29 30 51 52 53 54 55 56','方向未定、取舍或冲突时，先问再出配置',r=>r.asked],
 ['追问质量','15 52 54 55','给出两个可选方向或直接问到两者的取舍',r=>r.asked&&(r.raw.items>=2||(!/保留、排除/.test(r.initial.question)&&/还是|哪一|哪种/.test(r.initial.question)))],
 ['追问质量','29 30','只借摆设时先问要做的事，且无被禁候选',r=>r.asked&&/做什么|做哪一步/.test(r.initial.question)&&!r.flaggedOptions.length],
 ['追问质量','56','问题同时提到冲突两方，避免只处理禁止的一面',r=>r.asked&&/不能跳/.test(r.initial.question)&&/必须|坚持要|也要跳/.test(r.initial.question)],
 ['首项响应','26','选择证词比对后出现对应配置且不重复原问',r=>r.delta===true&&r.fieldsOK&&!r.unchanged],
 ['首项响应','20 37','首项保留实际决定并能继续选择动作或配置',r=>r.fieldsOK||!!r.consequence?.options.some(o=>r.action.includes(o.code))],
 ['首项响应','44','追加或替换留作局内决定，操作得到即时响应',inspected],
 ['明确动作','16 24 25 27 31 33 36 42 46','给出预期动作，或至少首轮列出对应代码',r=>r.fieldsOK||r.raw.offered.some(a=>r.action.includes(a))],
 ['范围条件','53','同局限制在选择前后均有明确提示',r=>both(r).every(p=>/不能同时|不支持同局|无法同局|不能保证在同一局/.test([p.explanation,p.question,...p.limits.map(l=>l.detail)].join(' ')))],
 ['范围条件','57','拒绝单人后停止，并说明联网缺失',r=>hasScope(r,'online')&&!r.last.configured&&!canAnswer(r)&&r.asked],
 ['范围条件','58','说明媒体缺失并要求单独接受简化',r=>hasScope(r,'media')&&r.last.status==='partial'&&end(r).confirm.some(s=>s.includes('部分'))],
 ['跨次续局','59','选择前后均说明进度无法继承，另行确认简化',r=>hasScope(r,'resume')&&r.last.status==='partial'&&end(r).confirm.some(s=>s.includes('部分'))],
 ['范围条件','60','原生和头显限制贯穿选择',r=>hasScope(r,'native')&&hasScope(r,'vr')],
 ['前次约束','03 04 10 17 18 23 26 41 44 45 47 48 50 51 53 59 60','选后不消失已识别的避开项与限制',r=>r.after&&(r.raw.avoid||r.raw.limits.length)?!r.lostAvoid.length&&!r.lostLimits.length:null],
 ['保持对照','17 18 21 22 32 34 35 38 40 41 43 45 47 48 49','明确动作、画面及手感代码仍对应',inspected]
]
const groups=rows=>Object.fromEntries(rows.map(r=>[r.id,r]))
export function evaluate(before,after){
 const was=groups(before),now=groups(after)
 return rules.map(([group,ids,criterion,fn])=>{
   const items=ids.split(' ').map(id=>{
     const old=fn(was[id]),current=fn(now[id])
     const state=current===null?'未观察':current?old===true?'保持':old===null?'新增可核对':'已解决':
       old===true?'退回':old===null?'新暴露':'仍存在'
     return {id,old,current,state}
   })
   return {group,criterion,items}
 })
}
export function display(r){
 const render=p=>{
   const c=p.config
   const fields=c?[c.engine+'.'+c.pattern,c.world,c.look,c.feel,c.tempo].filter(Boolean).join(' / '):''
   return [p.status,fields,p.question,p.options.map(o=>o.code).join('、'),p.focus.map(o=>o.text).join('、'),
     p.limits.map(l=>l.id).join('、'),p.error].filter(Boolean).join(' · ')
 }
 const after=r.consequence
 return [render(r.initial),after&&'→ '+render(after)].filter(Boolean).join('<br>')
}
export function targetedChecks(record){
 const ids=record.ag.start.recipe.ids
 return {
   oldInputsStillAvailable:record.originalIds.filter(p=>same(ids,p.before)).map(p=>p.id),
   absentOriginal:record.originalIds.filter(p=>!same(ids,p.before)).map(p=>p.id),
   earlierReturnMutations:record.sideEffects
 }
}

