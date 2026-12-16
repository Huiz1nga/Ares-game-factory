import {candidates} from './index.mjs'

// 比较生成时的全部来源字段、文案和承诺。仅允许宿主追加展示元数据。
function equal(a,b){
  if(a===b)return true
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false
  if(Array.isArray(a)&&a.length!==b.length)return false
  const keys=Object.keys(a)
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]))
}
export function handlingWitness(record,slot,v){
  if(slot!==2||v?.extractor!=='localized'||typeof v.rule!=='string'||!v.rule.startsWith('en.handling22.'))return []
  const [ref]=candidates(record)
  if(!ref||!Object.keys(ref).every(k=>Object.hasOwn(v,k)&&equal(ref[k],v[k])))return []
  if(Object.keys(v).some(k=>!Object.hasOwn(ref,k)&&!['mode','key','proof','priority'].includes(k)))return []
  if(v.mode!==undefined&&v.mode!=='rule'||v.key!==undefined&&v.key!==ref.feel+'.'+ref.tempo)return []
  return ref.witness.words
}
