import assert from 'node:assert/strict'
import {patterns,worlds,registry} from './register.mjs'
export function checkConfig(c){
  assert.ok(c&&Object.getPrototypeOf(c)===Object.prototype)
  const fields=['engine','world','feel','pattern','difficulty','seed','target','tempo','look','grade']
  assert.ok(Object.keys(c).every(k=>fields.includes(k)&&c[k]!==undefined))
  assert.ok(Object.hasOwn(registry,c.engine)&&patterns.includes(c.pattern)&&worlds.includes(c.world))
  assert.ok(['flow','snap','weight'].includes(c.feel)&&c.target===5&&c.difficulty==='normal'&&[42,271].includes(c.seed))
  if('look' in c)assert.match(c.look,/^[A-Za-z0-9-]{1,32}$/)
  if('tempo' in c)assert.ok(['steady','relaxed','think','strike','quick','watch'].includes(c.tempo))
  if('grade' in c){
    assert.ok(Array.isArray(c.grade)&&c.grade.length===7)
    for(const v of c.grade.slice(0,3))assert.match(v,/^#[a-fA-F0-9]{6}$/)
    for(const v of c.grade.slice(3))assert.ok(Number.isFinite(v)&&!Object.is(v,-0))
  }
  return c
}
