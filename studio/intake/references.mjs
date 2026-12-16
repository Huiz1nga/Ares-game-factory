import {startsDeck,readyGame,roleForMoment} from '../../library/support.mjs'
import {choices,counts,names} from '../../fusion/rules.mjs'
import {paramsOf} from '../../production/deck/rules.mjs'
import {getPick,preview,search} from './guide.mjs'
export {startsDeck,readyGame,roleForMoment}

// 只认同一作品的明确来源，不能从题材相似或同款其他选项推断替代关系。
export function alternativeFor(game,raw){
  if(!raw?.sourceTag||roleForMoment(game,raw))return null
  const options=game.moments.filter(m=>m.basis===raw.label&&
    (m.kind==='art'?'art':'play')===raw.kind&&roleForMoment(game,m))
  return options.length===1?options[0]:null
}
export function replaceReference(state,{gameId,momentId,priority,target}){
  const index=state.picks.findIndex(p=>p.gameId===gameId&&p.momentId===momentId)
  const pick=state.picks[index]
  if(!pick||pick.priority!==priority||!['must','prefer'].includes(priority))
    throw Error('选择已变更或已排除，请重新核对。')
  const {game,moment}=getPick(pick)
  if(!target||alternativeFor(game,moment)?.id!==target)throw Error('没有对应的简化项。')
  if(state.picks.some(p=>p.gameId===gameId&&p.momentId===target))
    throw Error('简化项已单独设置，请分别核对两项。')
  const picks=state.picks.slice()
  picks[index]={...pick,momentId:target}
  return {...state,picks}
}

export function findReferences(query,onlyReady){
  const results=search(query)
  return onlyReady?results.filter(readyGame):results
}
const colors={mint:'薄荷绿',ink:'墨线',dusk:'暮色',neon:'霓虹'}
const units={grid:'颗晶石',garden:'单',route:'道光环',deck:'单'}
const tags=new Map()
for(const [key,options] of Object.entries(choices)){
  for(const tag of options){
    const value=key==='target'?counts[tag]:key==='forgiving'?tag==='forgiving':tag
    tags.set(tag,{field:key,value})
  }
}
const defaults=Object.fromEntries(Object.entries(choices).filter(([k])=>k!=='engine')
  .map(([key,options])=>[key,tags.get(options[0]).value]))
const deckDefaults=paramsOf()

export function roleOf(game,moment){
  const role=roleForMoment(game,moment)
  if(role)return {play:'玩法',art:'画风',feel:'手感'}[role]
  if(moment.kind==='art')return '画风'
  if(moment.kind==='feel'||['forgiving','strict','short','long'].includes(moment.tag))return '手感'
  return '玩法'
}
function effect(field,value,engine='deck'){
  switch(field){
    case 'deck':return '组牌送货，每站选牌入组'
    case 'route':return '每站选路线'
    case 'engine':return names[value]
    case 'palette':return colors[value]+'配色'
    case 'forgiving':return !value?'失误即结束':engine==='deck'?'允许重选一次':'允许重试'
    case 'target':return value+' '+(units[engine]||'个目标')
    case 'pace':return engine==='deck'?(value==='brisk'?'高风阻':'标准风力'):names[value]
  }
  return ''
}
export function candidateHint(game,moment){
  if(startsDeck(game,moment))return '可开启组牌送货，每站选一张新牌加入下一手。'
  const mapping=tags.get(moment.tag)
  if(moment.tag==='chain')return moment.description
  if(!mapping)return '仅记录，暂不支持这一项。'
  const {field,value}=mapping
  if(field==='engine')return '可提取的动作是'+names[value]+'。'
  if(field==='palette')return '只提取'+effect(field,value)+'，不带入原作画面。'
  if(field==='target')return '可把过关目标调为 '+value+' 个。'
  if(field==='forgiving')return value?'允许失误后重试，次数由玩法决定。':'失误就结束本局。'
  return names[value]+'，具体变化取决于玩法。'
}

// 与同一份原稿移除这一项后的结果对照。相同数值可能来自默认值，也可能来自原话或另一项参考。
function sameSetting(state,pick,plan,field){
  if(!state)return false
  const rest=state.picks.filter(p=>p.gameId!==pick.gameId||p.momentId!==pick.momentId)
  const other=preview({...state,picks:rest})
  return other.playable&&other.engine===plan.engine&&other.params[field]===plan.params[field]
}
export function selectedHint(pick,plan,state){
  const {moment,game}=getPick(pick)
  const excluded=pick.priority==='exclude'
  if(plan.kind==='choice')return excluded?'要求排除，选定玩法后核对':'待选定玩法后核对'
  const deck=plan.kind==='deck'
  const source=deck?plan.sources.find(s=>s.gameId===pick.gameId&&s.momentId===pick.momentId):tags.get(moment.tag)
  if(!deck&&moment.tag==='chain'){
    if(excluded)return '已排除连胜保护'
    return plan.playable&&plan.chain?'已采用 · 连续得分两次可抵消一次失误':'连胜保护待核对'
  }
  if(!source){
    if(deck)return '当前组牌玩法暂不支持这一项。'
    if(excluded)return '已排除这项参考'
    return startsDeck(game,moment)?'组牌要求待核对':'仅记录，暂不支持这一项。'
  }
  const {field,value}=source
  const name=effect(field,value,deck?'deck':plan.engine)
  if(!plan.playable){
    const reason=plan.conflicts.length?'待解决冲突':plan.gaps.length?'待核对未支持项':'选定玩法后核对'
    return (excluded?'要求排除':'要求采用')+name+'，'+reason
  }
  if(field==='deck'||field==='route'||field==='engine'){
    if(excluded)return '已排除 · '+name
    if(field==='engine'&&plan.engine!==value)return '本版未采用'+name
    return (pick.priority==='must'?'必须保留':'采用')+' · '+name
  }
  const current=plan.params[field]
  const unchanged=sameSetting(state,pick,plan,field)
  const actual=effect(field,current,plan.engine)
  if(excluded)return '已排除'+name+'，本版'+(unchanged?'仍为':'采用')+actual+'。改版也不能选'+name+'。'
  if(current!==value)return '本版未采用'+name+'，实际为'+actual
  const locked=deck?plan.locks[field]===value:pick.priority==='must'
  const status=locked?'已锁定 · '+name:'已采用 · '+name+'，可改版'
  const sameDefault=(deck?deckDefaults:defaults)[field]===value
  if(sameDefault)return status+'。与默认值相同'+(unchanged?'，去掉此项仍不变。':'。')
  if(unchanged)return status+'。去掉此项仍是'+actual+'。'
  return status
}
export function exclusions(plan){
  if(plan.kind!=='deck'||!plan.playable)return []
  return Object.entries(plan.excluded).flatMap(([field,values])=>values.map(v=>effect(field,v)))
}
export function selectionSummary(plan){
  if(plan.conflicts.length)return '有冲突 · '+plan.conflicts[0]
  if(plan.kind==='choice')return plan.canSelect?'组牌与航道待选，带入创作室后确认。':plan.summary
  if(plan.kind!=='deck')return plan.gaps[0]||''
  if(!plan.playable)return plan.gaps[0]||plan.questions[0]||plan.summary
  const excluded=exclusions(plan)
  return '组牌送货 · '+plan.summary+(excluded.length?' 已排除'+excluded.join('、')+'。':'')
}
