// A reference offers decisions, not a promise to reproduce an entire game.
// Keep the user's exact draw. Do not promote a tag or the author's own rule to evidence.
import {offer} from './all.mjs'
import {decisionScope} from './intent.mjs'
import {pinEdits,standing,scopeRank} from './arrange.mjs'
import {entryKey,revise} from './refine.mjs'
import {describeMechanism} from '../../library/decision-contracts/index.mjs'
import {startingPoints} from '../../library/starting-points/index.mjs'

const memo=new WeakMap()
export const actionCode=v=>v?v.engine+'.'+v.pattern:null
const sourceRank=x=>x.origin==='design'?3:scopeRank(x.scope.kind)
function describe(row,value,extra=null){
  const scope=decisionScope(row,value)
  const rule=describeMechanism(value)
  if(!rule)return null
  const origin=extra?'design':standing(value)==='mine'?'author':
    ['part','core'].includes(scope.kind)&&standing(value)==='grounded'?'source':'idea'
  return {origin,scope,rule,value,code:actionCode(value),extra}
}
export function actionList(row){
  if(!row)return []
  if(memo.has(row))return memo.get(row)
  const list=[],seen=new Set()
  function add(v,extra){
    if(!v||seen.has(actionCode(v)))return
    const x=describe(row,v,extra)
    if(!x)return
    list.push(x);seen.add(x.code)
  }
  for(const v of row.available[0])add(v)
  if(!list.some(x=>x.origin==='source'))
    for(const n of startingPoints(row))add(offer(row,0,'~'+n.code),n)
  list.sort((a,b)=>sourceRank(a)-sourceRank(b)||Number(b.origin==='source')-Number(a.origin==='source'))
  memo.set(row,list)
  return list
}
// One row per possible gameplay source, with a small, non-repeating menu.
// 'versions' is already restricted by the role locks. Never drop a manual pick,
// change a challenge, or switch an edited reference out of its slot.
export function actionMenu(versions,index=0,edits=new Map()){
  const active=versions[index]
  if(!active||active.plan.options.challenge)return []
  const current=revise(active,edits).plan
  const fixed=pinEdits(current)
  const same=(a,b,i)=>a.ids[i]===b.ids[i]&&a.selections[i]?.key===b.selections[i]?.key
  const rows=[]
  const indices=[index,...versions.map((_,i)=>i).filter(i=>i!==index)]
  const chosen=new Map()
  for(const j of indices){
    const v=versions[j]
    if(v.lost.length||v.plan.options.challenge)continue
    if(j!==index&&(edits.size||active.keepOwner))continue
    if(fixed.some((is,i)=>is&&!same(current,v.plan,i))&&j!==index)continue
    const row=v.plan.rows[0],id=row.id
    const gaps=v.levels.slice(1).filter(k=>k==='gap').length
    const prior=chosen.get(id)
    if(!prior||gaps<prior.gaps)chosen.set(id,{j,gaps})
  }
  for(const {j} of chosen.values()){
    const base=versions[j],row=base.plan.rows[0],original=j===index?current.selections[0]:base.plan.selections[0]
    const entries=actionList(row).slice()
    if(original&&j===index){
      const i=entries.findIndex(x=>x.value.key===original.key)
      if(i>0)entries.unshift(...entries.splice(i,1))
    }
    if(original&&(!entries.some(x=>x.value.key===original.key))){
      const mine=describe(row,original)
      if(mine)entries.unshift(mine)
    }
    // Show the preview as-is, including an intentional custom action. Avoid
    // offering another title or a different origin for exactly the same move.
    const options=[],seen=new Set()
    for(const a of entries){
      if(seen.has(a.code)||base.keepAction&&a.value.key!==original?.key)continue
      seen.add(a.code)
      options.push({...a,active:base===active&&a.value.key===original?.key})
    }
    if(options.length)rows.push({index:j,slot:base.order[0],row,order:base.order,options,source:base})
  }
  // Diversify the first three cards where the same action appears in several
  // sources. Never demote well-supported actions in favour of a manual analogy.
  const used=new Set()
  for(const row of rows){
    const x=row.options[0]
    const sameStrength=row.options.findIndex(a=>a.origin===x.origin&&!used.has(a.code))
    if(!x.active&&sameStrength>0)row.options.unshift(...row.options.splice(sameStrength,1))
    used.add(row.options[0].code)
  }
  return rows
}
export function previewAction(versions,edits,group,item){
  const v=versions[group.index]
  if(!v||v!==group.source||!group.options.includes(item)||v.plan.rows[0].id!==group.row.id||
     v.keepAction&&item.value.key!==v.plan.selections[0]?.key||
     v.plan.options.challenge||v.lost.length)throw Error('当前分工已变化，请重新选择。')
  const next=new Map(edits),key=entryKey(v.plan,0)
  if(item.value.key===v.plan.selections[0]?.key)next.delete(key)
  else next.set(key,item.value.key)
  const trial=revise(v,next)
  if(trial.plan.selections[0]?.key!==item.value.key)throw Error('玩法预览未能载入。')
  return {index:group.index,edits:next,trial}
}

// An explicit direction is an alternative to a guess about a title.
// When a reference has no usable trait, only the author can fill its slot.
export function manualAction(versions,index,code){
  const v=versions[index],row=v?.plan.rows[0]
  if(!row||v.keepAction||v.plan.options.challenge||v.lost.length)return null
  const value=offer(row,0,'~'+code)
  if(!value||value.mode!=='custom')return null
  const item=describe(row,value)
  return item?{index,row,source:v,slot:v.order[0],order:v.order,options:[item],manual:true}:null
}
export const frameKeys=[[],['ink.base','alpine.base','dusk.base','neon.base'],['snap.standard','flow.standard','weight.standard']]
export function fillMissing(versions,preview,answers){
  const original=versions[preview.index],next=new Map(preview.edits)
  const p=preview.trial.plan
  for(const i of [1,2]){
    const value=answers.get(i)
    if(value===undefined)continue
    if(!p.missing.includes(i)||!frameKeys[i].includes(value))throw Error('只能为待补的参考提供新的选择。')
    const choice=offer(p.rows[i],i,'~'+value)
    if(!choice||choice.mode!=='custom')throw Error('请重新选择。')
    next.set(entryKey(p,i),choice.key)
  }
  return {index:preview.index,edits:next,trial:revise(original,next)}
}
