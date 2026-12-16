// These are the title-free role A inputs from the frozen J product, in original
// order. Both complete ordered digests matched summary.json before the wording
// correction for return trips. No live catalogue entries are filtered to fake J.
import assert from 'node:assert/strict'
import {askPriority} from '../differences.mjs'
import {sha} from './history.mjs'

export function decodeJ(text){
  assert.equal(sha(text),'a42c5feb107225f9d363f24442971611d14fb8960d85a392c386d1e602b664fe','J 目录输入发生变化')
  return decodeMenu(text)
}

export function decode21(text){
  assert.equal(sha(text),'ef46ec3fdb1a73173823731d80a005fb06ddca6e7f0141d61e8e8ee51057a4b3','第 21 轮目录输入发生变化')
  return decodeMenu(text)
}
function decodeMenu(text){
  return JSON.parse(text).map(([genre,tags,xs])=>({genre,tags,available:[xs.map(([key,mode,confidence,decision])=>{
    const [engine,pattern]=key.split('.')
    return {engine,pattern,key,mode,confidence,proof:{decision}}
  })]}))
}
export function wordingJ(row,key){
  const q=askPriority(row,key)
  if(q?.gap?.verb==='把这趟带回的物资留到下一局'){
    assert(q.options.some(o=>o.key.startsWith('expedition.')))
    assert.equal(q.gap.limit,'本局能回船卸货，下一局不保留库存')
    q.gap.verb='带着物资决定继续探索还是撤回'
    q.gap.limit='没有携带收获返程入库的过程'
  }
  return q
}
