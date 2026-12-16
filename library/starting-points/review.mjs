import {data,panel,count,read,write,hash,load} from './frame.mjs'
import {startingPoints} from './index.mjs'
import assert from 'node:assert/strict'
const rows=data.filter(r=>r.scope==='absent').map(r=>({...r,list:startingPoints(r.raw)})).filter(r=>r.list.length)
const votes=read('second.tsv').split('\n')
assert.equal(rows.length,votes.length)
assert.equal(hash(read('index.mjs')),load('freeze.json').model)
const review=rows.map((r,i)=>{
 const [n,v,why]=votes[i].split('\t')
 assert.equal(+n,i+1)
 assert.match(v,/^[+~-]+$/)
 assert.equal(r.list.length,v.length,n)
 return {n,scope:r.side,prior:panel.some(p=>p.group===r.group&&p.scope==='absent'),v,why,flags:r.list.map((c,j)=>v[j]+c.code+'('+c.tag+')'),level:v.includes('+')?'local':v.includes('~')?'rewrite':'reject'}
})
const out={n:review.length,prior:review.filter(x=>x.prior).length,
 levels:count(review,x=>x.level),choices:count(review.flatMap(x=>[...x.v]),s=>s),
 affected:review.filter(x=>x.v.includes('-')).length,
 multiple:review.filter(x=>x.v.replaceAll('-','').length>=2).length}
const table=[['顺序','来源组','与抽查重合','逐项判读','说明'],...review.map(x=>[x.n,x.scope,x.prior?'是':'否',x.flags.join(' | '),x.why])].map(x=>x.join('\t')).join('\n')
for(const [file,str] of [['absent.tsv',table],['absent.json',JSON.stringify(out,null,2)]]){
 if(process.argv[2]==='--save')write(file,str)
 assert.equal(read(file),str)
}
console.log(out)
