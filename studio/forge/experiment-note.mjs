// Optional changes go in the next-iteration section of an author's brief.
// A paper experiment does not change the exported runtime or claim a new source feature.
import {optionsFor} from '../../research/opensource/constraints/author.mjs'
const guidance={
  map:{
    construct:['把材料留给下一处','先画出下一关能继承的两处旧路或岸边。第一次拆掉，另一次保留，观察下一轮还要搭几格。','用同一张小地图试两次，检查旧格已占用的材料没有再领一遍。','仅试摆格和补给，不将开局资源当作分数。'],
    expedition:['返程也要用的气泉','靠近气泉时先显示补氧量和回营后的恢复条件，再把选择留给玩家。','同一趟来回经过同一口气泉，第一次恢复，第二次不应恢复。回船后重试。','提示只能估算眼前补给，不会替玩家选择路线。']
  },
  store:{
    construct:['拆旧换新的预览','搭建前先预览剩余材料，材料为零时仍允许拆掉自己搭的格子。','用掉所有材料，拆回一格再重新搭建。对比实际库存、占用量和下一步能做的操作。','只试搭拆，不能把礁石也当作可回收材料。'],
    expedition:['把空位画在背包上','出发前显示每件收获占用的格数。装不下时先让玩家看到差几个位置。','背包只剩一格时，再拿一件占两格的重物，核对拒收、物件位置、氧耗和分数。','重物有大小之分的局才适用，不能抢先记成已交货。']
  }
}
export function proposalFor(c){
  if(!c||!['construct','expedition'].includes(c.engine))return []
  const ideas=optionsFor({engine:'settle'})
  return ideas.flatMap(idea=>{
    const axis=idea.id.slice('constraints-'.length)
    const entry=guidance[axis]?.[c.engine]
    if(!entry||c.engine==='expedition'&&c.pattern!=='sweep'&&axis==='store'||c.engine==='construct'&&c.pattern==='switch'&&axis==='map')return []
    const [title,action,test,limit]=entry
    return [{title,action,test,limit,sources:idea.sources,id:idea.id}]
  })
}
