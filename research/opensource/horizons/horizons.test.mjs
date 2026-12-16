import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checksFor,transferFor} from './index.mjs'
import {harbor,workshop,ledger,sustain,courier,itinerary} from './experiments.mjs'
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8')
const candidates=JSON.parse(read('records.json')).candidates
const urls=new Set(candidates.map(p=>p.url))
test('库中固定地址、字段及三项上限',()=>{
  const ids=new Set()
  for(const engine of ['dispatch','deduce'])for(const pattern of ['sweep','switch','pulse'])
    for(const seed of [1,2112,9999]) for(const difficulty of ['easy','normal','hard']) for(const target of [3,5,7]){
      const c=Object.freeze({engine,pattern,seed,difficulty,target})
      const tips=transferFor(c),checks=checksFor(c)
      assert.equal(tips.length,3);assert.equal(checks.length,3)
      for(const row of [...tips,...checks]) {
        const isCheck='do' in row
        assert.deepEqual(Object.keys(row).sort(),(isCheck?['id','name','do','expect','limit','source']:['title','action','test','limit','sources','id']).sort())
        assert.ok(Object.values(row).every(v=>Array.isArray(v)?v.length:v.length>1))
        assert.ok((isCheck?[row.source]:row.sources).every(url=>urls.has(url)))
        ids.add(row.id)
      }
      for(const row of checks)assert.doesNotMatch(row.do,/\{[abc]\}|10000/)
      tips[0].sources[0]='edited'
      assert.notEqual(transferFor(c)[0].sources[0],'edited')
    }
  assert.equal(ids.size,36)
})
test('缺项、问题标签和回退',()=>{
  for(const c of [null,[],{},false,{engine:'constructor'},{engine:'deduce',pattern:'__proto__'}]){
    assert.deepEqual(checksFor(c),[]);assert.deepEqual(transferFor(c),[])
  }
  assert.equal(transferFor({engine:'dispatch'}).length,3)
  assert.deepEqual(checksFor({engine:'dispatch',pattern:'sweep'}),[])
  const base={engine:'deduce',pattern:'switch',seed:12,target:3,difficulty:'normal'}
  assert.match(checksFor({...base,checkFocus:'undo'})[0].id,/undo$/)
  assert.match(transferFor({...base,issue:'误判后恢复',need:'撤销'})[0].id,/wrong$/)
  assert.doesNotMatch(read('index.mjs'),/^\s*import\b|\b(?:import|fetch|XMLHttpRequest|eval|setTimeout)\s*\(|\b(?:document|window)\./m)
})
test('调度 · 绕取小件、准点与迟到',()=>{
  assert.deepEqual([harbor(0,2).total,harbor(2,2).total,harbor(2,3).total],[5,7,2])
  for(let a=0;a<=5;a++)for(let t=1;t<=4;t++)assert.equal(harbor(a,t).crew,a+t<=4?2:1)
})
test('生产 · 729 种六步安排在三档库容下都守恒',()=>{
  for(let n=0;n<729;n++)for(let k=1;k<=3;k++){
    const recipe=[...n.toString(3).padStart(6,'0')].map(i=>'果纸盒'[+i]).join('')
    const v=workshop(recipe,k)
    for(let j=0;j<2;j++){
      assert.equal(v.produced[j]-v.boxes,v.stock[j])
      assert.ok(v.stock[j]>=0&&v.stock[j]<=k)
    }
  }
  assert.deepEqual([workshop('果果纸纸盒盒',1).net,workshop('果果纸纸盒盒',2).net,workshop('果纸盒果纸盒',1).net],[4,7,8])
})
test('查证 · 缺项、重复、冲突与交付地点',()=>{
  assert.equal(ledger(['wax','wax']).state,'缺证')
  assert.equal(ledger(['cord'],3,'茶巷').score,0)
  assert.equal(ledger(['cord','wax'],1).state,'记录冲突')
  assert.ok(ledger(['wax','cord'],2,'水门').charged)
  assert.equal(ledger(['cord','wax'],3,'茶巷').score,1)
})
test('演奏 · 毫秒边界和失误',()=>{
  assert.equal(sustain(90,420,80).score,2)
  assert.equal(sustain(-90,419,80).score,0)
  assert.equal(sustain(91,500,80).score,0)
  assert.equal(sustain(-35,500,0).score,3)
  assert.equal(sustain(-55,430,0).score,0)
})
test('剧情 · 顺序影响帮助，主线不能跳过',()=>{
  assert.ok(courier().bonus)
  assert.ok(courier('验访交').complete)
  assert.equal(courier('验访交').bonus,0)
  assert.equal(courier('访访交').complete,false)
  assert.equal(courier('验交访交').attempts,2)
})
test('路线 · 截止拍、断桥和最省油',()=>{
  for(const open of [true,false])for(let d=2;d<=10;d++){
    const a=itinerary(d,open)
    assert.equal(a.best.fuel,d>=6?4:open&&d>=3?6:7)
    assert.ok(a.valid.every(x=>x.time<=d && (open||!x.route.includes('桥'))))
  }
})
test('实验拒绝越界参数，离线页不加载外部资源',()=>{
  for(const f of [()=>harbor(10),()=>workshop(''),()=>ledger(['x']),()=>sustain(NaN),()=>courier('改'),()=>itinerary(-1)])assert.throws(f,RangeError)
  assert.doesNotMatch(read('lab.html'),/<script\s+src=|<img|<iframe|fetch\(|https?:\/\//)
})
