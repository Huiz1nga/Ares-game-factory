// One optional line for the current frame. No retained state, movement commands
// or scene imports. The host must supply its mode if it owns pause / ready.
export function survivalGuide(config, s, mode = s?.mode) {
  if (config?.engine !== 'survive' || s?.status !== 'playing' ||
      (mode !== undefined && mode !== 'playing') ||
      (s.mode !== undefined && s.mode !== 'playing') ||
      (s.engine !== undefined && s.engine !== 'survive') ||
      s.dash !== 0 || s.inv !== 0 || !Number.isInteger(s.hp) || s.hp < 1 ||
      ![3, 5, 7].includes(s.target) || config.target !== s.target ||
      !Number.isInteger(s.score) || s.score < 0 || s.score >= s.target ||
      ![0, 1].includes(s.shield) || ![s.x, s.y, s.vx, s.vy, s.speed, s.cooldown].every(Number.isFinite) ||
      s.speed <= 0 || s.cooldown < 0 || !Array.isArray(s.foes) || !s.foes.length) return null

  const moving = Math.hypot(s.vx, s.vy)
  const heavy = config.feel === 'weight'
  let close = false, turn = false, busy = false, crossing = false
  for (const e of s.foes) {
    if (!e || ![e.x, e.y, e.vx, e.vy].every(Number.isFinite)) return null
    const x = e.x - s.x, y = e.y - s.y, gap = Math.hypot(x, y)
    if (gap < 112) busy = true
    if (e.state === 'arrive' || e.state === 'stun') continue
    if (!['aim', 'rush', 'chase'].includes(e.state)) return null

    // Look at the finite red strip on the field, not its infinite extension.
    // During the rush the strip vanishes. Only the remaining motion matters.
    if (e.state !== 'chase') {
      busy = true
      const aiming = e.state === 'aim'
      if (![e.dx, e.dy, e.timer].every(Number.isFinite) || e.timer < 0 ||
          Math.abs(Math.hypot(e.dx, e.dy) - 1) > .01) return null
      const along = -x * e.dx - y * e.dy
      const across = Math.abs(x * e.dy - y * e.dx)
      const length = aiming ? 230 : Math.hypot(e.vx, e.vy) * e.timer
      if (along >= 0 && along <= length + 30 && across <= 34) crossing = true
      else if (!aiming) continue  // A spent rush can pass nearby without reaching us.
    }

    // Reading distances in 960×540 field units, not collision predictions.
    // Do not call for a second dodge while the player is pulling away.
    const closing = x * (s.vx - e.vx) + y * (s.vy - e.vy)
    if (gap <= 88 && closing >= 0 && e.state !== 'aim') close = true
    if (moving > .35 * s.speed && x * s.vx + y * s.vy > 0 && closing > 0 &&
        gap < s.speed * (heavy ? 1 : .8) && Math.abs(x * s.vy - y * s.vx) < 48 * moving)
      turn = true
  }
  const cue = (kind, text, urgent = true) => ({ kind, text, urgent })
  if (close) {
    if (s.cooldown > 0) return cue('cooldown', '闪避还没好，往空处拐')
    return cue('dodge', s.shield ? '想保住盾，朝空处点一下闪避' : '影兽贴近，朝空处点一下闪避')
  }
  if (crossing) return cue('sidestep', '往侧面躲，别顺着冲刺路线跑')
  if (turn) return cue('turn', heavy ? '前面有影兽，提前转弯' : '前面有影兽，往旁边拐')

  // A moving player has probably made a choice. Do not keep selling pickups.
  if (busy || moving > .2 * s.speed || !Array.isArray(s.cores) || s.cores.length !== 2) return null
  const gold = s.cores.find(c => c?.kind === 'gold'), wind = s.cores.find(c => c?.kind === 'wind')
  if (![gold?.x, gold?.y, wind?.x, wind?.y].every(Number.isFinite)) return null
  if (s.score + 1 === s.target) return cue('finish', '还差一枚，拿盾或提速都算', false)
  if (s.shield) return cue('choice', '再拿盾只扩大拾取圈，双箭头提速', false)
  if (s.hp === 1) return cue('choice', '只剩一颗心，护盾能挡一次', false)
  if (gold.x < s.x && wind.x > s.x) return cue('choice', '左边护盾挡一次，右边双箭头提速', false)
  if (wind.x < s.x && gold.x > s.x) return cue('choice', '左边双箭头提速，右边护盾挡一次', false)
  return cue('choice', '盾挡一次，提速缩短下次闪避冷却', false)
}
