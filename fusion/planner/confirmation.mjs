import {editOptions} from './revision.mjs'
import {isDeck} from './decision.mjs'

// Count selected moments, not games or the number of parameter differences.
// Rows use the same remove-one-and-recompile result as the detailed comparison.
export function confirmation(input,plan,rows) {
  if (!plan.playable || !rows.length) return null
  const counts={enabled:0,changed:0,default:0,design:0}
  const other={shared:0,excluded:0,miss:0}
  for (const {effect} of rows) {
    const code=effect.code==='changed' && effect.changes.some(c=>c.key==='玩法')?'enabled':effect.code
    if (Object.hasOwn(counts,code)) counts[code]++
    else if (Object.hasOwn(other,code)) other[code]++
  }
  let pace=''
  const calm=rows.filter(r=>r.moment.tag==='calm' && r.pick.priority!=='exclude' && r.effect.code!=='miss')
  if (calm.length && !isDeck(plan) && plan.params.pace==='calm') {
    const brisk=editOptions(input,plan).find(f=>f.field==='pace').choices.find(c=>c.value==='brisk')
    const locked=calm.some(r=>r.pick.priority==='must')
    const unchanged=calm.some(r=>r.effect.code==='default')
    if (brisk.reason) pace=locked?'已锁定舒缓'+(unchanged?'（默认）':'')+'，改版须先解锁才能选明快。':'当前改版不能选明快，请先调整节奏限制。'
    else pace=(unchanged?'舒缓与默认一致':'当前为舒缓')+'，改版时仍可选明快。'
  }
  return {counts,other,pace}
}
