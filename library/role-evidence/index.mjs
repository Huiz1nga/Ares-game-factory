// Optional advice for a NEW trio. No catalogue, evidence dump, storage or action parser is imported.
// Callers pass the existing readers so the original studio remains unchanged.
const fit = kind => kind === 'part' || kind === 'core'
const passed = x => x?.proof?.decision === 'pass'
const span = p => Number.isSafeInteger(p?.at) && p.at >= 0 && Number.isSafeInteger(p?.size) && p.size > 0
function located(x) {
  if (span(x.archive) && ['summary','play'].includes(x.archive.field)) return true
  const s = x.store
  return Number.isSafeInteger(s?.appid) && s.appid > 0 && /^[0-9a-f]{64}$/i.test(s.digest) &&
    Array.isArray(s.evidence) && s.evidence.some(span)
}

// Both readers must already agree. This is a veto, never a new source of proof.
// Even two matching readings may be derived from the same underlying source.
export function inspectGameplay(row, {decisionScope, scopeFor}) {
  const [head, ...tail] = row.available[0]
  const match = head ? decisionScope(row, head).kind : 'none'
  const supported = fit(match) && passed(head) && fit(scopeFor(row, head).kind)
  const keep = {match, supported, alternate:null}
  if (row.editorial || match !== 'analogy' || head?.mode !== 'rule' ||
      head.confidence !== 'partial' || !passed(head)) return keep
  const alternatives = tail.filter(x => x.mode === 'rule' && x.confidence === 'strong' &&
    x.key === x.engine + '.' + x.pattern && x.engine !== head.engine && passed(x) && located(x) &&
    decisionScope(row, x).kind === 'part' && fit(scopeFor(row, x).kind))
  return alternatives.length === 1 ? {...keep, alternate:alternatives[0].key} : keep
}

// Input is the existing sorted list of authorized allocations. Never sort it in place.
// The tie ends before the position preferences, which still order equally good proposals.
export function compareOffers(ordered, evidence, allowAlternate = false) {
  const first = ordered[0]
  if (!first || !first.direct || first.grounded !== 3 || !['analogy','dossier'].includes(first.match)) return null
  if (first.match === 'dossier') {
    const tied = ordered.find(q => q.match === 'part' && q.key.slice(0,4).every((n,i) => n === first.key[i]) &&
      evidence[q.order[0]].supported)
    if (tied) return {source:tied, reason:'tied-part', key:null}
  }
  if (allowAlternate !== true) return null
  // Keep all three identities and proof levels. Do not demote the *same* title's editorial pick.
  // Select the smallest role change among eligible alternatives, independent of title or tag order.
  for (const q of ordered) {
    if (q.match !== 'analogy' || !q.direct || q.grounded !== 3) continue
    const key = evidence[q.order[0]].alternate
    if (key) return {source:q, reason:'optional-part', key}
  }
  return null
}

// Null means no *additional* advice over the selected mode. This API cannot commit or export.
// Provide the exact fresh-trio intent and explicitly opt in to each type of change.
// Never use with restored sessions, previews of edited recipes, or implicit first-item choices.
export function advise(request, readers) {
  if (!request || request.context !== 'fresh-trio' || request.base != null ||
      request.options != null || request.picks != null || request.challenge != null) return null
  const {ids, pinned, allowRoles, allowAlternate, allowMoreChanges = false} = request
  if (![allowRoles,allowAlternate,allowMoreChanges].every(x => typeof x === 'boolean') ||
      !Array.isArray(pinned) || pinned.length !== 3 || ![0,1,2].every(i => typeof pinned[i] === 'boolean') ||
      pinned[0] || (!allowRoles && !allowAlternate)) return null
  const orders = readers.arrangements(ids, {pinned:allowRoles ? pinned : [true,true,true]})
  if (!orders.length || orders.some(o => o.lost.length || o.plan.options.picks || o.plan.options.challenge ||
    o.plan.selections.some(x => x?.mode === 'custom'))) return null
  const rows = orders.find(o => !o.changes)?.plan.rows
  if (!rows) return null
  const evidence = rows.map(row => inspectGameplay(row, readers))
  const eligible = allowMoreChanges ? orders : orders.filter(q => q.changes <= orders[0].changes)
  const offer = compareOffers(eligible, evidence, allowAlternate)
  if (!offer) return null
  const {source, reason, key} = offer
  const row = source.plan.rows[0]
  const next = key ? row.available[0].find(x => x.key === key) : source.plan.selections[0]
  const before = orders[0].plan.selections[0]
  const explain = (r, x) => {
    const s = readers.decisionScope(r, x)
    return {id:r.id, key:x.key, kind:s.kind, why:s.why, loss:s.loss, operation:readers.describeMechanism(x)}
  }
  const from = explain(orders[0].plan.rows[0], before)
  const to = explain(row, next)
  if (!from.operation || !to.operation || to.kind !== 'part') return null
  return {reason, requiresChoice:true, originalIds:[...ids], baselineIds:[...orders[0].plan.ids],
    proposedIds:[...source.plan.ids], from, to}
}
