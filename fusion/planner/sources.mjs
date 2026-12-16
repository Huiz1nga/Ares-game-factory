import {slotOf} from '../parse.mjs'
import {isDeck,deckValue} from './decision.mjs'
import {opening} from './effects.mjs'
import {valueLabel} from './revision.mjs'
import {createGame, routes} from '../../production/deck/rules.mjs'

export const roles={play:'玩法', art:'画风', feel:'手感', rule:'规则'}

function fieldOf(row) {
  return row.source?.field || slotOf(row.moment.tag) || row.moment.tag
}
function roleOf(row) {
  const field=fieldOf(row)
  if (['engine','deck','route'].includes(field)) return 'play'
  if (field==='palette') return 'art'
  if (field==='pace') return 'feel'
  return row.moment.kind
}

export function scope(plan,row,effect) {
  const field=fieldOf(row)
  const kind=roleOf(row)
  const label=roles[kind]
  const show=(summary,detail='')=>{
    if (effect.code==='default') summary='默认不变 · '+effect.detail.split('，')[0]
    if (effect.code==='shared') summary=effect.detail
    return {kind,label,summary,detail}
  }
  if (effect.code==='design') return show('仅入设计单 · 本局没有此项','还未实现“'+row.moment.label+'”。')
  if (effect.code==='miss') return show('已被覆盖 · '+effect.detail,'保留了参考，当前没有采用这项。')
  if (!plan.playable) return show(effect.label+' · '+row.moment.label)
  if (row.pick.priority==='exclude') {
    if (field==='unsupported') return show('不采用“'+row.moment.label+'”')
    return show('已排除 · '+row.moment.label,effect.detail)
  }
  const deck=isDeck(plan)
  if (kind==='play') {
    if (deck && row.source) return show(deckValue(field,row.source.value),'本局只在两条邮路间选择，出牌送货。')
    return {
      route:show('在岔路选航道，控速穿环','只借选路和控速，不能自由驾驶。'),
      garden:show('采收、配货、交单','按订单选水果，保留每单倒计时。'),
      grid:show('走方格，规划收集路线','在固定格子里避开裂石、收集晶石。')
    }[plan.engine] || show(effect.detail)
  }
  if (field==='palette') {
    return show('仅换成'+valueLabel(plan,field,plan.params[field])+'配色','沿用试玩的场景和角色，不移植原作画面。')
  }
  if (field==='pace') {
    if (deck) {
      const [near,far]=routes(createGame(plan.params).snapshot())
      return show('只调风阻 · 首站近岸 '+near.need+' / 跨岭 '+far.need,'只调整路线的风力要求，出牌没有倒计时。')
    }
    const values=opening(plan)
    if (plan.engine==='route') return show('只调过环时间 · 慢行 '+values.慢行秒数+' 秒 / 快行 '+values.快行秒数+' 秒',
      '时间按整段保持同一速度计算，操作方式不变。')
    if (plan.engine==='garden') return show('只调每单时限 · '+values.每单秒数+' 秒','从采摘第一颗水果开始计时。')
    if (plan.engine==='grid') return show('只调可走步数 · '+values.可走步数+' 步','改变步数预算，不增加倒计时。')
  }
  if (field==='target') return show('目标改为 '+valueLabel(plan,field,plan.params[field]))
  if (field==='forgiving') {
    const retries=deck?createGame(plan.params).snapshot().retries:opening(plan).重试次数
    return show(retries?'失误后可'+(deck?'重选':'重试')+' '+retries+' 次':'一次失误就结束')
  }
  if (field==='chain') return show('连续得分两次可抵消一次失误')
  return show(effect.detail)
}

// Keep distinct roles in the first three rows, even if the first work has
// several selected moments. The original order of input.picks never changes.
export function orderSources(rows) {
  const lead=[]
  for (const kind of Object.keys(roles)) {
    if (lead.length>=3) break
    const same=rows.filter(row=>row.scope.kind===kind)
    const best=same.find(row=>row.effect.tone==='ok')||same[0]
    if(best) lead.push(best)
  }
  return [...lead,...rows.filter(row=>!lead.includes(row))]
}
