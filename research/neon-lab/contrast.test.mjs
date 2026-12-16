import {test} from 'node:test'
import assert from 'node:assert/strict'
import {growth,supply,pulse,evidence} from './contrast.mjs'
test('model claim is rejected: same affordable purchases despite reduced income',()=>{
  const hi=growth(10),lo=growth(2)
  assert.deepEqual(hi.map(x=>x.after),[4,13,33,51,66])
  assert.deepEqual(lo.map(x=>x.after),[4,7.4,14.6,19.8,22])
  assert.equal(hi[2].facilities,1)
  assert.equal(lo[2].before,18.6)
  assert.equal(lo[3].before,25.8)
  assert(hi.concat(lo).every(x=>x.can))
  assert(growth(10,19)[2].can)
  assert(!growth(2,19)[2].can)
  assert(growth(2,18.6)[2].can)
})
test('inventory only consumed on a delivery, arrival at deadline counts',()=>{
  for(const [delay,count]of [[500,4],[1000,4],[1001,3],[2000,3],[12000,0]]){
    const row=supply(delay)
    assert.equal(row.at(-1).filled,count)
    assert.equal(row.filter(x=>x.can).length,count)
  }
})
test('same timestamp trace and inclusive tolerance',()=>{
  assert.deepEqual(pulse(72).map(x=>x.can),[true,true,false,true])
  assert.deepEqual(pulse(73).map(x=>x.can),[true,true,true,true])
  assert.deepEqual(pulse(100).map(x=>x.input),pulse(72).map(x=>x.input))
  assert.equal(evidence().filter(c=>c.state==='rejected').length,1)
})
