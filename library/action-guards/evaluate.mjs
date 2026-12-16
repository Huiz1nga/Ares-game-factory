import {panel,read,write,hash} from './panel.mjs'
import {actionGuards} from './index.mjs'
import assert from 'node:assert/strict'
const prefix={current:'~',require:'+',forbid:'-',keep:'=',want:'?',append:'>'}
function score(test){
 const answer=actionGuards(test.raw,test.prior)
 const active=answer.rules.filter(x=>x.state==='active').map(x=>prefix[x.kind]+x.code).sort()
 const retired=answer.rules.filter(x=>x.state==='retired').map(x=>x.code).sort()
 const ignored=answer.rules.filter(x=>x.state==='ignored').map(x=>x.kind)
 const hard=a=>a.filter(t=>/^[=+-]/.test(t))
 const missing=hard(test.active).filter(x=>!active.includes(x))
 const extra=hard(active).filter(x=>!test.active.includes(x))
 const errors=[]
 if(active.join()!==test.active.join())errors.push('active')
 if(retired.join()!==test.past.join())errors.push('retired')
 if(test.ignore.some(x=>!ignored.includes(x)))errors.push('context')
 if(answer.needsAnswer!==test.ask)errors.push(test.ask?'silent':'overask')
 return {n:test.n,group:test.group,side:test.side,active,retired,ignored,missing,extra,errors,asked:answer.questions.map(x=>x.type)}
}
function totals(rows){
 const n=rows.length,number=fn=>rows.filter(fn).length
 return {n,exact:number(r=>!r.errors.length),active:number(r=>!r.errors.includes('active')),
    retired:number(r=>!r.errors.includes('retired')),context:number(r=>!r.errors.includes('context')),
    missingHard:number(r=>r.missing.length),inventedHard:number(r=>r.extra.length),
    silent:number(r=>r.errors.includes('silent')),overask:number(r=>r.errors.includes('overask'))}
}
if(process.argv.includes('--dev')){
 for(const r of panel.filter(x=>x.side==='dev')){
   const s=score(r)
   if(s.errors.length)console.log(r.n,r.raw,'wanted',r.active.join(' '),r.past.join(' '),'got',s.active.join(' '),s.retired.join(' '),s.ignored,s.asked)
 }
}else{
 const rows=panel.map(score)
 const summary=Object.fromEntries(['all','dev','check',...new Set(panel.map(r=>r.group))].map(k=>[k,totals(rows.filter(r=>k==='all'||r.side===k||r.group===k))]))
 const version={model:hash(read('index.mjs')),panel:hash(read('registered.json')),measure:hash(read('evaluate.mjs'))}
 for(const [name,value]of [['evaluation.json',{version,summary}],['outcomes.json',rows]]){
   const output=JSON.stringify(value,null,2)
   if(process.argv.includes('--seal'))write(name,output)
   assert.equal(read(name),output)
 }
 console.log(summary.all,summary.dev,summary.check)
 for(const r of rows.filter(r=>r.errors.length))console.log(r.n,panel[r.n-1].raw,r.active,r.errors,r.asked)
}
