import { createRequire } from 'node:module'
import assert from 'node:assert/strict'

const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright')
const url = new URL('/studio/?view=library', process.env.ZAOCHANG_ORIGIN || 'http://127.0.0.1:47361')
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const devices = [
  { name: 'desktop', viewport: { width: 1440, height: 900 } },
  { name: 'phone', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
]
const menus = ['play', 'art', 'platform', 'store']

async function run({ name, ...options }) {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(4500)
  const failures = [], counts = {}, checks = []
  page.on('pageerror', e => failures.push('浏览器异常 ' + e.message))
  const q = page.locator('#query')
  const total = async () => Number((await page.locator('#total').innerText()).replace(/\D/g, ''))
  const menu = key => page.locator('#' + key)
  const available = key => menu(key).evaluate(el => Array.from(el.options)
    .filter(o => o.value && !o.hidden && !o.matches(':disabled'))
    .map(o => ({ value: o.value, label: o.label.trim() })))
  const choose = async (key, value) => {
    const option = (await available(key)).find(o => o.value === value)
    assert.ok(option, '#' + key + ' 缺少可选项 ' + value)
    await menu(key).selectOption({ value })
    assert.equal(await menu(key).inputValue(), value, '#' + key + ' 选项被意外清除')
    return option.label
  }
  const expectGame = async (id, label) => {
    const n = await total()
    assert.ok(n > 0 && await page.locator('#results .row' + id).count() > 0,
      label + ' 后共 ' + n + ' 条，首屏缺少目标作品')
    return n
  }
  const reset = async term => {
    const clear = page.locator('#library [data-do="clear"]').first()
    if (await clear.isVisible()) await clear.click()
    await q.fill(term)
    assert.ok(await total() > 0, term + ' 初始搜索无结果')
  }
  // Collect separate failures so a broken first combination does not hide the others.
  const check = async (label, callback) => {
    try { checks.push([label, await callback()]) }
    catch (error) { failures.push(label + ' · ' + error.message.split('\n')[0]) }
  }
  try {
    await page.goto(url.href, { waitUntil: 'domcontentloaded' })
    await q.waitFor({ state: 'visible' })
    await check('视口与控件', async () => {
      for (const key of menus) {
        const el = menu(key)
        assert.ok(await el.isVisible(), '#' + key + ' 不可见')
        const box = await el.boundingBox()
        assert.ok(box && box.width > 0 && box.x >= -1 && box.x + box.width <= options.viewport.width + 1,
          '#' + key + ' 超出视口')
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), '页面横向溢出')
      return options.viewport.width
    })
    for (const [term, filters, id] of [
      ['西之绝境', [['play', '开放世界']], '[data-id="console-horizon-forbidden-west"]'],
      ['无人深空', [['art', '科幻'], ['play', '探索']], '[data-id="lore-no-mans-sky"]'],
      ['COD', [['play', '第一人称射击']], '[data-id^="cod-"]']
    ]) {
      await check([term, ...filters.map(f => f[1])].join(' + '), async () => {
        await reset(term)
        const result = [await expectGame(id, term)]
        for (const [key, value] of filters) result.push(await expectGame(id, await choose(key, value)))
        for (const [key, value] of filters) assert.equal(await menu(key).inputValue(), value)
        assert.equal(await q.inputValue(), term)
        return result
      })
    }
    await check('平台与商店联动', async () => {
      await reset('无人深空')
      const before = (await available('store')).map(o => o.value)
      assert.ok(before.includes('Steam') && before.includes('Nintendo eShop'), '缺少初始商店')
      await choose('platform', 'Switch')
      const after = (await available('store')).map(o => o.value)
      assert.ok(after.includes('Nintendo eShop') && !after.includes('Steam'),
        'Switch 下仍有不匹配的商店或缺少 Nintendo eShop ' + after.slice(0, 6).join('、'))
      await choose('store', 'Nintendo eShop')
      await expectGame('[data-id="lore-no-mans-sky"]', 'Switch + Nintendo eShop')
      assert.equal(await menu('platform').inputValue(), 'Switch')
      return [before.length, after.length]
    })

    // Use a deliberately narrow search. Exercise every enabled option in each menu
    // against the same state, including those below the first screen of options.
    for (const key of menus) await check('选项数量 #' + key, async () => {
      await reset('无人深空')
      const base = await total()
      const list = await available(key)
      assert.ok(list.length, '#' + key + ' 没有可用选项')
      const mismatches = []
      let zero = 0, uncounted = 0, wrongNumber = 0
      for (const { value, label } of list) {
        // A platform name can itself end with a number, as in “Switch 2”.
        const suffix = label.startsWith(value) ? label.slice(value.length) : label
        const match = suffix.match(/(?:[（(·•\s])\s*([\d,]+)\s*(?:条|款|个)?\s*[）)]?$/u)
        const advertised = match ? Number(match[1].replaceAll(',', '')) : null
        await menu(key).selectOption({ value })
        const n = await total()
        if (!n) zero++
        if (advertised === null) uncounted++
        else if (advertised !== n) wrongNumber++
        if (await menu(key).inputValue() !== value || !n || !await page.locator('#results .row').count()
            || advertised === null || advertised !== n) mismatches.push(label + ' → ' + n)
        await menu(key).selectOption({ value: '' })
        assert.equal(await total(), base, '#' + key + ' 撤销后结果数未恢复')
      }
      counts[key] = { tested: list.length, zero, uncounted, wrongNumber, mismatches: mismatches.length }
      assert.equal(mismatches.length, 0, mismatches.length + '/' + list.length + ' 个选项不匹配 ' + mismatches.slice(0, 3).join('、'))
      return list.length
    })

    await check('空结果撤回筛选', async () => {
      await reset('无人深空')
      await choose('platform', 'Switch')
      await q.fill('西之绝境')
      assert.equal(await total(), 0, '平台和关键词冲突时应有可恢复的空结果')
      const empty = page.locator('#results .empty')
      assert.ok(await empty.isVisible(), '缺少空结果说明')
      const undo = page.locator('#library button:visible').filter({
        hasText: /保留.*(?:关键词|关键字|搜索)|撤[回销].*筛选|(?:移除|取消|清除).*平台|重置其他筛选|仅看搜索结果/
      }).first()
      assert.ok(await undo.isVisible(), '空结果缺少撤回筛选或仅保留关键词的操作')
      await undo.click()
      assert.equal(await q.inputValue(), '西之绝境', '撤回时丢失关键词')
      assert.equal(await menu('platform').inputValue(), '')
      return expectGame('[data-id="console-horizon-forbidden-west"]', '撤回筛选')
    })
  } catch (error) { failures.push(error.message.split('\n')[0]) }
  finally { await page.close() }
  return { name, passed: !failures.length, checks, counts, failures }
}

try {
  const result = await Promise.all(devices.map(run))
  console.log(JSON.stringify({ origin: url.origin, result }, null, 2))
  if (result.some(item => !item.passed)) process.exitCode = 1
} finally { await browser.close() }
