import {writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {file,read,json,stringify,cases,token,same} from './pack.mjs'
import {clock,saved,measure,baseline,compareSaved} from './metrics.mjs'
import {evaluate,display,targetedChecks} from './criteria.mjs'

const live=process.argv.includes('--live'),record=process.argv.includes('--record')
assert.ok(!(record&&live))
const snapshot=live?(await import('./replay.mjs')).data:saved
const now=measure(snapshot.ag)
const metrics=compareSaved(snapshot)
const groups=evaluate(baseline.rows,now.rows)
const covered=new Set(groups.flatMap(g=>g.items.map(x=>x.id)))
assert.deepEqual([...covered].sort(),cases.map(e=>e.id))
for(const {items} of groups)for(const {old,current} of items){
 assert.ok([true,false,null].includes(old)&&[true,false,null].includes(current))
}
const failed=groups.flatMap(g=>g.items.filter(x=>x.current===false).map(x=>({id:x.id,reason:g.criterion,state:x.state})))
const structure=targetedChecks(snapshot)
const out={scope:'AG / AE same public 60 / public inspectIdea / one returned answer at most',
  metrics,structure,groups,failed}
const statuses=['已解决','保持','新增可核对','仍存在','退回','新暴露','未观察']
const text=s=>String(s).replaceAll('|','\\|').replace(/\r?\n/g,' ')
const print=xs=>xs.join('、')||'—'
const table=(...fields)=>'|'+fields.map(text).join('|')+'|'
const manifest=['# 逐项验收表','',
 'AE 公开合成需求同批复跑。下表是检查点，编号对应 [原话](../requests.psv)。同一需求可在不同检查点得到不同结论，不合并为总分。','',
 '原来和现在都观察到要求的行为记为“保持”。“已解决”表示本项由不符合变为符合。“新增可核对”表示上次无相应配置、本次可核实。“退回”表示此前符合、本次不再符合。“新暴露”表示上次没有机会核对、本次发现偏差。“未观察”表示缺少可判断的配方或前置条件。','',
 '前 3 组对照既看实际配置，也看入口、追问和操作提示。未解锁的编辑格按实际 picks 与 config 逐项核对。追问质量涉及中文措辞，自动检查提供明确的复核线索。表内不能单凭没有选项就认定失败。','',
 table('归因','检查条件',...statuses),table(...Array(2+statuses.length).fill('---'))]
for(const {group,criterion,items} of groups)manifest.push(table(group,criterion,...statuses.map(s=>print(items.filter(x=>x.state===s).map(x=>x.id)))))
manifest.push('','## 旧稿和约束的证据','',
 table('核对项','AE','AG'),table('---','---','---'),
 table('返回已有三款编辑配方',print(metrics.before.withRecipe),print(metrics.after.withRecipe)),
 table('配方存在但另两格、作品顺序、难度、目标或种子变化',print(metrics.before.retainFail),print(metrics.after.retainFail)),
 table('实际只改了目标格且配置达到原要求',print(metrics.before.editTarget),print(metrics.after.editTarget)),
 table('锁定格被再次要求修改',print(metrics.before.lockedQuestion),print(metrics.after.lockedQuestion)),
 table('有首项，选后仍原样返回相同字段',print(metrics.before.identicalAfterChoice),print(metrics.after.identicalAfterChoice)),
 table('初步已识别的排除项选后不见',print(metrics.before.lostAvoid),print(metrics.after.lostAvoid)),
 table('初步已识别的范围限制选后不见',print(metrics.before.lostLimits),print(metrics.after.lostLimits)),
 table('上次三款 original 缺失或顺序有变','AE 未单录',print(metrics.originalMissing)),
 table('后一次调用污染上一次返回对象','AE 未单录',print(metrics.priorObjectMutations)),
 table('已有配置却未要求确认',print(metrics.before.configWithoutConfirm),print(metrics.after.configWithoutConfirm)),'',
 '“—”表示没有观察到该类编号。原稿检查限传入配方、输出引用和内存对象，未读写工作台的草稿或存档。跨次续局单独检查能力说明。','')
const aeNotes=read('../notes.psv').trim().split(/\r?\n/).slice(1).map(x=>x.split('|'))
const pairs=['# 同一原话与首项的前后对照','',
 '保留 AE 的首项实参及失败。两次调用都最多跟随一次当时公开的第一项，箭头后的结果也仍需作者确认。相同数字键不保证语义相同，比较片段使用原文，比较动作使用代码。未把消失的选择塞回新接口。','',
 '编号对应 [预先固定的需求](../requests.psv)。原轮的判断为历史记录。当前方案如有配置，依次展示玩法、画面与手感。完整字段在 [本批观察](observation.json) 与 [原批观察](../observations.json) 中。','']
function describe(r){
 const x=r.consequence??r.initial
 const a=r.attempt.answers
 const extras=[x.decision?.verb,x.decision?.first,x.avoid?.length?'避开 '+print(x.avoid):'',
   x.parked?.length?'搁置 '+print(x.parked):'',x.locked?.length?'锁定 '+print(x.locked):'',
   x.defaults?.join('、'),x.limits?.map(l=>l.detail).join('、')].filter(Boolean)
 return [display(r),a?'所试 '+r.attempt.kind+' '+JSON.stringify(a)+(a.code?'':' '+token(r)):'未回填',...extras].join('<br>')
}
let previous=''
for(const [i,r] of now.rows.entries()){
 if(r.group!==previous){
   previous=r.group
   pairs.push('','## '+r.group,'',table('原话与目标','AE 旧记录','AG 当前记录','首项对照与原归因'),table('---','---','---','---'))
 }
 const [id,old,after]=aeNotes[i]
 assert.equal(id,r.id)
 const original=baseline.rows[i]
 const label=snapshot.choice[i][1]
 const details=[label,old,after==='-'?null:after].filter(Boolean)
 if(metrics.differentReferences.includes(id))details.push('新建方案的建议参考发生变化')
 if(metrics.after.identicalAfterChoice.includes(id))details.push('AG 原样重复追问')
 if(metrics.after.lockedQuestion.includes(id))details.push('AG 追问锁定格')
 pairs.push(table('**'+id+'** '+r.idea+'<br>原判据 '+r.why,describe(original),describe(r),details.join('<br>')))
}
pairs.push('')
const files={'CHECKLIST.md':manifest.join('\n'),'PAIRS.md':pairs.join('\n'),'matrix.json':stringify(out)}
if(record){
 for(const f in files)assert.ok(!existsSync(file(f)))
 for(const [f,body] of Object.entries(files))writeFileSync(file(f),body,{flag:'wx'})
}
if(!live)for(const [f,body] of Object.entries(files))assert.ok(body===read(f),f+' 复算差异')
console.log({mode:live?'current-public-api':'recorded-AG',captured:clock.time,
 requests:covered.size,comparisons:groups.length,changed:metrics.changed,
 firstFlags:metrics.after.stages.initial.configFlags,edits:metrics.after.editTarget,
 originalMissing:metrics.originalMissing,repeats:metrics.after.identicalAfterChoice,
 differentReferences:metrics.differentReferences,
 liveChanged:live?snapshot.ag.scene.filter((v,i)=>!same(v,saved.ag.scene[i])).map(v=>v.id):undefined})
for(const g of groups){
 const ids=g.items.filter(x=>x.current===false).map(x=>x.id+' '+x.state)
 if(ids.length)console.log('待核 / '+g.group+' / '+g.criterion+' / '+print(ids))
}
if(process.argv.includes('--strict')&&(failed.length||metrics.originalMissing.length||metrics.priorObjectMutations.length))process.exitCode=1

