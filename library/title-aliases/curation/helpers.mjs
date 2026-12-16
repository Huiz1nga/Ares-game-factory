import {curation,searchOnly} from './index.mjs'

const manual = new Map(searchOnly)
const shared = new Set(curation.map(([id])=>id))

// 仅在主动查找时把返回值交给 titleAliases 或 titleTerms。展示、保存仍用原记录。
export function forExplicitSearch(row){
  const pair = manual.get(row?.id)
  if(!pair || pair[0]!==row.en)return row
  const old = Array.isArray(row.aliases)?row.aliases:[]
  return {...row, aliases:[...new Set([...old,...pair.slice(1)])]}
}

// 仅核对本轮从口述新识别的名称。传 identify(原句)，不要传已被按冒号切开的片段。
// 不处理手选、旧方案或纯动作推荐。返回 true 时保留原话，请作者重写完整书名。
export function needsTitleCheck(id,scan){
  if(manual.has(id))return true
  if(!shared.has(id))return false
  return !scan || scan.unknown?.length>0 || !scan.mentions?.some(m=>m.id===id)
}
