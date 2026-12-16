// The studio owns routing and the final branch choice. Only the original
// sentence and picks are transferable, never a selected or rewritten branch.
import {chooseGame} from '../../production/choice.mjs'
import {createGame, routes} from '../../production/deck/rules.mjs'
import {games, compile} from '../../library/explore.mjs'
import {makePlan, display} from '../../studio/model.mjs'

const resolveDecision = decision => decision.plan || makePlan(decision.input,games,compile)
export const isDeck = plan => Array.isArray(plan.sources)
export const isSplit = plan => plan.kind==='choice' && plan.canSelect===true
export const canSend = plan => plan.playable || isSplit(plan)

export function evaluate(input) {
  const decision=chooseGame(input)
  if (decision.kind!=='choice') return resolveDecision(decision)
  const branches=[]
  if (decision.canSelect) {
    for (const key of ['deck','route']) {
      const candidate=chooseGame(input,key)
      branches.push({key,retryChange:!!candidate.retryChange,plan:resolveDecision(candidate)})
    }
  }
  return {
    kind:'choice',canSelect:decision.canSelect,branches,
    engine:null,params:null,playable:false,
    title:decision.canSelect?'组牌或航道，等你选择':'暂时不能合成这一局',
    summary:decision.canSelect?'原话和参考会一起带到创作室，由你决定先做哪一种。':decision.reason,
    conflicts:decision.canSelect?[]:[decision.reason],questions:[],gaps:[],applied:[]
  }
}

const fields={palette:'配色',pace:'风力压力',target:'投递单数',forgiving:'失误重选'}
const keyNames={palette:'配色',pace:'风阻',target:'投递目标',forgiving:'失误后',deck:'玩法',route:'玩法'}
export const deckAxis = source => keyNames[source?.field]
export const deckValue = (field,value) => {
  switch (field) {
    case 'deck': return '每站选一张牌加入下一手'
    case 'route': return '每回合选近岸或跨岭'
    case 'target': return value+' 单'
    case 'forgiving': return value?'可重选一次':'失误即结束'
    case 'pace': return value==='brisk'?'高风阻':'标准风力'
    case 'palette': return display(field,value)
  }
}

// Do not reuse a blanket catalogue tag as evidence for the card game.
// Its compiler can opt individual play/rule items in AND reject old mappings.
export function deckEntry(plan,pick,moment) {
  const source=plan.sources.find(s=>s.gameId===pick.gameId && s.momentId===pick.momentId)
  if (!source) return {
    status:'组牌未支持',tone:'warn',reason:plan.gaps.find(g=>g.includes('「'+moment.label+'」'))||'组牌送货无法采用此项。'
  }
  const skip=source.priority==='exclude'
  const fixed=['route','deck'].includes(source.field)
  const conflict=plan.conflicts.find(line=>fixed
    ? skip && line.includes('「'+source.label+'」')
    : line.startsWith(fields[source.field]))
  const action=deckValue(source.field,source.value)
  const reason=(skip?'排除':pick.priority==='must'?'锁定':'采用')+'“'+action+'”'
  return {source,
    status:conflict?'有冲突':skip?'已排除':plan.playable?'试玩采用':'待核对',
    tone:conflict?'bad':skip?'dim':'ok',
    reason:conflict || (plan.playable?reason:'本项可对应“'+action+'”，整局仍有未解决的要求。')}
}

const cards = new Map()
export function catalogAction(game,moment,inDeck=false) {
  const key=JSON.stringify([game.id,moment.id,inDeck])
  if (!cards.has(key)) {
    const pick={gameId:game.id,momentId:moment.id,priority:'prefer'}
    const d=chooseGame({text:inDeck?'组牌':'',picks:[pick]})
    const source=d.plan?.sources?.[0]
    // undefined means this item stays on the standard path, null is a
    // rejected deck item. Only a registered source may advertise a rule.
    cards.set(key,d.kind==='standard'?undefined:source?deckValue(source.field,source.value):null)
  }
  return cards.get(key)
}

export function deckSettings(plan) {
  const state=createGame(plan.params).snapshot()
  const [near,far]=routes(state)
  return {
    玩法:'组牌送货',配色:deckValue('palette',state.params.palette),
    风阻:deckValue('pace',state.params.pace),失误后:deckValue('forgiving',state.params.forgiving),
    投递目标:state.target+' 单',金币目标:String(state.goal),重选次数:String(state.retries),
    首站近岸风力:String(near.need),首站跨岭风力:String(far.need)
  }
}

export function restrictions(plan) {
  const rows=[]
  for(const [k,v] of Object.entries(plan.locks)) rows.push('锁定'+deckValue(k,v))
  for(const [k,values] of Object.entries(plan.excluded)) for (const v of values) rows.push('排除'+deckValue(k,v))
  return rows
}
