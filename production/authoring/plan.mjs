// Public production adapter. The same functions make the browser proposal,
// three-reference menu, mobile controls, recipe and downloadable games.
import {createHash} from 'node:crypto'
import {plan,compact,readRecipe,byId,roles} from '../../studio/forge/all.mjs'
import {proposeWish,referenceRows} from '../../studio/forge/commission.mjs'
import {identify} from '../../studio/forge/language.mjs'
import {arrangements} from '../../studio/forge/arrange.mjs'
import {actionMenu} from '../../studio/forge/action-menu.mjs'
import {decisionFor} from '../../studio/forge/decision.mjs'
import {controlScheme} from '../../studio/forge/host-player.mjs'
import {firstStep} from '../../studio/forge/controls.mjs'
import {describeMechanism} from '../../library/decision-contracts/index.mjs'

export const digest=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex')
const guard=(ok,message)=>{if(!ok)throw new Error(message)}
function fields(o,allowed){
  guard(o&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype,'请使用普通的 JSON 对象。')
  guard(Object.keys(o).every(key=>allowed.includes(key)),'制作单中有不认识的字段，请核对字段名。')
}
function exact(value){
  guard(typeof value==='string'&&value.trim()&&value.length<=128,'请填完整的作品名或编号。')
  if(byId.has(value))return value
  guard(!/[《》<>\r\n]/.test(value),'每一格只放一个作品全名，不需要书名号。')
  const m=identify('《'+value.trim()+'》')
  guard(!m.unknown.length&&m.mentions.length===1,'有作品没有唯一匹配，请补充版本或使用百科编号。')
  return m.mentions[0].id
}
const ruleOf=p=>p?.selections?.[0]?p.selections[0].engine+'.'+p.selections[0].pattern:null
const stableLabels=keys=>keys.map(i=>roles[i]).filter(Boolean)
function validate(input){
  fields(input,['version','idea','answers','references','allocation','playSource','locked','base','settings','manual'])
  guard(input.version===1,'只接收 version 为 1 的制作单。')
  guard(input.idea===undefined||typeof input.idea==='string'&&input.idea.trim()&&input.idea.length<=1200,'创意请填写 1 到 1200 字。')
  guard(!(input.base&&input.references),'修改原版和重选三款请分两次操作。')
  guard(input.base||input.references||input.idea,'请给一句想法或三款参考。')
  if(input.references!==undefined)guard(Array.isArray(input.references)&&input.references.length===3,'请选三款不同的参考。')
  if(input.allocation!==undefined)guard(['original','suggest'].includes(input.allocation)&&!!input.references,'只有重新选择三款时才可请求分工建议。')
  if(input.playSource!==undefined)guard(!!input.references&&typeof input.playSource==='string','指定玩法来源时请同时给出三款参考。')
  if(input.locked!==undefined)guard(Array.isArray(input.locked)&&input.locked.length===3&&input.locked.every(x=>typeof x==='boolean')&&!!(input.references||input.base),'请分别确认三个位置是否锁定。')
  if(input.answers!==undefined){
    const a=input.answers
    fields(a,['code','design','focus','withoutNames'])
    guard(input.idea&&!(a.code&&a.design),'回答需要对应当前原话，只能选一个动作。')
    if(a.focus!==undefined)guard(Number.isInteger(a.focus)&&a.focus>=0&&a.focus<1200,'请使用上次返回的选项编号。')
    if(a.withoutNames!==undefined)guard(typeof a.withoutNames==='boolean','是否跳过未匹配作品需要明确确认。')
    for(const k of ['code','design'])if(k in a)guard(typeof a[k]==='string'&&/^[a-z]{2,20}\.(sweep|pulse|switch)$/.test(a[k]),'请选择动作目录中的项目。')
  }
  if(input.manual!==undefined){
    const m=input.manual
    fields(m,['action','world','feel'])
    guard((input.references||input.base)&&!input.idea&&Object.keys(m).length>0,'手动补选需要三款参考或原版，请与原话修改分开确认。')
    for(const k in m)guard(typeof m[k]==='string'&&/^[a-z]{2,20}(?:\.[a-z]{2,20})?$/.test(m[k]),'请从动作、场景和手感目录中选择。')
  }
  const s=input.settings??{}
  fields(s,['target','difficulty','seed'])
  if('target' in s)guard([3,5,7].includes(s.target),'目标支持 3、5、7 分。')
  if('difficulty' in s)guard(['easy','normal','hard'].includes(s.difficulty),'难度支持 easy、normal、hard。')
  if('seed' in s)guard(Number.isInteger(s.seed)&&s.seed>0&&s.seed<=9999,'局面编号支持 1 到 9999。')
}
const same=(a,b,i)=>a.ids[i]===b.ids[i]&&a.selections[i]?.key===b.selections[i]?.key
function positionSummary(p,original){
  return {order:p.ids,rule:ruleOf(p),playable:p.status==='ready',
    changes:original?roles.filter((_,i)=>original.ids[i]!==p.ids[i]):[],rows:referenceRows(p)}
}
function controlsFor(c){
  if(!c)return null
  const rule=describeMechanism(c),choice=decisionFor(c)
  return {verb:rule?.verb,choice:choice?.prompt||rule?.choice,cost:choice?.cost||rule?.cost,
    next:choice?.move,other:choice?.alternative,first:firstStep(c)||controlScheme(c)[1],limit:rule?.limit}
}
export function inspectIdea(input,{advice=null}={}){
  validate(input)
  const locks=input.locked||[false,false,false]
  let alternate=null,menu=[],original=null,base=null,versions,playSource=null
  if(input.references){
    const ids=input.references.map(exact)
    guard(new Set(ids).size===3,'同一作品不能重复承担两项，请换一个参考。')
    original=plan(ids,input.settings)
    playSource=input.playSource===undefined?null:exact(input.playSource)
    guard(playSource===null||ids.includes(playSource),'请从这三款里选一款提供玩法。')
    guard(playSource===null||playSource===ids[0]||input.allocation==='suggest','原序只用第一款提供玩法。要用其他作品，请选择允许调整分工。')
    versions=arrangements(ids,{base:original,pinned:locks,playSource})
    guard(versions.length,'玩法来源与已锁定的分工冲突，请先决定要保留哪一项。')
    const order=versions.findIndex(v=>v.plan.ids.every((id,i)=>id===ids[i]))
    guard(order>=0||input.allocation==='suggest','找不到原分工。')
    const pick=input.allocation==='suggest'?0:order
    base=versions[pick].plan
    const other=pick===0?(order>0?order:playSource?1:order):0
    if(pick!==other&&versions[other])alternate=positionSummary(versions[other].plan,base)
    menu=actionMenu(versions,pick).map(g=>({id:g.row.id,order:g.order,options:g.options.map(o=>({code:o.code,source:o.origin,verb:o.rule.verb}))}))
  }else if(input.base){
    base=original=readRecipe(input.base)
    if(input.settings){
      const opts={...base.options,...input.settings}
      base=plan(base.ids,opts)
    }
  }
  let p=base,x=null,partial=false
  if(input.idea){
    const result=proposeWish(input.idea,{answers:{...input.answers,edit:!!base},base,settings:input.settings,advice})
    p=result.p;x=result.x;partial=result.partial
    if(p&&input.settings?.difficulty){
      const named=/(?:轻松|容易|简单|休闲|高难|困难|地狱|极难|标准难度)/.test(x.revision.text)
      if(named&&p.options.difficulty!==input.settings.difficulty)throw Error('原话与另填的难度不一致，先确认要哪一个。')
      p=plan(p.ids,{...p.options,difficulty:input.settings.difficulty})
    }
  }
  if(input.manual){
    const {action,world,feel}=input.manual
    const replacements=[action,world&&world+'.base',feel&&feel+'.standard']
    if(action&&base.options.challenge)throw Error('这局有进阶目标，请先在工作台确认是否放弃原有目标。')
    const picks=replacements.map((x,i)=>x?'~'+x:base.options.picks?.[i]??null)
    p=plan(base.ids,{...base.options,picks})
  }
  if(!p&&x?.match)throw Error('无法建立本次预览。')
  const conflicts=[]
  if(p&&base){
    for(const [i,locked] of locks.entries())if(locked&&!same(base,p,i))conflicts.push(roles[i]+'已经锁定。')
    if(input.references&&p.ids.some((id,i)=>id!==base.ids[i]))conflicts.push('原话要求更换作品，请确认要保留的三款。')
  }
  const ok=!!p?.config&&p.status==='ready'&&!conflicts.length
  const recipe=ok?compact(p):null
  const decision=ok?controlsFor(p.config):null
  const rows=referenceRows(p||base)
  const changed=base&&original?roles.filter((_,i)=>base.ids[i]!==original.ids[i]):[]
  const status=conflicts.length?'conflict':ok?(partial?'partial':'review'):p?'incomplete':'clarify'
  const question=conflicts[0]||x?.problem||x?.question||
    (p?.missing?.length?'还缺'+stableLabels(p.missing).join('、')+'，请先选择。':'')
  const options=x?.problem?[]:x?.options?.map(o=>({code:o.code,action:o.reason}))||[]
  const report={version:1,status,question,
    ...(playSource?{playSource:{id:playSource,title:byId.get(playSource).title,explicit:true}}:{}),
    explanation:x?.explanation||null,focus:x?.focus||[],options,
    original:original?.ids||null,changed,locked:roles.filter((_,i)=>locks[i]),protected:x?.preserved?stableLabels(x.preserved):[],
    keep:x?.keep||[],avoid:x?.avoid||[],parked:x?.parked||[],withdrawn:x?.revision?.discarded||[],
    limits:x?.limits||[],defaults:x?.match?.gaps||[],advisor:x?.advisor||null,
    rows,alternate,menu,recipe,config:ok?p.config:null,decision,
    title:ok?p.title:null,confirm:ok?[
      ...(changed.length?['调整分工']:[]),
      ...(rows.some(r=>r.quality==='author')?['采用自定动作或特征']:[]),
      ...(rows.some(r=>['analogy','dossier','none'].includes(r.quality))?['采用尚待核对的联想']:[]),
      ...(partial?['只试已经实现的部分']:[]),'生成本地试玩版']:[]}
  const review=ok?digest({input,report}):null
  return {report:{...report,review},p:ok?p:null}
}
