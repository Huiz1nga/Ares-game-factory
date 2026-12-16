import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {dispatch,freight,bounce,calendar,drift,perform} from './index.mjs'

test('每项申请只能接收一次，释放位置先后影响下游运输',()=>{
  const a=dispatch(['rush','clear','rush','regular'])
  const b=dispatch(['clear','rush','clear','regular'])
  assert.deepEqual(a.log.map(x=>x.event),['blocked','released','expired','accepted'])
  assert.deepEqual(b.accepted,['rush','regular'])
  assert.equal(freight(a.firstFree).net,-1)
  assert.equal(freight(b.firstFree).net,4)
  assert.equal(freight(dispatch([]).firstFree).loaded,0)
  assert.equal(dispatch(['clear','rush','clear','rush']).log[3].event,'already')
  assert.throws(()=>dispatch(['clear','none']))
})

test('等满会改变收益，路况或截止时间变化会反转选择',()=>{
  assert.equal(freight(1,{waitFull:true}).net,1)
  assert.equal(freight(1).net,4)
  assert.equal(freight(1,{deadline:5,waitFull:true}).net,6)
  assert.equal(freight(1,{path:'free',slow:0}).net,5)
  assert.equal(freight(1,{path:'free',slow:.5}).net,0)
  assert.throws(()=>freight(1,{path:'free',slow:1}))
})

test('旋转只改本次反弹，含落点边界与反向目标',()=>{
  assert.equal(bounce(1).hit,true)
  assert.equal(bounce(0).hit,false)
  assert.equal(bounce(-1,{distance:4.16,tolerance:0}).hit,true)
  assert.equal(bounce(1,{distance:5.78}).hit,true)
  for(let i=-100;i<100;i++) assert.ok(bounce(i/100).landing<bounce((i+1)/100).landing)
  assert.throws(()=>bounce(NaN))
})

test('同一组日程换序，遇到无人在场和精力不足可区分',()=>{
  const good=['work','meet','rest','work']
  assert.equal(calendar(good).met,true)
  assert.equal(calendar(['meet','work','rest','work']).log[0].event,'absent')
  assert.equal(calendar(good,{energy:2}).log[1].event,'tired')
  assert.equal(calendar(good,{appointment:1}).met,false)
  assert.equal(calendar(['rest','rest']).energy,5)
  assert.throws(()=>calendar(Array(5).fill('meet')))
})

test('按秒计能量，跨频率相同，松开恰好一次结算，过迟或能量不足失败',()=>{
  for(const hz of [30,60,90,120,240]){
    assert.deepEqual(drift(hz,{hz}),drift(60))
    assert.equal(drift(hz*2,{hz}).settled,0)
    assert.equal(drift(hz*.8,{hz,target:1.4}).score,2)
    assert.equal(drift(hz*1.2,{hz,target:1.6}).score,3)
    assert.equal(drift(hz,{hz,energy:2.99}).score,0)
    assert.equal(drift(hz,{hz,energy:3}).score,2)
  }
  assert.equal(drift(0).score,0)
  assert.throws(()=>drift(121))
})

test('轻点与长按各消费一次。早晚边界相等有效，失误后下一拍可恢复',()=>{
  const performanceAt=t=>perform([[400,450],[800,t],[1600,1650]])
  assert.equal(performanceAt(1110).hits,3)
  assert.equal(performanceAt(1290).hits,3)
  assert.equal(performanceAt(1291).events[1].type,'late-tail')
  assert.equal(performanceAt(1109).events[1].type,'early-tail')
  assert.equal(performanceAt(1109).combo,1)
  assert.equal(perform([]).hits,0)
  assert.equal(perform([[400,1999]]).hits,1)
  assert.equal(perform([[310,311],[340,350],[490,500]]).hits,1)
  assert.throws(()=>perform([[400,490],[490,510]]))
})

const load=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
test('公开示例可完全复算，全部收录项目均指向实验',()=>{
  const s=JSON.parse(execFileSync(process.execPath,['demo.mjs'],{cwd:new URL('.',import.meta.url),encoding:'utf8',windowsHide:true}))
  assert.deepEqual(s,load('comparisons.json'))
  const db=load('records.json')
  for(const row of db.candidates) assert.ok(s[row.loop])
  assert.equal(db.candidates.filter(x=>x.kind==='game').length,26)
})

test('演练页内嵌同一份原创算法，不加载外部脚本、字体或资源',()=>{
  const file=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
  const html=file('lab.html')
  assert.ok(html.includes(file('index.mjs').replaceAll('export function','function').trim()))
  assert.doesNotMatch(html,/<script[^>]+src=|<link|https?:\/\/|\bfetch\(|XMLHttpRequest/i)
  assert.equal(html.match(/<section>/g).length,6)
  for(const r of load('records.json').candidates){
    assert.ok(file('RESULT.md').includes(r.url))
    assert.ok(file('RESULT.md').includes(r.license.evidence.url))
  }
})
