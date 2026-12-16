// Compare the editable options exposed in the actual authoring tools.
// These previews never rewrite the original brief or send a version.
import {controls, limits} from '../../studio/model.mjs'
import {games, compile} from '../../library/explore.mjs'
import {revise} from '../../production/deck/compiler.mjs'
import {isDeck, deckValue} from './decision.mjs'

export function valueLabel(plan,key,v) {
  if (isDeck(plan)) return deckValue(key,v)
  if (key==='target') return v+({grid:' 颗',route:' 道光环',garden:' 单'})[plan.engine]
  return controls[key][1].find(([value])=>value===v)?.[1]
}

export function editOptions(input,plan) {
  if (!plan.playable) return []
  const deck=isDeck(plan)
  const denied=deck?new Map():limits(input,games,compile,plan.params)
  if (plan.chain) denied.set('forgiving:false','连胜保护需要保留失误补救')
  return Object.entries(controls).map(([field,[label,options]])=>{
    const name=(deck && ({pace:'风阻',target:'投递目标',forgiving:'失误后'})[field]) || label
    const choices=options.map(([value])=>{
      const active=value===plan.params[field]
      let reason=denied.get(field+':'+value)
      if (deck && !active) {
        if (Object.hasOwn(plan.locks,field)) reason=name+'已锁定'
        else if (plan.excluded[field]?.includes(value)) reason='已排除这一项'
      }
      return {value,active,reason,label:valueLabel(plan,field,value)}
    })
    return {field,name,choices}
  })
}

export function previewEdit(input,plan,field,value) {
  const item=editOptions(input,plan).find(f=>f.field===field)?.choices.find(c=>c.value===value)
  if (!item) throw Error('这项不在当前可调整的范围内。')
  if (item.reason) throw Error(item.reason)
  if (item.active) return plan
  return isDeck(plan) ? revise(plan,{[field]:value}) : {...plan,params:{...plan.params,[field]:value}}
}

export function editChanges(input,before,next,after) {
  if (!before.playable || !after.playable || before.engine!==after.engine) return []
  const from=editOptions(input,before)
  const to=editOptions(next,after)
  return from.flatMap(({name,choices},idx)=>{
    const previous=choices.filter(c=>!c.reason).map(c=>c.label)
    const future=to[idx].choices.filter(c=>!c.reason).map(c=>c.label)
    const released=future.filter(v=>!previous.includes(v))
    const blocked=previous.filter(v=>!future.includes(v))
    if (!released.length && !blocked.length) return []
    return [{name,previous,future,released,blocked}]
  })
}

export function editNotice({released,blocked}) {
  return [released.length?'改版原本不能选 '+released.join('、')+'，移除后可选':'',
    blocked.length?'移除后不能再选 '+blocked.join('、'):''].filter(Boolean).join('。')
}
