import {dev,cases,hash,write,read,text} from './frame.mjs'
import {stress,check,swap} from './contexts.mjs'
import {operationSuggestions} from '../verb-index/index.mjs'
import {rankActions as raw} from './index.mjs'
import {rankActions as safe} from './safe.mjs'
import assert from 'node:assert/strict'

const models={original:operationSuggestions,lexical:raw,recommended:safe}
const table=group=>Object.fromEntries(Object.entries(models).map(([k,fn])=>[k,swap(group,fn)]))
const summary=(rows,fn)=>{
 const result={n:rows.length,positive:0,negative:0,top:0,miss:0,wrongTop:0,onNegative:0,firstOrAbstain:0,
   full:0,total:0,wrong:0,strong:0,riskyStrong:0,loss:[],gain:[],weakness:[],omitted:[]}
 for(const row of rows){
   const p=fn(row.sentence),labels=p.map(x=>x.code),old=operationSuggestions(row.sentence).map(x=>x.code)
   const good=xs=>row.ok.length?row.ok.includes(xs[0]):!xs.length
   const incorrect=labels.filter(code=>!row.ok.includes(code))
   result.total+=labels.length
   result.wrong+=incorrect.length
   if(row.ok.length){
    result.positive++
    if(good(labels))result.top++
    else if(!p.length)result.miss++
    else result.wrongTop++
   }else{
    result.negative++
    if(p.length)result.onNegative++
   }
   if(good(labels))result.firstOrAbstain++
   if(!incorrect.length&&row.ok.length===p.length)result.full++
   if(p.some(c=>c.strong)){
     result.strong++
     if(!row.allow||!good(labels))result.riskyStrong++
   }
   if(!good(labels)&&good(old))result.loss.push(row.n)
   if(good(labels)&&!good(old))result.gain.push(row.n)
   if(incorrect.length)result.weakness.push(row.n)
   if(row.ok.some(code=>!labels.includes(code)))result.omitted.push(row.n)
 }
 return result
}
const metadata={pre:hash('registered.json'),trial:hash('model.json'),primary:hash('index.mjs'),adapter:hash('safe.mjs'),plan:hash('contexts.json'),logic:hash('compare.mjs')}
assert.equal(metadata.primary,read('model.json').ranker)
const comparison={metadata,
 development:summary(dev.map((r,n)=>({...r,n:n+1})),safe),
 retest:Object.fromEntries(Object.entries(models).map(([k,fn])=>[k,summary(cases,fn)])),
 designContext:table(stress),extraContext:table(check),strongOnly:summary(cases,x=>safe(x).filter(v=>v.strong)),
 diffs:cases.filter(x=>JSON.stringify(raw(x.sentence))!==JSON.stringify(safe(x.sentence))).map(x=>x.n)}
const output=JSON.stringify(comparison,null,2)
if(process.argv.includes('--store'))write('comparison.json',output)
assert.equal(text('comparison.json'),output)
console.log('development',comparison.development.firstOrAbstain,comparison.development.full)
console.log('retest',comparison.retest.recommended,'delta',comparison.diffs)
for(const g of ['designContext','extraContext']){
 const group=comparison[g]
 for(let i=0;i<group.original.length;i++){
   console.log(g,group.original[i].name,...Object.values(group).map(a=>[a[i].expectedFirst,a[i].wrong,a[i].strong].join('/')))
 }
}
