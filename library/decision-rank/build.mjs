import {records} from '../live-catalog.mjs'
import {stamp} from '../actions/binding.mjs'
import {get,sha} from '../role-match/source.mjs'
import {storeText} from '../role-match/language.mjs'
import {parse,synopsis} from './decisions.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')
const rows=[],scope=[],count={records:records.length,english:0,schinese:0,bothLanguages:0,products:0,withPair:0,pairs:0,synopsis:0,bySource:{}}
const labels=new Set()
for(const r of records){
 const key=stamp(r),en=get(r,'english'),zh=get(r,'schinese')
 assert.ok(!labels.has(key))
 labels.add(key)
 if(en)count.english++
 if(zh)count.schinese++
 if(en&&zh)count.bothLanguages++
 if(en||zh)count.products++
 const hits=parse(r,[en,zh])
 const [direct,protect,investigation]=synopsis(r,[en,zh])
 count.synopsis+=direct.length
 for(const [,field,,a,n,b,m,c,k] of direct){
   const t=field==='summary'?r.summary:(field==='english'?en:zh).summary
   const spans=[[a,n],[b,m],[c,k]].sort((left,right)=>left[0]-right[0])
   for(const [j,[start,size]] of spans.entries()){
     assert.ok(start>=0&&size>0&&start+size<=t.length)
     if(j)assert.ok(spans[j-1][0]+spans[j-1][1]<=start)
   }
 }
 for(const [i,field,at,a,n,b,m] of hits){
   const t=field==='summary'?r.summary:storeText(field==='english'?en:zh)
   assert.ok(at>=0&&a>=at&&b>=at&&a+n<=t.length&&b+m<=t.length&&n&&m)
   assert.ok(a+n<=b||b+m<=a)
   count.pairs++
   count.bySource[field]=(count.bySource[field]||0)+1
 }
 if(hits.length)count.withPair++
 scope.push([key,en?.digest||null,zh?.digest||null])
 if(hits.length||direct.length||protect.length||investigation)rows.push([key,[hits,en?.digest||null,zh?.digest||null,direct,protect,investigation]])
}
assert.equal(count.records,3341)
const code='// Verified evidence coordinates, UTF-16. No titles, reference text, review data or offer order.\nexport const pairs=new Map([\n'+rows.map(x=>JSON.stringify(x)).join(',\n')+'\n])\n'
count.scope=sha(scope)
count.proofs=sha(code)
count.rules=sha(['build.mjs','decisions.mjs','../role-match/source.mjs','../role-match/language.mjs','../role-match/roles.mjs','../role-match/strict.mjs'].map(read))
for(const [file,value] of [['pairs.mjs',code],['sources.json',JSON.stringify(count,null,2)+'\n']]){
 if(process.argv.includes('--write'))writeFileSync(new URL(file,import.meta.url),value)
 else if(read(file)!==value)throw Error(file+' drifted')
}
console.log(count)
