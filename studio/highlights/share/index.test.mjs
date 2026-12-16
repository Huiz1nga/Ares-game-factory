import test from 'node:test'
import assert from 'node:assert/strict'
import {compact, plan, presets} from '../../forge/recipe.mjs'
import {changed, fromParams, toPath} from './index.mjs'

const source = compact(plan(presets.drive, {difficulty:'normal', seed:42, target:5}))

test('本地精彩瞬间链接可逆，不携带外部数据', () => {
  const path = toPath(source, 'clip-01')
  assert.match(path, /^\/studio\/forge\/\?mix=[A-Za-z0-9_-]+$/)
  assert.equal(path.includes('F2'), false)
  assert.equal(path.includes('caption'), false)
  assert.deepEqual(fromParams(new URL(path, 'https://local.invalid').searchParams), {recipe:source, postId:'clip-01'})
})

test('拒绝重复、未知、污染和额外查询参数', () => {
  assert.throws(() => toPath({...source, ids:['F2', 'F2', 'F1']}, 'clip-01'))
  assert.throws(() => toPath({...source, options:{difficulty:'normal', seed:42, target:5, injected:true}}, 'clip-01'))
  assert.throws(() => toPath({...source, ids:['unknown', 'A3', 'SKY']}, 'clip-01'))
  assert.ok(toPath(source, 'clip-13'))
  assert.throws(() => toPath(source, 'clip-9999'))
  const path = new URL(toPath(source, 'clip-01'), 'https://local.invalid')
  path.searchParams.set('ids', 'F2,A3,SKY')
  assert.throws(() => fromParams(path.searchParams))
  const duplicate = new URLSearchParams('mix=x&mix=y')
  assert.throws(() => fromParams(duplicate))
  assert.throws(() => fromParams(new URLSearchParams('mix=eyJ2IjoxfQ')))
})

test('差异只报告实际生成配置变化', () => {
  const same = compact(plan(['F2', 'west-cyberpunk-2077', 'F1'], source.options))
  const changedWorld = compact(plan(['F2', 'A3', 'F1'], source.options))
  const changedRoute = {...source, options:{...source.options, seed:43}}
  assert.deepEqual(changed(source, same), [])
  assert.deepEqual(changed(source, changedWorld), ['画面'])
  assert.deepEqual(changed(source, changedRoute), ['路线'])
})
