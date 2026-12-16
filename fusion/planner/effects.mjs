// A contribution is measured by running the same Studio compiler with and
// without one item. A control preview instead compares to what's on screen.
import {adjust, evaluate, inspect, settings, labels, mapping, MAX_PICKS} from './planner.mjs'
import {deckAxis, deckValue, isDeck, isSplit} from './decision.mjs'
import {slotOf} from '../parse.mjs'
import {names} from '../rules.mjs'
import {controls} from '../../studio/model.mjs'
import {createGame} from '../../production/rules.mjs'

const defaults = new Map()
function defaultPlan(engine) {
  if (!defaults.has(engine)) defaults.set(engine,evaluate({text:engine==='deck'?'组牌':names[engine],picks:[]}))
  return defaults.get(engine)
}

// Read values from the actual initial game state. Cache small immutable
// numbers, never a running game or a user's text.
const measured=new Map()
export function opening(plan) {
  const {pace,target,forgiving}=plan.params
  const key=[plan.engine,pace,target,forgiving].join('/')
  if (!measured.has(key)) {
    const {steps,retries,limitMs,slowMs,fastMs}=createGame(plan).state
    const values={'重试次数':retries}
    if (steps!==undefined) values['可走步数']=steps
    if (limitMs!==undefined) values['每单秒数']=limitMs/1000
    if (slowMs!==undefined) {
      values['慢行秒数']=slowMs/1000
      values['快行秒数']=fastMs/1000
    }
    measured.set(key,values)
  }
  return measured.get(key)
}

export function differences(before,after) {
  // A blocked compiler response also includes parameter placeholders.
  // Never describe those values as a running version.
  if (!before.playable || !after.playable) return []
  const a=settings(before), b=settings(after)
  if (!isDeck(after) && before.engine===after.engine && (before.params.pace!==after.params.pace ||
    before.params.target!==after.params.target || before.params.forgiving!==after.params.forgiving)) {
    Object.assign(a,opening(before))
    Object.assign(b,opening(after))
  }
  return Object.keys(b).filter(k=>Object.hasOwn(a,k)&&a[k]!==b[k]).map(key=>({key,from:a[key],to:b[key]}))
}
export const describe = changes=>changes.map(({key,from,to})=>key+' · '+from+' → '+to).join('，')

export function overall(input,plan=evaluate(input)) {
  if (!input.picks.length || !plan.playable) return null
  const plain=evaluate({text:input.text,picks:[]})
  const baseline=plain.playable?plain:defaultPlan(plan.engine)
  if (!baseline?.playable) return null
  return {label:plain.playable?'只用原话':'本玩法默认',changes:differences(baseline,plan)}
}

function samePick(p,g,m) { return p.gameId===g.id && p.momentId===m.id }
const dimensions={engine:'玩法',chain:'连胜保护'}
function axis(tag) {
  const key=slotOf(tag)||tag
  return dimensions[key]||controls[key]?.[0]
}

function result(before,after,entry) {
  const {moment:m,pick,tone,status}=entry
  const skip=pick.priority==='exclude'
  const changes=differences(before,after)
  const actual=settings(after)
  const deck=isDeck(after)
  const key=deck?deckAxis(entry.source):axis(m.tag)
  const action=entry.source?deckValue(entry.source.field,entry.source.value):mapping(m)
  const pack=(code,label,detail,short,color='dim')=>({code,label,detail,short,tone:color,changes})
  if (isSplit(after)) return pack('choice','待二选一','到创作室选择组牌或航道','二选一','warn')
  if (after.kind) return pack('waiting','暂不能试玩',after.summary,'暂不支持','warn')
  if (deck && !entry.source) return pack('blocked','组牌未支持','组牌送货无法采用此项。保留时不能试玩。','阻止试玩','bad')
  if (tone==='bad') return pack('conflict','有冲突','与其他要求冲突，需先取舍','有冲突','bad')
  if (!deck && m.tag==='unsupported') {
    if (skip && after.conflicts.length) return pack('conflict','排除后有冲突',after.conflicts[0],'有冲突','bad')
    if (skip && before.playable && after.playable && changes.length)
      return pack('changed','排除后改为',describe(changes),after.title,'ok')
    if (skip && before.playable && !after.playable)
      return pack('stopped','暂不能试玩','排除后需要重新确定玩法','暂停试玩','warn')
    if (skip) return pack('excluded','已排除','不采用此项，暂无对应玩法','不采用')
    if (pick.priority==='must') return pack('blocked','锁定后无法试玩','暂未支持。改为想要可保留在设计单。','阻止试玩','bad')
    return pack('design','仅入设计单','本项暂无试玩规则，锁定会阻止试玩','仅记录','warn')
  }
  if (!after.playable) {
    if (after.conflicts.length) return pack('waiting','等冲突解决',action+'，冲突解决后再核对','仍有冲突','warn')
    if (before.playable) return pack('stopped','暂不能试玩',skip?'排除后缺少可用玩法或规则':'请先调整要求','暂停试玩','warn')
    if (skip) return pack('excluded','已排除','已排除“'+action+'”，请另选玩法','已排除')
    return pack('pending','待定',action+'，需先有可试玩方案','待定','warn')
  }
  if (!before.playable) return pack('enabled','开启试玩',after.title+' · '+(skip?'排除':'')+action,'可试玩','ok')
  if (changes.length) {
    const d=changes[0]
    const caption=d.key==='连胜保护'?d.to+'保护':d.key==='目标数'?'目标 '+d.to:d.to
    return pack('changed','改变试玩',describe(changes),caption,'ok')
  }
  if (deck && entry.source.field==='deck') return pack('shared','已采用组牌',action+'，还有其他组牌依据','已采用','ok')
  if (deck && entry.source.field==='route') return pack('shared','组牌固定动作',action+'，移除后不变','固定动作')
  if (skip) return pack('excluded','已排除','已避开这项，当前玩法和参数不变','保持不变')
  if (status==='本次未采用') return pack('miss','未采用',key?'仍用'+actual[key]+'，这项未生效':'当前试玩不变','未采用','warn')
  const normal=settings(defaultPlan(after.engine))
  if (key && key!=='玩法' && actual[key]===normal[key]) {
    return pack('default','与默认一致',key+'仍为'+actual[key]+'，移除也不变','默认不变')
  }
  return pack('shared','已有相同设置',(key?key+'仍为'+actual[key]:'试玩参数不变')+'，另有相同依据','已经有了')
}

function caption(now,candidate,impact,chosen) {
  if (chosen) return '已选'
  if (!candidate.playable && now.playable && impact.code==='excluded') return '缺少玩法'
  if (!candidate.playable || impact.code==='design') return impact.short
  if (!now.playable) return '可试玩'
  const delta=differences(now,candidate)
  if (delta.length) {
    const {key,to}=delta[0]
    return key==='连胜保护'?to+'保护':key==='目标数'?'目标 '+to:to
  }
  return ['changed','enabled'].includes(impact.code)?'保持不变':impact.short
}

// In a picker, "想要" is an explicitly labelled preview only. On a card the
// badge always describes the selected priority, never an unselected variant.
export function explain(input,game,moment,plan=evaluate(input)) {
  const current=input.picks.find(p=>samePick(p,game,moment))
  if (!current && input.picks.length>=MAX_PICKS) return null
  const base=current?evaluate(adjust(input,game.id,moment.id,null)):plan
  const choices={}
  for (const priority of Object.keys(labels)) {
    const chosen=current?.priority===priority
    const next=chosen?input:adjust(input,game.id,moment.id,priority)
    const after=chosen?plan:evaluate(next)
    const row=inspect(next,after).find(b=>b.game.id===game.id).entries.find(e=>e.moment.id===moment.id)
    const impact=result(base,after,row)
    choices[priority]={...impact,preview:caption(plan,after,impact,chosen),delta:differences(plan,after),playable:after.playable}
  }
  const entry=choices[current?.priority||'prefer']
  if (!current && entry.code==='default') entry.detail=entry.detail.replace('移除也不变','保持默认')
  const other=Object.keys(labels).find(k=>k!==current?.priority&&choices[k].delta.length)
  let hint=''
  if (entry.code==='design') {
    const alternative=game.moments.find(m=>m.tag!=='unsupported'&&!input.picks.some(p=>samePick(p,game,m)))
    if (alternative) hint='本作还可选「'+alternative.label+'」'
  } else if (other && ['default','shared','miss','excluded'].includes(entry.code)) {
    hint=(current?'改为':'选')+'“'+labels[other]+'” · '+describe(choices[other].delta)
  } else if (['conflict','blocked'].includes(entry.code)) {
    const fix=Object.keys(labels).find(k=>choices[k].playable)
    hint=fix?'改为“'+labels[fix]+'”可恢复试玩':'到“查看取舍”比较可选改法'
  }
  return {...entry,choices,hint}
}
