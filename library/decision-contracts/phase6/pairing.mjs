import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {profiles} from '../../../fusion/weave/catalog.mjs'
import {askPriority} from '../differences.mjs'
import {describeMechanism} from '../index.mjs'
import {keyOf,additional} from './history.mjs'

// 对照目录不读取标题、作品身份或样本。记录原顺序的提问结果摘要，不能用数量相同掩盖换配。
export function census({withoutIslands=false,catalog=profiles,ask=askPriority}={}){
  const digest=createHash('sha256')
  const totals={rows:0,empty:0,one:0,multiple:0,paired:0,pairedWithGap:0,acrossFamilies:0,oneWithGap:0,collapsedWithGap:0,collapsedSilent:0,confirmButtons:0,validAnchors:0}
  const gaps={},added=Object.fromEntries(additional.map(k=>[k,0]))
  let returnsConflict=0
  function verify(row,xs,anchor){
    const q=ask(row,anchor)
    digest.update(JSON.stringify([anchor??null,q])+'\n')
    if(!q)return null
    assert.equal(q.options[0].key,anchor??xs[0].key)
    assert.ok(q.options.length===2||q.options.length===1&&q.gap)
    assert.equal(new Set(q.options.map(o=>o.key)).size,q.options.length)
    if(q.gap){
      assert.equal(q.gap.supported,false)
      assert.ok(!('key' in q.gap))
    }
    for(const option of q.options){
      const original=xs.find(v=>v.key===option.key)
      assert.ok(original)
      assert.equal(keyOf(original),option.key)
      assert.equal(option.decision,original.proof.decision)
      assert.equal(option.mode,original.mode)
      assert.equal(option.confidence,original.confidence)
      const fields=describeMechanism(original)
      for(const [key,value] of Object.entries(fields))assert.equal(option[key],value)
    }
    return q
  }
  for(const record of catalog){
    const xs=withoutIslands?record.available[0].filter(x=>!additional.includes(x.key)):record.available[0]
    const row=withoutIslands?{genre:record.genre,tags:record.tags,available:[xs,[],[]]}:record
    digest.update(JSON.stringify(xs.map(x=>[x.key,x.mode,x.confidence,x.proof.decision]))+'\n')
    totals.rows++
    totals[xs.length>1?'multiple':xs.length?'one':'empty']++
    const q=verify(row,xs)
    if(q){
      if(q.options.length===2){
        totals.paired++
        if(q.gap)totals.pairedWithGap++
        if(q.options[0].key.split('.')[0]!==q.options[1].key.split('.')[0])totals.acrossFamilies++
      }else if(xs.length===1)totals.oneWithGap++
      else totals.collapsedWithGap++
      if(q.gap){
        gaps[q.gap.verb]=(gaps[q.gap.verb]||0)+1
        if(q.gap.limit.includes('没有携带收获返程入库的过程')&&q.options.some(o=>o.key.startsWith('expedition.')))returnsConflict++
      }
      for(const option of q.options)if(option.decision==='confirm')totals.confirmButtons++
    }else if(xs.length>1)totals.collapsedSilent++
    for(const current of xs){
      if(Object.hasOwn(added,current.key))added[current.key]++
      if(verify(row,xs,current.key))totals.validAnchors++
    }
  }
  assert.equal(totals.multiple,totals.paired+totals.collapsedWithGap+totals.collapsedSilent)
  assert.equal(totals.rows,totals.empty+totals.one+totals.multiple)
  return {totals,gaps,added,returnsConflict,pairingSHA256:digest.digest('hex')}
}
