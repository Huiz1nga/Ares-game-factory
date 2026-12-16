import {demand,validate} from './input.mjs'
// Reconstruct only the validated request. The browser's engine suggestion and claimed result
// never enter the producer. A stale label or priority requires re-export from the library.
export function requestFromBrief(doc,adapter){
 demand(adapter?.id==='explore-atlas-v1','参考设计单需要加 --atlas')
 demand(doc?.format==='zaochang/reference-brief/1','无法识别的设计单版本')
 const {intent:text,picks,references}=doc
 demand(typeof text==='string'&&Array.isArray(picks),'设计单缺少原话或参考')
 validate({text,picks})
 demand(Array.isArray(references)&&references.length===picks.length,'设计单条目不完整')
 demand(new Set(picks.map(p=>p.gameId)).size===doc.sourceCount,'来源数量与设计单不一致')
 for(const [i,p] of picks.entries()){
  const g=adapter.games.find(g=>g.id===p.gameId)
  const m=g?.moments.find(m=>m.id===p.momentId)
  const r=references[i]
  demand(m&&r&&r.gameId===g.id&&r.momentId===m.id&&r.title===g.title&&r.label===m.label&&r.priority===p.priority&&
   r.aspect===m.kind&&r.mapping===(m.tag==='unsupported'?null:m.tag),'第 '+(i+1)+' 项参考已变更，请核对并重新导出')
 }
 return {text,picks}
}
