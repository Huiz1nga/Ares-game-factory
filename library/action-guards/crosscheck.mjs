import {actionGuards,checkAction} from './review.mjs'
import {describeMechanism} from '../decision-contracts/index.mjs'
import {write,read,hash} from './panel.mjs'
import assert from 'node:assert/strict'
export const allCodes='drive jump fly traverse survive aim duel pulse stealth story workshop quest tactics idle logic circuit deck sport collect merge settle dispatch deduce construct expedition'.split(' ').flatMap(e=>['sweep','switch','pulse'].map(p=>e+'.'+p))
// These test the natural-language boundary, not whether an engine can run.
const rows=[]
for(const code of allCodes){
 const [engine,pattern]=code.split('.')
 const verb=describeMechanism({engine,pattern}).verb
 for(const [kind,term]of [['require','必须'],['forbid','禁止']]){
   const answer=actionGuards(term+verb)
   const actual=answer.rules.filter(r=>r.kind===kind&&r.state==='active').map(r=>r.code)
   const verdict=answer.needsAnswer?'ask':actual.includes(code)?'exact':actual.includes(engine)?'family':'unresolved-or-different'
   rows.push({code,kind,verdict,actual,check:checkAction(answer,code).decision})
 }
}
const distribution=kind=>Object.fromEntries(['exact','family','ask','unresolved-or-different'].map(k=>[k,rows.filter(r=>r.kind===kind&&r.verdict===k).length]))
const doc={source:hash(read('review.mjs')),base:hash(read('index.mjs')),phrases:hash(read('../decision-contracts/index.mjs')),
 require:distribution('require'),forbid:distribution('forbid'),rows}
const serialized=JSON.stringify(doc,null,2)
if(process.argv.includes('--save'))write('crosscheck.json',serialized)
assert.equal(read('crosscheck.json'),serialized)
console.log(doc.require,doc.forbid)
for(const r of rows.filter(r=>r.verdict==='unresolved-or-different'))console.log(r.code,r.kind,r.actual,r.check)
