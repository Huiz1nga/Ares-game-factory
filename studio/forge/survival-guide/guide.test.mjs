import test from 'node:test'
import assert from 'node:assert/strict'
import { createScene } from '../../../production/forge/survive/index.mjs'
import { survivalGuide as guide } from './index.mjs'

const sweep  = {engine:'survive', pattern:'sweep',  world:'alpine', feel:'flow',   difficulty:'normal', seed:123, target:5}
const swap   = {engine:'survive', pattern:'switch', world:'neon',   feel:'snap',   difficulty:'easy',   seed:642, target:3}
const pulse  = {engine:'survive', pattern:'pulse',  world:'ink',    feel:'weight', difficulty:'hard',   seed:379, target:7}

// Each branch starts from reset. The keys are fixed before the first step.
// No input depends on a snapshot, guide output or game outcome.
function read(config, ...runs) {
  const scene = createScene(config)
  for (const [frames, ...keys] of runs) {
    const input = Object.fromEntries(keys.map(k => [k, true]))
    for (let n = 0; n < frames; n++) scene.step(1 / 60, input)
  }
  return scene.snapshot()
}

test('开局按实际左右给选项。核对拿盾、提速和第二次拿盾的代价', () => {
  for (const c of [sweep, swap, pulse]) {
    const s = read(c)
    const a = read(c, [75, 'left']), b = read(c, [75, 'right'])
    assert.equal(a.score, 1)
    assert.equal(b.score, 1)
    const [gold, wind] = a.shield ? [a, b] : [b, a]
    assert.equal(gold.shield, 1)
    assert.equal(wind.shield, 0)
    assert.ok(gold.radius > s.radius && wind.speed > s.speed && wind.recharge < s.recharge)
    const line = guide(c, s)
    assert.equal(line.urgent, false)
    assert.match(line.text, a.shield ? /左边护盾.*右边双箭头/ : /左边双箭头.*右边护盾/)
  }
  const waiting = read(swap, [63,'left'], [20])
  assert.match(guide(swap, waiting).text, /再拿盾只扩大拾取圈/)
  const twice = read(swap, [63,'left'], [34,'down'], [103,'right'], [1,'right','action'], [24,'right'])
  assert.equal(twice.gold, 2)
  assert.equal(twice.blocks, 0)
  assert.ok(twice.radius > waiting.radius && twice.shield === 1)
})

test('sweep · 红线内提醒侧移，已离线、远到够不到、冲刺剩余距离不够则不催', () => {
  const common = [[34,'right'], [93]]
  const aim = read(sweep, ...common)
  assert.equal(guide(sweep, aim).kind, 'sidestep')
  const clear = read(sweep, ...common, [34,'up'])
  const far = read(sweep, [127])
  for (const s of [clear, far]) {
    assert.ok(s.foes.some(e => e.state === 'aim'))
    assert.equal(guide(sweep, s), null)
  }
  const spent = read(sweep, [194])
  assert.ok(spent.foes.some(e => e.state === 'rush' && Math.hypot(e.x-spent.x, e.y-spent.y) < 88))
  assert.equal(guide(sweep, spent), null)
  const moved = read(sweep, ...common, [80,'up']), stayed = read(sweep, ...common, [80])
  assert.deepEqual([moved.hp, stayed.hp], [3, 2])
  console.log('sweep 127 → 207', guide(sweep, aim).text, {侧移余心:moved.hp, 原地余心:stayed.hp})
})

test('switch · 同向移动，点一次闪避保住盾。闪避中及挡下时让出提示', () => {
  const common = [[115,'left'], [30]]
  const before = read(swap, ...common)
  assert.equal(guide(swap, before).kind, 'dodge')
  const pressed = read(swap, ...common, [1,'right','action'])
  assert.ok(pressed.dash > 0)
  assert.equal(guide(swap, pressed), null)
  const dash = read(swap, ...common, [1,'right','action'], [71,'right'])
  const walk = read(swap, ...common, [72,'right'])
  assert.deepEqual([dash.shield, dash.dodges, dash.blocks, dash.hp], [1,1,0,4])
  assert.deepEqual([walk.shield, walk.dodges, walk.blocks, walk.hp], [0,0,1,4])
  assert.ok(walk.inv > 0)
  assert.equal(guide(swap, walk), null)
  console.log('switch 145 → 217', guide(swap, before).text, {闪避余盾:dash.shield, 同向走余盾:walk.shield})
})

test('pulse · 惯性开局提前拐弯。近身且闪避在恢复时不叫玩家再按', () => {
  const before = read(pulse, [17,'up'])
  assert.equal(guide(pulse, before).kind, 'turn')
  const turned = read(pulse, [17,'up'], [65,'right']), straight = read(pulse, [82,'up'])
  assert.deepEqual([turned.hp, straight.hp], [2,1])
  assert.equal(guide(pulse, turned), null)
  assert.equal(guide(pulse, straight), null)
  assert.equal(guide(pulse, read(pulse, [89])).kind, 'dodge')
  const common = [[1,'right','action'], [69,'right']]
  const cd = read(pulse, ...common)
  assert.ok(cd.cooldown > 0 && cd.inv === 0)
  assert.equal(guide(pulse, cd).kind, 'cooldown')
  assert.equal(read(pulse, ...common, [1,'left','action']).dashes, cd.dashes)
  console.log('pulse 17 → 82', guide(pulse, before).text, {转弯余心:turned.hp, 直走余心:straight.hp})
})

test('显示边界 · 真实失败、准备和暂停、字段异常、结算均不指导，快照不变', () => {
  const initial = read(pulse), copy = structuredClone(initial)
  for (const mode of ['paused','ready','lost','won']) {
    assert.equal(guide(pulse, initial, mode), null)
    assert.equal(guide(pulse, {...initial, mode}), null)
  }
  const lost = read(pulse, [200])
  assert.equal(lost.status, 'lost')
  assert.equal(guide(pulse, lost), null)
  for (const patch of [{status:'won'}, {hp:NaN}, {cooldown:undefined}, {foes:[]},
    {foes:[null]}, {cores:[initial.cores[0]]}, {engine:'drive'}, {vx:Infinity}]) {
    assert.equal(guide(pulse, {...initial,...patch}), null)
  }
  assert.equal(guide({...pulse, engine:'quest'}, initial), null)
  assert.equal(guide(pulse, null), null)
  assert.deepEqual(guide(pulse, initial), guide(pulse, copy, 'playing'))
  assert.deepEqual(initial, copy)
})

test('三种路线换四种画面，静置早期逐帧核对短句与闪避可用性', () => {
  for (const base of [sweep, swap, pulse]) for (const world of ['ink','neon','alpine','dusk']) {
    const config = {...base, world}, scene = createScene(config)
    for (let i=0; i<240; i++) {
      const s = scene.snapshot(), tip = guide(config, s)
      if (tip) {
        assert.ok(tip.text.length <= 16 && typeof tip.urgent === 'boolean')
        assert.equal(s.status, 'playing')
        assert.equal(s.inv, 0)
        if (tip.kind === 'dodge') assert.equal(s.cooldown, 0)
      }
      scene.step(1/60, {})
    }
  }
})
