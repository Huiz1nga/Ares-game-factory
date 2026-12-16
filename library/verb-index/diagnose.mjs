import {operationSuggestions} from './index.mjs'
import {describeMechanism} from '../decision-contracts/index.mjs'
import {load} from './frame.mjs'
const registry=load('locked.json').prior.registry
const format=record=>record.map(o=>o.code).join(' | ')||'—'
const current=load('results.json').evidence.map(s=>s.split('\t')).filter(a=>a[0].startsWith('R'))
for(const category of ['exact','part','none']){
 const picked=current.filter(a=>a[1]===category)
 const empty=picked.filter(a=>!a[6])
 console.log(category,{empty:empty.length,additionalTop:empty.filter(a=>a[8]==='top').length,
   wrongWhenMissing:empty.filter(a=>a[7]&&a[8]!=='top').length})
}
const gaps=registry.filter(x=>!x.before)
console.log('目录说明中原入口无分支',gaps.length,'首位匹配',gaps.filter(x=>x.found[0]===x.code).length,
 '首位偏离',gaps.filter(x=>x.found.length&&x.found[0]!==x.code).length)
for(const field of ['verb','choice','visible']){
 let first=0,silent=0,wrong=0
 for(const x of registry){
  const [engine,pattern]=x.code.split('.')
  const text=describeMechanism({engine,pattern})[field]
  const result=operationSuggestions(text)
  if(!result.length)silent++
  else if(result[0].code===x.code)first++
  else wrong++
 }
 console.log('当前合约片段',field,{first,silent,wrong})
}
const phrases=process.argv.slice(2)
for(const q of phrases.length?phrases:['送货','抢订单','选址','过弯','接力','过洞','拿材料回去造东西','滑翔过洞','打高尔夫让球进洞']){
 const found=operationSuggestions(q)
 console.log(q,format(found),found.map(o=>o.reason).join(' / '))
}
