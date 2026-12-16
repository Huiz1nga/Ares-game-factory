// node verify.mjs                  只复算公开输入
// node verify.mjs --browser        在独立无头浏览器复算、实绘，不改证据
// node verify.mjs --capture        同上，另存到全新的 evidence/（已存在时拒绝覆盖）
import assert from 'node:assert/strict'
import { readFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readRecipe, compact } from '../../forge/all.mjs'
import { factory, apply } from '../../../checks/phase5c/playback.mjs'
import { batonKit } from '../../highlights/portable/baton.mjs'
import { clockRate } from '../../forge/runtime.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const data = JSON.parse(await readFile(join(here, 'case.json'), 'utf8'))
const { recipe, title, question, lead, choices } = data
const fields = (o, keys) => assert.deepEqual(Object.keys(o).sort(), keys.split(' ').sort())
const short = (s,n) => assert(typeof s === 'string' && s.trim() && [...s].length <= n)
fields(data, 'recipe title question lead choices')
fields(recipe, 'version ids options')
fields(recipe.options, 'difficulty seed target picks')
assert.equal(recipe.version, 1)
assert.equal(recipe.ids.length, 3)
assert.equal(new Set(recipe.ids).size, 3)
assert.equal(recipe.options.picks.length, 3)
recipe.options.picks.forEach(k => assert(typeof k === 'string' && k.length > 0))
short(title, 8)
short(question, 26)
assert.equal(choices.length, 2)
const plan = readRecipe(recipe)
assert.deepEqual(compact(plan), recipe)
const c = plan.config
assert.deepEqual(c, { engine:'workshop', pattern:'pulse', world:'dusk', look:'pastel',
  feel:'flow', difficulty:'normal', target:5, seed:47 })
for (const active of [true,false]) assert.equal(clockRate(c, active, 0), 1)
const make = await factory(c)
const kit = batonKit()
const guard = 54
function count(runs) {
  const n = kit.valid(runs)
  assert(n > 0 && runs.every(([m]) => [0,1,2,4,8,16].includes(m)))
  assert.equal(runs.at(-1)[0], 0)
  return n
}
const startTicks = count(lead)
const ticks = choices.map(({ runs },i) => {
  fields(choices[i], 'label runs result')
  short(choices[i].label,7)
  short(choices[i].result,33)
  const n = count(runs)
  assert(n >= 60 && n <= 240)
  assert.equal(count(lead.concat(runs)), startTicks + n)
  return n
})
assert.equal(ticks[0], ticks[1])
assert.equal(choices[0].runs[0][0], 8)
assert.equal(choices[1].runs[0][0], 4)
assert.equal(choices[0].runs[0][1], choices[1].runs[0][1])
assert.deepEqual(choices[0].runs.slice(1), choices[1].runs.slice(1))
const total = startTicks + ticks[0] + ticks[1]
assert(total <= 3600)

// 从新局录制，再按完整输入重放。留给接手者的 54 步不计入交接成绩。
function checkpoint(runs) {
  const recorder = kit.track(make(c))
  apply(recorder.scene, runs)
  const point = kit.seal(make, c, runs, guard)
  assert(point)
  const pinned = recorder.pin(make, c)
  assert.equal(pinned.back, 0)
  assert.deepEqual(pinned.point, point)
  const opened = kit.open(make, c, point)
  assert.equal(opened.count, count(runs))
  assert.deepEqual(opened.s, recorder.scene.snapshot())
  assert.equal(opened.s.status, 'playing')
  assert.equal(opened.s.move, 0)
  assert.equal(opened.s.pending, false)
  return opened
}
const ledger = s => ({ score:s.score, coins:s.coins, income:s.revenue, apples:s.raw,
  bottles:s.goods, shipped:s.shipped, canSell:s.available[2], event:s.event })
const neutral = [[0,guard]]
const ready = checkpoint(lead)
assert.deepEqual(ledger(ready.s), { score:0, coins:5, income:0, apples:0,
  bottles:2, shipped:0, canSell:true, event:'made' })
assert.deepEqual([ready.s.selected,ready.s.picked,ready.s.produced,ready.s.regrow], [2,4,2,0])
assert.deepEqual([ready.s.order.low,ready.s.order.high], [5,12])
const idle = apply(make(c), [[0,startTicks]])
assert.equal(idle.produced, 0)
assert.equal(idle.available[2], false)
assert.equal(kit.seal(make, c, [[0,startTicks]], guard), null)
assert.equal(kit.open(make, {...c,seed:c.seed+1}, ready.point), null)
assert.deepEqual(ledger(apply(ready.scene, neutral)), ledger(ready.s))

const ends = choices.map(({runs},i) => {
  const end = checkpoint(lead.concat(runs))
  const { scene } = kit.open(make,c,ready.point)
  const offer = apply(scene,runs.slice(0,2))
  assert.deepEqual([offer.order.units,offer.order.reward,offer.score,offer.goods], [i+1,i?12:5,0,2])
  apply(scene,runs.slice(2))
  assert.deepEqual(scene.snapshot(),end.s)
  assert.deepEqual(ledger(end.s), { score:1, coins:i?17:10, income:i?12:5,
    apples:0, bottles:1-i, shipped:i+1, canSell:!i, event:'sold' })
  const delayed = kit.open(make,c,ready.point).scene
  assert.deepEqual(ledger(apply(delayed,neutral.concat(runs))), ledger(end.s))
  assert.deepEqual(ledger(apply(scene,neutral)), ledger(end.s))
  return end
})
assert.equal(ends[0].s.remaining, ends[1].s.remaining)

// 在两条终帧各再按一次空格，直接验证后续能否成交。以下额外按键不写入案例。
const again = [[16,6],[0,24]]
const next = ends.map(e => apply(kit.open(make,c,e.point).scene,again))
assert.deepEqual(next.map(s => [s.event,s.score,s.coins,s.goods]),
  [['sold',2,15,0],['blocked',1,17,0]])
// 大单之后可以回到果树，重新采果、榨汁、交单。
const recover = [[1,6],[0,24],[1,6],[0,24],...again,[2,6],[0,24],...again,[2,6],[0,24],...again]
const restocked = apply(kit.open(make,c,ends[1].point).scene,recover)
assert.deepEqual([restocked.picked,restocked.produced,restocked.score,restocked.coins], [6,3,2,22])
const report = { title, config:c, total, lead:startTicks, branches:ticks, guard, noInput:ledger(idle),
  frames:[ready,...ends].map((e,i)=>({name:['lead','one','two'][i], tick:e.count,
    end:e.end, secondsLeft:+e.s.remaining.toFixed(2), ...ledger(e.s), hint:e.s.hint})),
  again, followUp:next.map(s=>({...ledger(s),hint:s.hint})), restocked:ledger(restocked) }
const save = process.argv.includes('--capture')
if (save || process.argv.includes('--browser')) {
  const dir = join(here,'evidence')
  const { images, browser } = await render()
  report.browser = browser
  if (save) {
    await mkdir(dir)
    for (const [key,bytes] of Object.entries(images))
      await writeFile(join(dir,key+'.png'), bytes, {flag:'wx'})
    await writeFile(join(dir,'report.json'), JSON.stringify(report,null,2)+'\n', {flag:'wx'})
  }
}
console.table(report.frames)
console.table(report.followUp)
console.log('通过', {total,guard,browser:report.browser ?? '本次仅 Node 复算'})

// 只向空白画布提供实际模块。Playwright 拦截所有请求，无需服务器或用户浏览器配置。
async function render() {
  const require = createRequire(import.meta.url)
  const fallback = join(homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
  const { chromium } = require(process.env.PW_PATH || (existsSync(fallback) ? fallback : 'playwright'))
  const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  const executablePath = process.env.BROWSER_PATH || (existsSync(edge) ? edge : chromium.executablePath())
  const source = new Map()
  for (const path of ['production/forge/workshop/index.mjs','production/goals/index.mjs',
                         'studio/forge/finish.mjs','studio/highlights/portable/baton.mjs']) {
    source.set('/'+path, await readFile(new URL('../../../'+path, import.meta.url),'utf8'))
  }
  const origin = 'http://127.0.0.1:47361'
  const temp = await mkdtemp(join(here,'render-'))
  const keys = ['TMPDIR','TMP','TEMP']
  const old = keys.map(k => process.env[k])
  let browser
  try {
    for (const k of keys) process.env[k] = temp
    browser = await chromium.launch({ headless:true, executablePath, args:['--disable-background-networking'] })
    const page = await browser.newPage({ viewport:{width:960,height:540}, deviceScaleFactor:1, serviceWorkers:'block' })
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*', async route => {
      const { origin:site, pathname } = new URL(route.request().url())
      if (site === origin && pathname === '/') return route.fulfill({
        contentType:'text/html; charset=utf-8',
        body:'<!doctype html><style>body{margin:0}canvas{display:block;width:100%;height:auto}</style><body></body>'
      })
      if (site === origin && source.has(pathname)) return route.fulfill({
        contentType:'text/javascript; charset=utf-8',body:source.get(pathname)
      })
      errors.push(pathname)
      return route.abort()
    })
    await page.goto(origin)
    await page.evaluate(async config => {
      const { createScene } = await import('/production/forge/workshop/index.mjs')
      const { wrapGoal } = await import('/production/goals/index.mjs')
      const { decorate } = await import('/studio/forge/finish.mjs')
      const { batonKit } = await import('/studio/highlights/portable/baton.mjs')
      const make = decorate(wrapGoal(createScene))
      const keys = { ArrowLeft:'left', ArrowRight:'right', ArrowUp:'up', ArrowDown:'down', Space:'action' }
      const input = { left:false, right:false, up:false, down:false, action:false }
      for (const type of ['keydown','keyup']) addEventListener(type, e => {
        if (keys[e.code]) { e.preventDefault(); input[keys[e.code]] = type === 'keydown' }
      })
      let scene, ctx
      window.start = point => {
        const canvas = document.createElement('canvas')
        canvas.width = 960
        canvas.height = 540
        document.body.append(canvas)
        ctx = canvas.getContext('2d')
        scene = point ? batonKit().open(make, config, point).scene : make(config)
        scene.draw(ctx)
        return scene.snapshot()
      }
      window.advance = ([mask,n]) => {
        const held = Object.values(input).reduce((m,x,i)=>m | (+x << i),0)
        if (held !== mask) throw Error('按键状态不符')
        for (let i=0;i<n;i++) scene.step(1/60,input)
        scene.draw(ctx)
        return scene.snapshot()
      }
    }, c)
    const keyboard = {1:'ArrowLeft', 2:'ArrowRight', 4:'ArrowUp', 8:'ArrowDown', 16:'Space'}
    const images = {}
    const json = v=>JSON.parse(JSON.stringify(v))
    for (const [i,record] of [ready,...ends].entries()) {
      const state = await page.evaluate(p=>window.start(p), i ? ready.point : null)
      assert.deepEqual(state,json(i ? ready.s : make(c).snapshot()))
      let last
      for (const pair of (i ? choices[i-1].runs : lead)) {
        const key = keyboard[pair[0]]
        if (key) await page.keyboard.down(key)
        last = await page.evaluate(r=>window.advance(r),pair)
        if (key) await page.keyboard.up(key)
      }
      assert.deepEqual(last,json(record.s))
      images[report.frames[i].name] = await page.locator('canvas').nth(i).screenshot()
    }
    assert(!images.one.equals(images.two))
    await page.setViewportSize({width:320,height:540})
    await page.evaluate(()=>scrollTo(0,0))
    images.narrow = await page.screenshot()
    assert.deepEqual(errors,[])
    return { images, browser:{ version:browser.version(), keyReplays:3, matchedSnapshots:true,
      canvas:'960×540', narrow:'320×180 × 3', errors } }
  } finally {
    if (browser) await browser.close()
    keys.forEach((k,i) => { if (old[i]===undefined) delete process.env[k]; else process.env[k]=old[i] })
    await rm(temp, {recursive:true, force:true, maxRetries:3})
  }
}
