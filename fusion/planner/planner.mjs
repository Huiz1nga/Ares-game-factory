// Public model used by the comparison page. Keep the same catalogue and final
// readiness check as Studio, including its extra rules for consecutive scores.
import {evaluate as decide, isDeck, isSplit, canSend, deckEntry, deckSettings} from './decision.mjs'
import { games, search } from '../../library/explore.mjs'
import { change, controls, display, kinds, labels, MAX_TEXT, project, restore, resolve } from '../../studio/model.mjs'
import { names } from '../rules.mjs'
import {editChanges} from './revision.mjs'

export { games, search, kinds, labels, MAX_TEXT }
export const SOURCE = 'zaochang.planner.v1'
export const INTAKE = 'zaochang.intake.v1'
// Studio checks this ceiling on both selection and intake.
export const MAX_PICKS = 24
export function capacity(input) {
  return input.picks.length > MAX_PICKS ? '工作台每单最多接收 '+MAX_PICKS+' 项，请选择移除 '+(input.picks.length-MAX_PICKS)+' 项。' : ''
}
export const findGame = id => games.find(g => g.id === id)
export const blank = () => ({text:'', picks:[]})
export const sample = () => ({
  text:'我想收集 3 个目标，允许重试。',
  picks:[
    {gameId:'F2', momentId:'F2-route', priority:'must'},
    {gameId:'F1', momentId:'F1-neon', priority:'prefer'},
    {gameId:'SKY', momentId:'SKY-calm', priority:'prefer'}
  ]
})

// Reject a stale reference as a unit. Neither imported storage nor the user's
// Studio draft is ever repaired or written in place.
export function validate(input) {
  const source = {...project(),text:input?.text,picks:input?.picks}
  if (!Array.isArray(source.picks) || !source.picks.every(p => typeof p?.priority === 'string')) return null
  const draft = restore(source, games)
  return draft && {text:draft.text,picks:draft.picks}
}

export function pull(storage) {
  const raw = storage.getItem(SOURCE)
  if (raw === null) return blank()
  const data = validate(JSON.parse(raw))
  if (!data) throw Error('参考来源已失效或超过三款，请返回工作台核对。')
  return data
}

export function adjust(input, gameId, momentId, priority) {
  if (!resolve(games,{gameId,momentId})) throw Error('这项参考已失效。')
  const next={text:input.text, picks:change(input.picks,gameId,momentId,priority)}
  if (next.picks.length>input.picks.length && capacity(next)) throw Error('这份设计单已选满 '+MAX_PICKS+' 项，请先移除一项。')
  return next
}

export function evaluate(input) {
  if (capacity(input)) return {kind:'oversize',engine:null,params:null,playable:false,title:'请先精简参考',
    summary:capacity(input),applied:[],conflicts:[capacity(input)],questions:[],gaps:[]}
  return decide(input)
}
export const mapping = m => m.tag === 'chain' ? '连续两次得分，抵消一次失误' : names[m.tag] || '只记入设计单'
export const needsReview = plan => !!(plan.gaps.length || plan.questions.length)
export const readiness = plan => isSplit(plan)?'待二选一':!plan.playable ? (plan.conflicts.length ? '有冲突' : '暂不能试玩') :
  needsReview(plan) ? '部分可试玩' : '可试玩'

export function inspect(input, plan = evaluate(input)) {
  const books = new Map()
  for (const pick of input.picks) {
    const {game, moment} = resolve(games, pick)
    if (!books.has(game.id)) books.set(game.id, {game,entries:[]})
    if (isDeck(plan) || plan.kind) {
      const result = isDeck(plan) ? deckEntry(plan,pick,moment) :
        {status:isSplit(plan)?'待二选一':'暂不能试玩',tone:'warn',reason:plan.summary}
      books.get(game.id).entries.push({pick,moment,...result})
      continue
    }
    const source = '《'+game.title+'》「'+moment.label+'」（'+({prefer:'想要', must:'必须',exclude:'不要'})[pick.priority]+'）'
    const isChain = moment.tag === 'chain'
    const excluded = pick.priority === 'exclude'
    // A rejected sentence may mention the exclusion that vetoed it. Only
    // the beginning of a gap identifies the rejected source.
    const applied = plan.applied.find(line=>line.startsWith(source+' → ') ||
      (isChain && /^(连胜保护来自|已排除连胜保护)/.test(line)))
    const gap = plan.gaps.find(line=>line.startsWith(source))
    const strict = moment.tag==='strict' && !excluded && applied
    const conflict = plan.conflicts.find(line => line.includes(source) ||
      ((isChain || strict) && line.startsWith('同时选了连胜保护和失误即败')))
    const research = moment.tag === 'unsupported'
    // A rule can have a valid mapping while a different rule blocks the
    // whole prototype. Do not imply that a blocked prototype is playable.
    let status = '待取舍', tone = 'warn'
    if (conflict) {
      status = '有冲突'
      tone = 'bad'
    } else if (research && !excluded) {
      status = pick.priority === 'must' ? '锁定后无法试玩' : '仅设计单'
    } else if (gap) {
      status = '本次未采用'
    } else if (applied) {
      status = excluded ? '已排除' : plan.playable ? '试玩采用' : '可用于试玩'
      tone = excluded ? 'dim' : 'ok'
    }
    books.get(game.id).entries.push({pick, moment, status, tone, reason:conflict || gap || applied || ''})
  }
  return [...books.values()]
}

export function settings(plan) {
  if (!plan.playable) return {}
  if (isDeck(plan)) return deckSettings(plan)
  return {
    玩法:plan.title,
    ...Object.fromEntries(Object.entries(controls).map(([key,[label]])=>[label,display(key,plan.params[key])])),
    连胜保护:plan.chain ? '开启' : '关闭'
  }
}

// Evaluate the *entire* remaining brief so that text, exclusions, the default
// value of a slot and redundant sources all participate in a removal preview.
export function without(input, gameId, momentId) {
  const picks = input.picks.filter(p=>p.gameId!==gameId || (momentId!==undefined && p.momentId!==momentId))
  if (picks.length===input.picks.length) throw Error('找不到需要移除的参考。')
  const next = {text:input.text,picks}
  const before = evaluate(input), after = evaluate(next)
  const a = settings(before), b = settings(after)
  const changes=[]
  if (readiness(before)!==readiness(after)) changes.push(readiness(before)+' → '+readiness(after))
  if (before.playable && after.playable) {
    for (const key in a) if (Object.hasOwn(b,key) && a[key]!==b[key]) changes.push(key+' · '+a[key]+' → '+b[key])
    if (!changes.length) changes.push('玩法和参数不变')
  } else if (after.playable) changes.push('恢复试玩 · '+after.title)
  else if (before.playable) changes.push(after.title)
  const notes = {}
  for (const field of ['conflicts','gaps','questions','applied']) {
    notes[field] = {
      added:after[field].filter(line=>!before[field].includes(line)),
      removed:before[field].filter(line=>!after[field].includes(line))
    }
  }
  if (!changes.length) changes.push(after.title)
  const edits=editChanges(input,before,next,after)
  return {next,before,after,changes,edits,notes,removed:input.picks.length-picks.length}
}

export function transfer(input, storage, {confirmed=false, accepted=false, replace=false}={}) {
  if (confirmed!==true) throw Error('先确认要带入工作台的内容。')
  const data = validate(input)
  if (!data) throw Error('参考已失效，请先重新选择。')
  if (capacity(data)) throw Error(capacity(data))
  const plan = evaluate(data)
  if (!canSend(plan)) throw Error('请先解决取舍，选定能试玩的方案。')
  if (needsReview(plan) && accepted!==true) throw Error('还有未采用的要求，请先确认本次试玩范围。')
  if (!replace && storage.getItem(INTAKE)!==null) throw Error('已有待接收的设计单，请重新确认。')
  storage.setItem(INTAKE, JSON.stringify(data))
  return '/studio/?intake=1'
}

// These alternatives are previews, not a second resolver. Keep only changes
// to a single pick that clear a block or reduce an outstanding issue. Never
// alter the author's wording, bulk-unlock choices, or apply an alternative here.
export function alternatives(input, plan=evaluate(input)) {
  if (plan.kind || (plan.playable && !needsReview(plan))) return []
  const options=[]
  for (const {game,entries} of inspect(input,plan)) {
    for (const {pick,moment,tone} of entries) {
      if (tone!=='bad' && tone!=='warn') continue
      const {gameId,momentId,priority}=pick
      const modes = priority==='must' ? ['prefer',null] : priority==='prefer' && moment.tag!=='unsupported' ? ['must',null] : [null]
      for (const mode of modes) {
        const next=adjust(input,gameId,momentId,mode)
        const result=evaluate(next)
        if (result.conflicts.length>plan.conflicts.length || (plan.playable&&!result.playable)) continue
        const better = (!plan.playable && result.playable)
          || result.conflicts.length<plan.conflicts.length
          || (result.gaps.length<plan.gaps.length && result.playable)
        if (!better) continue
        options.push({game,moment,priority,mode,next,result})
      }
    }
  }
  return options
}

// Offering a first action is useful with references that only specify art or
// pacing. Show only additions that work, keeping every original character.
export function firstActions(input, plan=evaluate(input)) {
  if (plan.playable || plan.kind || isDeck(plan) || plan.conflicts.length) return []
  const options=[]
  for (const key of ['route','garden','grid']) {
    const phrase=names[key]
    const next={text:input.text+(input.text?'\n':'')+phrase,picks:input.picks}
    if (next.text.length>MAX_TEXT) continue
    const result=evaluate(next)
    if (result.playable && result.engine===key) options.push({key,phrase,next,result})
  }
  return options
}
