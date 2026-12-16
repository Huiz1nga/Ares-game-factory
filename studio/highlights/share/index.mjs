import {compact, readRecipe} from '../../forge/all.mjs'

import {knownClip} from '../series.mjs'
const KEYS = ['difficulty', 'seed', 'target']
const MAX_MIX = 900
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key)

function fail(message) {
  throw new Error('分享链接无效：' + message)
}

function plain(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype
}

function options(value) {
  if (!plain(value) || Object.keys(value).length !== KEYS.length + Number(own(value,'picks')) + Number(own(value,'challenge')) + Number(own(value,'composition')) || !KEYS.every(key => own(value, key))) fail('选项字段不完整')
  if (!['easy', 'normal', 'hard'].includes(value.difficulty)) fail('难度不支持')
  if (!Number.isInteger(value.seed) || value.seed < 1 || value.seed > 9999) fail('路线编号不支持')
  if (![3, 5, 7].includes(value.target)) fail('目标不支持')
  if (own(value,'picks') && (!Array.isArray(value.picks) || value.picks.length!==3)) fail('所选特征不完整')
  if (own(value,'composition') && !['waterwheel','station'].includes(value.composition)) fail('场景构图无效')
  if (own(value,'challenge') && value.challenge!=='decision') fail('进阶目标无效')
  return {difficulty:value.difficulty, seed:value.seed, target:value.target,...(value.picks?{picks:value.picks}:{}),...(value.challenge?{challenge:value.challenge}:{}),...(value.composition?{composition:value.composition}:{})}
}

function recipe(value) {
  if (!plain(value) || value.version !== 1 || !Array.isArray(value.ids) || value.ids.length !== 3 || !value.ids.every(id => typeof id === 'string' && id.length > 0 && id.length <= 96)) fail('配方结构不完整')
  if (new Set(value.ids).size !== 3) fail('三条参考必须不同')
  const clean = {version:1, ids:[...value.ids], options:options(value.options)}
  try {
    const resolved=compact(readRecipe(clean))
    if(clean.options.composition!==resolved.options.composition)fail('场景与构图不兼容')
    return resolved
  } catch (error) {
    fail(error instanceof Error ? error.message : '配方不可试玩')
  }
}

function post(value) {
  if (typeof value !== 'string' || !knownClip(value)) fail('精彩瞬间编号不支持')
  return value
}

function encode(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  let binary = ''
  for (let offset = 0; offset < bytes.length; offset += 8192) binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192))
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '')
}

function decode(value) {
  if (typeof value !== 'string' || value.length < 12 || value.length > MAX_MIX || !/^[A-Za-z0-9_-]+$/u.test(value)) fail('编码不支持')
  const source = value.replaceAll('-', '+').replaceAll('_', '/')
  const padded = source + '='.repeat((4 - source.length % 4) % 4)
  try {
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, item => item.codePointAt(0))
    return JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes))
  } catch {
    fail('编码无法读取')
  }
}

function params(value) {
  if (!(value instanceof URLSearchParams)) fail('查询参数格式不支持')
  const keys = [...value.keys()]
  if (keys.length !== 1 || keys[0] !== 'mix' || value.getAll('mix').length !== 1) fail('查询参数不支持')
  return value.get('mix')
}

export function toPath(value, postId) {
  const payload = {v:1, p:post(postId), r:recipe(value)}
  return '/studio/forge/?mix=' + encode(payload)
}

export function fromParams(value) {
  const payload = decode(params(value))
  if (!plain(payload) || Object.keys(payload).length !== 3 || payload.v !== 1 || !own(payload, 'p') || !own(payload, 'r')) fail('载荷字段不支持')
  return {recipe:recipe(payload.r), postId:post(payload.p)}
}

export function changed(before, after) {
  const a = readRecipe(recipe(before)).config
  const b = readRecipe(recipe(after)).config
  return [
    ['玩法', 'engine', 'pattern'],
    ['画面', 'world','look','grade','composition'],
    ['手感', 'feel','tempo'],
    ['路线', 'seed'],
    ['难度', 'difficulty'],
    ['目标', 'target'],
    ['进阶', 'challenge'],
  ].filter(([, ...keys]) => keys.some(key => key==='grade'?JSON.stringify(a.grade)!==JSON.stringify(b.grade):a[key] !== b[key])).map(([label]) => label)
}
