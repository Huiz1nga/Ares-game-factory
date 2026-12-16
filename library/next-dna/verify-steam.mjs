// Standalone editorial check. The browser entry and offline tests never load this file.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1/'
const file = JSON.parse(readFileSync(new URL('review.json', import.meta.url), 'utf8'))
const clean = raw => raw.replace(/\[img[^\]]*\].*?\[\/img\]|\[video[^\]]*\].*?\[\/video\]|\[.*?\]/gs, ' ')
  .replace(/\s+/g, ' ').trim()

async function verify() {
  let checked = 0
  let requests = 0
  const changed = []
  const issues = []
  // Request only published numeric app IDs, even though the selection scan was larger.
  const size = 15
  for (let i = 0; i < file.records.length; i += size) {
    const batch = file.records.slice(i, i + size)
    const ids = batch.map(({appId}) => {
      assert.ok(Number.isSafeInteger(appId) && appId > 0)
      return {appid:appId}
    })
    const params = {
      ids, context: {country_code:'US', language:'english'},
      data_request: {include_basic_info:true, include_full_description:true, include_release:true}
    }
    console.log('核对第 ' + (i + 1) + ' 至 ' + (i + batch.length) + ' 项')
    const result = await fetch(url + '?input_json=' + encodeURIComponent(JSON.stringify(params)), {
      redirect:'error', signal:AbortSignal.timeout(32000)
    })
    requests++
    assert.equal(result.status, 200, '官方接口未成功响应，停止核验 ' + result.status)
    assert.match(result.headers.get('content-type') ?? '', /^application\/json\b/i)
    const products = (await result.json()).response.store_items
    const lookup = new Map(products.map(item => [item.appid, item]))
    for (const expected of batch) {
      const item = lookup.get(expected.appId)
      if (!item || item.id !== expected.appId || item.success !== 1 || item.item_type !== 0 ||
          item.name !== expected.product || !item.store_url_path?.startsWith('app/' + expected.appId + '/')) {
        issues.push([expected.id, '商品身份或名称需复核'])
        continue
      }
      const raw = item.full_description_bbcode || ''
      const body = expected.field === 'short_description' ? item.basic_info?.short_description : clean(raw)
      if (!body?.includes(expected.locator)) {
        issues.push([expected.id, '定位词需复核'])
        continue
      }
      const digest = raw ? createHash('sha256').update(raw).digest('hex') : null
      if (digest !== expected.fullDigest) changed.push(expected.id)
      checked++
    }
    if (i + batch.length < file.records.length) await new Promise(resolve => setTimeout(resolve, 800))
  }
  console.log(JSON.stringify({requests, checked, changed, issues}))
  if (issues.length || changed.length) process.exitCode = 1
}

if (process.argv[2] === '--online') {
  try { await verify() }
  catch (error) {
    console.error('停止核验，未检查的项目不能计入通过。', error.message)
    process.exitCode = 1
  }
}
else console.log('默认不请求网络。核对官方商品资料时可显式传入 --online。')
