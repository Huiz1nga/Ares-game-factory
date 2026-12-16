import test from 'node:test'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {teamworkFor as f} from './teamwork.mjs'
import {read,load,clean,key} from './panel.mjs'
import {reserve} from './remaining.mjs'
import {checkLocks,sort,names} from './measure.mjs'
const code=s=>sort(f(s).signals.map(x=>names[x.kind]))
test('frozen inputs and implementation checkpoints',()=>{
  checkLocks(['dev.lock.json','source.lock.json','check.lock.json','teamwork.lock.json','remaining.lock.json'])
  const rows=[...load('dev'),...load('check'),...reserve()]
  assert.equal(new Set(rows.map(r=>r.key)).size,rows.length)
  assert.equal(rows.filter(r=>r.summary).length,records.filter(r=>r.summary).length)
  const keys=new Set(rows.map(r=>r.key))
  assert.ok(records.every(r=>!r.summary||keys.has(key(r))))
})
test('20 independent positive cases and 44 distractors',()=>{
  const {positive,negative}=JSON.parse(read('adversarial.json'))
  for(const [summary,expected] of positive)assert.equal(code({summary}),sort(expected),summary)
  for(const summary of negative)assert.equal(code({summary,play:['双人合作']}),'',summary)
})
test('declining is always possible, no runtime selection or claims from tags',()=>{
  const tagSets=[['多人'],['联机'],['本地合作'],['大型多人在线'],['双人同屏'],['多人对抗'],['角色切换'],['共用能量'],['合作','传递物品']]
  for(const tags of tagSets){
    const q=f({tags,play:'轮流控制同伴，并把物品交给队友。'})
    assert.equal(q.signals.length,0)
    assert.equal(q.questions[0].kind,'preference')
    assert.equal(q.questions[0].choices.at(-1).value,'skip')
    assert.ok(q.limits.join('').includes('未接入'))
    assert.equal(q.questions[0].choices.some(c=>c.engine||c.pattern||c.selected),false)
  }
  for(const row of [null,{}, {title:'合作换人',id:'联机'}, {summary:'只有一人种花。'}])assert.deepEqual(f(row),{signals:[],questions:[],limits:[]})
})
test('evidence can be cut straight from the source, profile recommendations and titles cannot add signals',()=>{
  const snapshot=JSON.stringify(records)
  for(const row of records){
    const value=f(row),view=clean(row)
    assert.deepEqual(value,f({...view,engine:'',title:'全队共用背包',aliases:['切换角色'],id:'x',available:[[{cues:['给队员递上材料']}]]}))
    assert.deepEqual(value,f({record:view}))
    assert.equal(new Set(value.signals.map(s=>s.kind)).size,value.signals.length)
    assert.ok(value.questions.length<=1)
    if(!row.summary)assert.equal(value.signals.length,0)
    for(const s of [...value.signals,...value.questions]){
      if(s.operation)assert.ok(s.evidence.length&&s.suggestion.cost&&s.limit&&!s.engine)
      for(const e of s.evidence||[]){
        const field=Number.isInteger(e.index)?view[e.field][e.index]:view[e.field]
        assert.equal(field.slice(e.at,e.at+e.size),e.text)
      }
    }
  }
  assert.equal(JSON.stringify(records),snapshot)
})
test('handover, common stock and cooperation are separate',()=>{
  assert.equal(code({summary:'值班时把材料递给另一个队员。'}),'T')
  assert.equal(code({summary:'队友共用一条氧气槽。'}),'P')
  assert.equal(code({summary:'两人一起搬起木箱。'}),'C')
  assert.equal(code({summary:'一起闯关，途中可以分享照片。'}),'')
  assert.equal(code({summary:'两人共享进度，按键可切换同伴的头像。'}),'')
  assert.equal(code({summary:'先切换角色。再让队友搭桥。'}),'CS')
})
test('negative, quoted and hypothetical actions stay out',()=>{
  for(const sentence of ['切换角色','把火把交给伙伴','两名队员共用一个背包','队友们分头搜集材料','与搭档合力抬起木箱']){
    for(const prefix of ['不支持','尚未实现','无法','如果能','曾经支持']){
      assert.equal(code({summary:prefix+sentence+'。'}),'',prefix+sentence)
    }
    assert.equal(code({summary:'他念出“'+sentence+'”，之后跑去看船。'}),'')
    assert.equal(code({summary:'《'+sentence+'》的画面非常温暖。'}),'')
  }
  const input='🌿《双人冒险》里不支持共用库存。遇到风暴时切换队员。'
  const a=f({summary:input}).signals[0].evidence[0]
  assert.equal(a.text,'切换队员')
  assert.equal(a.at,input.indexOf(a.text))
})
test('unseen negative controls with tags stay preference only',()=>{
  for(const play of [['联机','轻松'],['多人对抗','单人剧情'],['合作','资源管理']]){
    for(const summary of ['可以更换角色的服装。','多人一起完成目标。','在游戏开始前切换角色。','单人选择伙伴，分配任务奖励。']){
      const x=f({summary,play})
      assert.equal(x.signals.length,0)
      assert.equal(x.questions[0].kind,'preference')
    }
  }
})
