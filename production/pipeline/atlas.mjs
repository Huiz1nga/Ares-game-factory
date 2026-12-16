// 仅在显式 --atlas 时装入固定的本地入口。工单永远不能指定模块或路径。
import {standard} from './decision.mjs'
import {demand,digest} from './input.mjs'

export const atlasId='explore-atlas-v1'
export function adapt({games,compile,search}) {
  demand(Array.isArray(games) && typeof compile==='function' && typeof search==='function',
    '扩展百科缺少 games、compile 或 search 接口')
  const ids=new Set(games.map(g=>g.id))
  demand(ids.size===games.length && standard.games.every(g=>ids.has(g.id)),
    '扩展百科缺少原有作品编号或包含重复编号')
  const catalogue=digest(games.map(g=>[g.id,g.title,g.steamId,g.moments]))
  return {id:atlasId,games,compile,search,catalogue}
}
export async function loadAtlas() {
  let library
  try {
    library=await import('../../library/explore.mjs')
  } catch(error) {
    if(error.code==='ERR_MODULE_NOT_FOUND') throw Error('扩展百科入口或依赖尚未准备好，本次未切回原模式。')
    throw error
  }
  return adapt(library)
}

export function searchRows(adapter,q) {
  demand(typeof q==='string' && q.trim().length>0 && q.length<=80,'请输入最多 80 个字符的作品名')
  const found=adapter.search(q.trim())
  demand(Array.isArray(found),'扩展百科搜索没有返回作品列表')
  return found.slice(0,12).map(hit=>{
    const g=hit.game??hit
    const game=adapter.games.find(entry=>entry.id===(g.id??g))
    demand(game,'搜索结果中存在未登记的作品编号')
    return {gameId:game.id,title:game.title,steamId:game.steamId??null,
      moments:game.moments.map(m=>({momentId:m.id,label:m.label,tag:m.tag}))}
  })
}
