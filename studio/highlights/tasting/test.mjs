// 对本地样片做破坏性输入试验。只操作内存中的副本。
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {tastings} from './manifest.mjs'
import {replay,produce,root} from './replay.mjs'
const ledger=JSON.parse(readFileSync(root('./replays.json')))
test('原始配方、导出 HTML、媒体校验和与录像轨迹可重放',async()=>{
  const verified=await replay()
  assert.ok(verified.length>=6&&verified.length<=9)
  assert.equal(new Set(tastings.map(x=>x.id)).size,tastings.length)
  assert.ok(verified.filter(x=>x.segment.kind==='brush').length>=3)
  for(const kind of ['grade','brush','world','play','feel'])assert.ok(tastings.some(item=>item.kind===kind))
})
for(const [name,index,mutate] of [
  ['少写推断特征',0,p=>p.a.options.picks[1]=null],
  ['自选原版',5,p=>p.b.options.picks[0]='@sport.sweep'],
  ['同时更换两个位置',1,p=>p.b.ids[2]='F2'],
  ['改种子',2,p=>p.b.options.seed++],
  ['改难度',3,p=>p.b.options.difficulty='hard'],
  ['画面只剩档案类比',4,p=>p.b.ids[1]='E6'],
  ['擅改手感按键',7,(_,s)=>s.takes[1].video.runs[0][0]=18],
  ['伪造时钟',7,(_,s)=>s.takes[0].video.rates[0][0]=1],
  ['篡改取色记录',1,(_,s)=>s.takes[0].evidence[1].grade[1]='#000000'],
  ['伪造胜利',6,(_,s)=>s.takes[1].crossed.status='won']
]){
  test('拒绝'+name,async()=>{
    const item=structuredClone(tastings[index]),saved=structuredClone(ledger.pairs[index])
    mutate(item,saved)
    await assert.rejects(produce(item,saved))
  })
}
