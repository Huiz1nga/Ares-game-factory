import { logEvent } from './core.mjs'

// 与路程、订单倒数等自然流逝量解耦。只认实机输入后的步数增长。
export function evidence(before, after, source) {
  if (!before || !after || !['click', 'key', 'touch'].includes(source)) return false
  if (Number.isSafeInteger(after.moves)) return after.moves > before.moves
  return after.signature !== before.signature
}
function snapshot(game) {
  const s = game.getState()
  if (!['playing','lost','won'].includes(s?.status)) throw new Error()
  return { status: s.status, moves: s.moves, score: Number.isSafeInteger(s.score) ? s.score : undefined,
    signature: JSON.stringify([s.status, s.score, s.steps, s.cell, s.basket, s.lane, s.speed, s.mistakes, s.running]) }
}

export function connect(el, mount, plan, side, { changed, failed, save }) {
  const ctrl = new AbortController()
  const now = () => Math.round(performance.now())
  let start = now(), lastStart = null, game, stopped = false, timer
  const tick = () => {
    const n = now()
    if (lastStart !== null) { side.visibleMs += n - lastStart; lastStart = n }
  }
  const read = () => {
    const snap = snapshot(game)
    side.status = snap.status
    side.score = snap.score
    return snap
  }
  function dispose() {
    if (stopped) return
    stopped = true
    ctrl.abort()
    clearInterval(timer)
    tick()
    try { game?.destroy() } catch { side.destroyFailed = true }
    el.replaceChildren()
    side.endedAt = Date.now()
  }
  function error(code) {
    if (stopped) return
    side.failure = code
    dispose()
    failed()
  }
  const finish = () => {
    if (!stopped) {
      try { read() } catch { return error('state') }
      dispose()
      logEvent(side, 'end')
      return true
    }
    return false
  }
  let pending
  function resetEvidence() {
    pending = null
    tick()
    read()
    side.resets++
    logEvent(side, 'reset')
    changed()
    save()
  }
  function reset() {
    if (stopped) return
    const previous = side.resets
    try {
      game.reset()
      if (previous === side.resets) resetEvidence()
    } catch { error('reset') }
  }
  function verify(input, action) {
    if (stopped || !input || pending !== input) return
    pending = null
    try {
      const after = read()
      if (!evidence(input.before, after, input.source)) return
      tick()
      side.actions++
      side.firstActionMs ??= side.visibleMs
      logEvent(side, input.source, true)
      if (!side.omitted) {
        const event = side.events.at(-1)
        event.moves = after.moves
        event.score = after.score
        if (['left','right','up','down','slow','fast','undo','berry','pear','grape','ship'].includes(action))
          event.action = action
      }
      changed()
      save()
    } catch { error('state') }
  }
  function capture(e) {
    if (stopped || !e.isTrusted || e.repeat || e.metaKey || e.altKey || e.ctrlKey || document.hidden) return
    if (e.type === 'keydown' && !/^(Arrow(Up|Down|Left|Right)|Enter| |[a-zA-Z0-9])$/.test(e.key)) return
    const source = e.type === 'keydown' ? 'key' : e.pointerType === 'touch' ? 'touch' : 'click'
    let before
    try { before = read() } catch { return error('state') }
    const input = pending = { source, before }
    // 优先按同步状态事件核对。无事件的挂载器在输入传播完成后读取状态。
    setTimeout(() => verify(input), 0)
  }
  try {
    game = mount(el, structuredClone(plan))
    if (!game || ['destroy','reset','getState'].some(k => typeof game[k] !== 'function')) throw new Error()
  } catch {
    side.mountMs = now() - start
    error('mount')
    return null
  }
  side.mountMs = now() - start
  try { read() } catch { error('state'); return null }
  logEvent(side, 'mount')
  if (!document.hidden) lastStart = now()
  const signal = ctrl.signal
  el.addEventListener('zc:state', e => {
    if (e.detail?.type === 'reset') {
      try { resetEvidence() } catch { error('reset') }
    } else if (e.detail?.action) verify(pending, e.detail.action)
    else {
      try {
        const status = side.status
        tick()
        read()
        if (status !== side.status) { logEvent(side, 'status'); changed(); save() }
      } catch { error('state') }
    }
  }, { signal })
  for (const type of ['click','keydown','pointerdown']) {
    el.addEventListener(type, capture, { capture: true, signal })
  }
  document.addEventListener('visibilitychange', () => {
    tick()
    lastStart = document.hidden ? null : now()
    if (document.hidden) side.hidden++
    logEvent(side, document.hidden ? 'hide' : 'show')
    save()
  }, { signal })
  timer = setInterval(() => {
    tick()
    const previous = side.status
    try { read() } catch { return error('state') }
    if (previous !== side.status) { logEvent(side, 'status'); changed() }
    save()
  }, 2000)
  changed()
  return { reset, finish, fail: error }
}
