import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {evaluate,inspect,adjust} from '../planner.mjs'
import {explain} from '../effects.mjs'
import {previewEdit} from '../revision.mjs'
import {confirmation} from '../confirmation.mjs'

const {guided,grid}=JSON.parse(readFileSync(new URL('./guided.json',import.meta.url),'utf8'))
const firstDraw=priority=>({text:'',picks:[
  ['steam-3219180','grid'],['steam-1622130','mint'],['steam-3257490','calm']
].map(([gameId,tag])=>({gameId,momentId:gameId+'-option-'+tag,priority}))})

function summary(input) {
  const plan=evaluate(input)
  const rows=inspect(input,plan).flatMap(({game,entries})=>
    entries.map(row=>({...row,effect:explain(input,game,row.moment,plan)})))
  return confirmation(input,plan,rows)
}

test('首抽三款 · 默认节奏不重复计为变化，锁定与偏好的改版提示符合实际限制',()=>{
  for(const priority of ['must','prefer']) {
    const input=firstDraw(priority)
    const plan=evaluate(input)
    const {counts,pace}=summary(input)
    assert.deepEqual(counts,{enabled:1,changed:1,default:1,design:0})
    const switchPace=()=>previewEdit(input,plan,'pace','brisk')
    if(priority==='must') {
      assert.match(pace,/已锁定舒缓.*先解锁.*明快/)
      assert.throws(switchPace)
    } else {
      assert.match(pace,/舒缓与默认一致.*仍可选明快/)
      assert.equal(switchPace().params.pace,'brisk')
    }
  }
})

test('guided · 一项改变两档速度只算一次，另加设计项不计入试玩变化',()=>{
  assert.deepEqual(summary(guided).counts,{enabled:1,changed:2,default:0,design:0})
  const mixed=adjust(guided,'F2','F2-unsupported','prefer')
  assert.deepEqual(summary(mixed).counts,{enabled:1,changed:2,default:0,design:1})
  assert.equal(summary(adjust(mixed,'F2','F2-unsupported','must')),null)
})

test('被覆盖、排除和已有相同依据单列，空白或不能试玩的方案不展示统计',()=>{
  const overridden=summary({...guided,text:'必须慢节奏。'})
  assert.equal(overridden.other.miss,1)
  assert.equal(overridden.counts.changed,1)
  assert.equal(overridden.counts.default,0)
  assert.equal(summary(grid).other.excluded,1)
  assert.equal(summary({...guided,text:'墨线配色。'}).other.shared,1)
  assert.equal(summary({text:'',picks:[]}),null)
})
