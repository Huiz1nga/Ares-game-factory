import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {specs,begin,move,choices,run,compare} from './model.mjs'
import {judge,linkFor,engines} from './pairing.mjs'
const read=n=>readFileSync(new URL(n,import.meta.url),'utf8')
const records=JSON.parse(read('records.json')).candidates
const manifest=JSON.parse(read('manifest.suggestion.json'))
assert.equal(manifest.entries.length,3)
const result=[]
let states=0,paths=0,disabled=0
for(const [i,c] of specs.entries()){
 const html=read(c.id+'.html')
 assert.ok(html.includes(c.title))
 assert.doesNotMatch(html,/\b(?:src|href)\s*=|https?:|\b(?:fetch|WebSocket|XMLHttpRequest|localStorage|sessionStorage)\b/i)
 assert.ok(c.keys.every(key=>records.some(r=>r.id===key)))
 const runs=[]
 for(let m=0;m<2;m++){
  let max=-1,ways=0,winning=[]
  function walk(s,path){
   const before=JSON.stringify(s)
   states++
   assert.deepEqual(run(i,m,path),s)
   if(s.phase===3){
    assert.equal(choices(s).length,0)
    assert.throws(()=>move(s,0))
    assert.equal(s.log.length,3)
    const [p,q,r]=path
    if(i===0){
     const n=(p?3:1)-q,dist=p||r?4:2
     assert.equal(s.total,n+dist<=6+m?4*n:0)
    }else if(i===1){
     const purchased=2+p-q,used=p&&!m?Math.max(0,purchased-2):purchased
     assert.ok(!r||used>=2)
     assert.equal(s.total,6-purchased+used*3+2*r)
    }else{
     const arrive=2+(1-p)+(1-q)
     assert.equal(s.total,(q?0:2)+(arrive>4-m?0:!p&&!r?9:5))
    }
    if(s.total>max){max=s.total;winning=[]}
    if(s.total===max)winning.push(path.join(''))
    ways++;paths++;return
   }
   assert.ok(choices(s).some(c=>!c.off))
   choices(s).forEach((a,k)=>{
    if(a.off){disabled++;assert.throws(()=>move(s,k),RangeError);return}
    const next=move(s,k)
    assert.equal(before,JSON.stringify(s))
    assert.equal(next.phase,s.phase+1)
    walk(next,[...path,k])
   })
  }
  walk(begin(i,m),[])
  const ab=compare(i,m)
  const scores=ab.map(s=>s.total)
  assert.deepEqual(scores,[[[4,0],[4,12]],[[10,6],[10,12]],[[11,7],[2,7]]][i][m])
  const traces=ab.map(s=>{
   const [first,...follow]=s.log.map(l=>l.k)
   const after=move(begin(i,m),first)
   return {start:JSON.stringify(begin(i,m)),first,follow,carry:[after.road,after.cold,after.called][i],effect:s.total}
  })
  assert.ok(judge(...traces).ok)
  const [a,b]=traces
  for(const patch of [{first:a.first},{carry:a.carry},{start:'别的起点'},{follow:[0,1]},{effect:a.effect},{carry:undefined},{follow:[]}]){
    assert.equal(judge(a,{...b,...patch}).ok,false)
  }
  runs.push({condition:c.scenario[m],scores,max,winning,ways})
 }
 const entry=manifest.entries[i]
 assert.equal(entry.name,c.title)
 assert.equal(entry.singleFile,'../routes/'+c.id+'.html')
 assert.deepEqual(entry.defaults,runs[0].scores.map(n=>n+' '+c.unit))
 assert.deepEqual(entry.changed,runs[1].scores.map(n=>n+' '+c.unit))
 const leads=runs.map(r=>Math.sign(r.scores[0]-r.scores[1]))
 assert.equal(leads[0],-leads[1])
 result.push({id:c.id,runs})
}
assert.equal(run(0,0,[1,1,0]).total,8)
assert.equal(run(1,0,[0,0,1]).total,12)
assert.equal(run(2,1,[0,1,0]).total,9)
assert.equal(run(2,1,[0,0,0]).total,2)
assert.equal(linkFor({engine:'__proto__'}),null)
assert.equal(linkFor(null),null)
assert.equal(new Set(engines()).size,25)
assert.equal(engines().length,25)
for(const engine of engines())assert.ok(specs.some(c=>linkFor({engine}).demo===c.id+'.html'))
console.log(JSON.stringify({states,paths,disabled,flips:3,negativeChecks:42,result},null,2))
