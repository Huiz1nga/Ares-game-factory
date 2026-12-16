import test from 'node:test'
import assert from 'node:assert/strict'
import {census} from './audit.mjs'

test('公开全库逐槽遍历默认、备选、空值和实际回答，检查编排结果及短句',()=>{
  const {report:r}=census()
  assert.ok(r.profiles>0&&r.withQuestion>0)
  assert.equal(Object.values(r.primary).reduce((a,b)=>a+b),r.withQuestion)
  assert.ok(r.focus.partial>0&&r.focus.preference>0&&r.focus.unsupported>0)
  assert.equal(r.bySlot['画面'].partial+r.bySlot['手感'].partial,0)
  assert.ok(r.manual.preference>=r.withQuestion*2)
  assert.equal(r.manual.partial+r.manual.unsupported,0)
  assert.ok(r.cleared.look>0&&r.cleared.tempo>0)
})
