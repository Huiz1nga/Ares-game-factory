import {chooseGame} from '../production/choice.mjs'
import {slotOf} from '../fusion/parse.mjs'

// 依赖选择器和只读数据库，不导入检索、筛选或任何页面模块。
// 同一参考只试算一次。以作品和时刻组成的键隔离缓存，避免跨作品同名误判。
const cache=new WeakMap()
export function startsDeck(game,moment){
  if(typeof game?.id!=='string'||typeof moment?.id!=='string')return false
  let byMoment=cache.get(game)
  if(!byMoment){
    byMoment=new Map()
    cache.set(game,byMoment)
  }
  if(!byMoment.has(moment.id)){
    const pick={gameId:game.id,momentId:moment.id,priority:'prefer'}
    const {kind,plan}=chooseGame({text:'',picks:[pick]})
    const ready=kind==='deck'&&plan?.engine==='deck'&&plan.playable&&
      plan.sources.some(s=>s.gameId===game.id&&s.momentId===moment.id&&s.field==='deck')
    byMoment.set(moment.id,!!ready)
  }
  return byMoment.get(moment.id)
}

export function readyGame(game){
  return !!(game?.ready||game?.moments?.some(moment=>startsDeck(game,moment)))
}

// 用途描述能带入原型的选项。百科原始玩法和画风标签只用于检索。
const roleOrder=['play','art','feel']
export function roleForMoment(game,moment){
  if(!game||!moment)return ''
  // 可单独开启牌局的动作优先，包括原先标为 rule 的组牌动作。
  if(startsDeck(game,moment))return 'play'
  if(!slotOf(moment.tag)&&moment.tag!=='chain')return ''
  if(moment.kind==='rule')return 'feel'
  return roleOrder.includes(moment.kind)?moment.kind:''
}

export function rolesForGame(game){
  const roles=new Set()
  for(const moment of game?.moments||[]){
    const role=roleForMoment(game,moment)
    if(role)roles.add(role)
  }
  return roleOrder.filter(role=>roles.has(role))
}
