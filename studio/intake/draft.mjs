import {check,MAX_PICKS} from './guide.mjs'

// 仅暂存这张引导页。创作室接收键、作品架和旧稿均不在这里读取或写入。
export const DRAFT_KEY='zaochang.intake.draft.v1'
const storage=()=>window.sessionStorage

export function snapshot({idea,notes,picks},step,initial){
  return {step,initial,idea,notes,picks:picks.map(({gameId,momentId,priority})=>({gameId,momentId,priority}))}
}
export function hasWork({idea,notes,picks,initial}){
  return !!(idea||notes||picks.length||initial)
}
export function readDraft(get=storage){
  let raw
  try {raw=get().getItem(DRAFT_KEY)} catch {return {kind:'unavailable'}}
  if(raw===null||raw==='')return {kind:'empty'}
  try{
    const value=JSON.parse(raw)
    const {step,initial,idea,notes,picks}=value
    if(![0,1,2].includes(step)||!(initial===null||typeof initial==='string')||
       typeof idea!=='string'||typeof notes!=='string'||!Array.isArray(picks)||
       picks.length>MAX_PICKS||picks.some(p=>typeof p?.priority!=='string')||
       (picks.length&&check({idea:'',notes:'',picks})))return {kind:'invalid'}
    // 未完成的稿件可能还在修改长度。不能按提交上限截断或拒绝恢复原话。
    return {kind:'saved',data:snapshot(value,step,initial)}
  }catch{return {kind:'invalid'}}
}
export function eraseDraft(get=storage){
  try {get().removeItem(DRAFT_KEY);return true} catch {
    // 部分浏览器允许覆盖但禁用了删除。空标记不会被识别为稿件。
    try {get().setItem(DRAFT_KEY,'');return true} catch {return false}
  }
}
export function saveDraft(data,get=storage){
  if(!hasWork(data))return eraseDraft(get)?'empty':'unavailable'
  try{
    get().setItem(DRAFT_KEY,JSON.stringify(snapshot(data,data.step,data.initial)))
    return 'saved'
  }catch{return 'unavailable'}
}
