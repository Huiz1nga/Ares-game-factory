import {plan} from './all.mjs'
// Only the current, ordered draft may resume. Never search older versions by
// title: two projects using the same games need not have the same intention.
export function matchingDraft(history,ids){
  if(!Array.isArray(ids)||ids.length!==3||!ids.every(Boolean)||new Set(ids).size!==3||
     !Array.isArray(history?.entries)||history.entries.length>25||!Number.isInteger(history.cursor))return null
  const entry=history.entries[history.cursor]
  if(entry?.version!==1||!Array.isArray(entry.ids)||entry.ids.length!==3||!entry.ids.every((id,i)=>id===ids[i]))return null
  try{
    const p=plan(entry.ids,entry.options)
    const initial=plan(ids)
    const redo=history.entries.length-1-history.cursor
    if(p.status!=='ready'&&p.status!=='blocked')return null
    if(!redo&&!entry.clip&&entry.playSource!==ids[0]&&JSON.stringify(p.options)===JSON.stringify(initial.options))return null
    return {redo,ready:p.status==='ready',options:p.options}
  }catch{return null}
}

// Only a link to this exact clip's original may offer the current in-progress
// edit. An explicitly chosen remix always opens with the options in its link.
export function returningClip(history,post,incoming){
  const entry=history?.entries?.[history.cursor]
  if(!entry||entry.version!==1||!post?.id||entry.clip!==post.id||
    !Number.isInteger(history.cursor)||history.entries.length>25)return false
  const same=(a,b)=>a?.version===1&&b?.version===1&&Array.isArray(a.ids)&&a.ids.length===3&&
    a.ids.every((id,i)=>id===b.ids?.[i])&&['seed','difficulty','target','challenge','composition'].every(k=>a.options?.[k]===b.options?.[k])&&
    [0,1,2].every(i=>(a.options?.picks?.[i]??null)===(b.options?.picks?.[i]??null))
  if(!same(incoming,post.recipe))return false
  try{
    const p=plan(entry.ids,entry.options)
    return p.status==='ready'&&(!same(incoming,entry)||history.cursor<history.entries.length-1)
  }catch{return false}
}
