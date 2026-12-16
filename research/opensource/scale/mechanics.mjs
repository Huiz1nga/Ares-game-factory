// 原创的纯逻辑试验。参数由调用方传入对应规则的 webParams。无 DOM、网络或渲染依赖。
// 任何“帧”均指 1/60 s 的模拟步。调用端管理暂停、重开、计分表现和场景数据。

// solution-budget。先用与正式游玩相同的逻辑验证一条解，失败时留给生成器换布局。
export function planBudget(p, difficulty, moves, replay) {
  if (!['easy', 'normal', 'hard'].includes(difficulty)) throw RangeError('未知难度')
  if (!Array.isArray(moves) || !moves.length || replay(moves) !== true) return null
  return moves.length + p[difficulty + 'Slack']
}

// release-to-select。新面板显示时传入 null。要先看到一次松开，再接收新按下沿。
export function choiceEdge(p, prev, pressed) {
  const age = prev ? prev.age + 1 : 0
  const accepted = Boolean(age >= p.guardTicks && prev?.armed && pressed)
  return {age, armed: !pressed, accepted}
}

// queue-grace。压力归零后可以重新积累，达到上限的失败不可逆。
export function queuePressure(p, previous, count) {
  if (previous >= p.failTicks) return p.failTicks
  return Math.max(0, previous + (count > p.capacity ? 1 : -p.recovery))
}

// market-lot。返回原对象表示交易被拒，成功时同时更新全部受影响的字段。
export function offerLot(p, state, band) {
  if (band !== 'bulk' && band !== 'select') return state
  const count = p[band + 'Count'], cost = p[band + 'Demand']
  if (state.stock < count || state.demand < cost) return state
  return {...state, stock: state.stock - count, demand: state.demand - cost,
    coins: state.coins + p[band + 'Coins'], reach: state.reach + Number(band === 'bulk')}
}

// reachable-budget。仅四邻等权，小棋盘。传入字符串行，# 为障碍。返回每格最少步数。
export function walkable(p, rows, start) {
  const w = rows[0].length, result = new Map()
  if (!Number.isInteger(start) || start < 0 || start >= rows.length * w ||
      rows[Math.floor(start / w)][start % w] === '#') return result
  const queue = [start]
  result.set(start, 0)
  for (let i = 0; i < queue.length; i++) {
    const a = queue[i], cost = result.get(a) + 1
    if (cost > p.moveSteps) continue
    const x = a % w, y = Math.floor(a / w)
    for (const [u,v] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]) {
      if (u < 0 || u >= w || v < 0 || v >= rows.length || rows[v][u] === '#') continue
      const b = v * w + u
      if (!result.has(b)) {
        result.set(b, cost)
        queue.push(b)
      }
    }
  }
  return result
}

// beat-grade。每次输入最多选一枚未消费的最近拍，等距时选时间较早的拍。
export function gradeBeat(p, notes, consumed, eventMs) {
  let index = -1, deltaMs = Infinity
  for (let i = 0; i < notes.length; i++) {
    const error = eventMs - notes[i]
    if (consumed.has(i) || Math.abs(error) > p.wideMs) continue
    if (Math.abs(error) < Math.abs(deltaMs) ||
        (Math.abs(error) === Math.abs(deltaMs) && notes[i] < notes[index])) {
      index = i
      deltaMs = error
    }
  }
  return index < 0 ? null : {index, deltaMs, grade: Math.abs(deltaMs) <= p.tightMs ? 'tight' : 'ok'}
}

// repeat-turn。方向传入离散值，0 表示无方向。初始 prev 为 null。
export function turnStep(p, prev, direction) {
  const age = !direction || direction !== prev?.direction ? 0 : prev.age + 1
  const fire = age === 0 || (age >= p.delayTicks && (age - p.delayTicks) % p.repeatTicks === 0)
  return {direction, age, step: fire ? direction : 0}
}

// dock-once。每站独立状态，离区时解除锁存，实际结算还须验证货物未交付。
export function dockStep(p, prev, offsetPx, speedPxS) {
  if (Math.abs(offsetPx) > p.offsetPx) return {held:0, paid:false, deliver:false}
  if (prev?.paid) return {held:p.holdTicks, paid:true, deliver:false}
  const held = Math.abs(speedPxS) < p.speedPxS ? (prev?.held ?? 0) + 1 : 0
  const deliver = held === p.holdTicks
  return {held, paid:deliver, deliver}
}
