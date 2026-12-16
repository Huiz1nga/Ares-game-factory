import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { challenge,checkMarks } from './challenge.mjs'
import { pairs } from './pairs.mjs'
import * as rules from '../../../library/store-zh/rules.mjs'
import { sourceMarks } from '../../../library/store-zh/extract.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
test('逐条标注有唯一槽位、角色和证据范围，独立正例无交叠',()=>{
  const {rows,controls}=JSON.parse(read('lock.json'))
  const notes=read('decisions.txt').trim().split(/\r?\n/)
  assert.equal(rows.length,notes.length)
  assert.equal(new Set(rows.map(m=>m.ref+'/'+m.i)).size,rows.length)
  for(const [j,r] of rows.entries()){
    assert.ok(['confirm','none'].includes(r.kind))
    const [id,codes,checks,...reason]=notes[j].split(' ')
    assert.equal(+id,j+1)
    assert.equal(codes,r.marks.map(m=>m[0]).join('/'))
    assert.match(checks,/^[DXRQ]+$/)
    assert.equal(checks.length,r.marks.length)
    assert.ok(reason.length)
  }
  for(const c of controls){
    assert.equal(c.kind,'pass')
    assert.ok(!rows.some(r=>r.ref===c.ref||c.digest===r.digest))
  }
  assert.equal(new Set(controls.map(c=>c.marks[0][0])).size,controls.length)
})
test('合成集三类分母独立，每条规则至少有一个负例，重复运行一致',()=>{
  const a=challenge(sourceMarks,rules)
  assert.deepEqual(a,challenge(sourceMarks,rules))
  assert.deepEqual(a.summary.uncovered,[])
  assert.equal(a.examples.filter(x=>x.type==='scope').length+a.summary.positive+a.summary.negative,a.summary.total)
  assert.ok(a.examples.every(x=>x.lang!=='en'||x.type==='scope'))
})
test('同一句有两次动作时，命中前半否定句不得计作肯定正例',()=>{
  const broken=t=>t.includes('教程里不能')?[{role:0,name:'pilot',at:t.indexOf('驾驶飞机'),size:4}]:[]
  const out=challenge(broken,rules)
  assert.equal(out.examples.find(x=>x.text.includes('教程里不能')).result,'wrongSpan')
})
test('无候选不能让压力测试虚假通过，基句不成立要明确排除',()=>{
  const none=pairs(()=>[])
  assert.equal(none.summary.skipped.length,none.summary.families)
  assert.equal(none.summary.anchored,0)
  const a=pairs(sourceMarks)
  assert.ok(a.summary.anchored>0)
  for(const counts of Object.values(a.summary.byFrame))assert.equal(Object.values(counts).reduce((x,y)=>x+y,0),a.summary.anchored)
})
test('证据越界或角色错误必须中止',()=>{
  assert.throws(()=>checkMarks('山',[{role:0,name:'town',at:1,size:3}],rules))
  assert.throws(()=>checkMarks('山',[{role:2,name:'town',at:0,size:1}],rules))
})
