import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {base,version,sample,compare,cases,trace} from './examples.mjs'
import {mapRun} from './map.mjs'
const local=f=>new URL(f,import.meta.url)
const read=f=>readFileSync(local(f),'utf8').replaceAll('\r\n','\n')
const json=f=>JSON.parse(read(f))
const hash=f=>createHash('sha256').update(read(f)).digest('hex')
const build=process.argv.length===3&&process.argv[2]==='--build'
function check(f,x){
  if(build)writeFileSync(local(f),x)
  assert.ok(read(f)===x,'复算差异 '+f)
}
const prior=['transfer-controls','decision-inputs15','causal-replay16','roster17','choices18','decision19','relay20','cut21'].flatMap(d=>json('../'+d+'/records.json').records)
const old=json('../verified-search/complete/catalog.json').entries.concat(prior)
const seen=new Set(old.map(x=>x.repo.toLowerCase()))
const before=seen.size
const proof=json('proof.json'),records=json('records.json').records,sources=json('sources.json')
assert.equal(before,487);assert.equal(proof.length,3);assert.equal(records.length,3)
const refs=new Set(),newRepos=[]
for(const [i,p] of proof.entries()){
  const r=records[i]
  const {files,...header}=p
  for(const [k,v] of Object.entries(header))assert.deepEqual(r[k],v)
  assert.match(p.commit,/^[0-9a-f]{40}$/)
  assert.equal(p.commitUrl,'https://github.com/'+p.repo+'/commit/'+p.commit)
  assert.equal(r.license,i===1?'BSD-2-Clause':'MIT')
  assert.equal(r.licenseProof.path,files[0].path)
  assert.ok(!seen.has(r.repo.toLowerCase()))
  newRepos.push(r.repo)
  seen.add(r.repo.toLowerCase())
  const all=[r.licenseProof,...r.evidence,...r.lessons.flatMap(l=>l.files)]
  assert.equal(new Set(all.map(f=>f.path)).size,files.length)
  for(const {links,...f} of all){
    assert.deepEqual(f,files.find(x=>x.path===f.path))
    assert.match(f.sha256,/^[a-f0-9]{64}$/)
    assert.match(f.blob,/^[a-f0-9]{40}$/)
    assert.equal(f.url,'https://github.com/'+r.repo+'/blob/'+r.commit+'/'+encodeURI(f.path))
    for(const u of links){
      assert.ok(u.startsWith(f.url+'#L'))
      const [a,b=a]=u.slice(f.url.length+2).split('-L').map(Number)
      assert.ok(1<=a&&a<=b&&b<=f.lines)
      refs.add(u)
    }
  }
  for(const l of r.lessons){
    assert.equal(l.files[0].links[0],l.url)
    assert.ok(l.principle&&l.parameter&&l.risk&&l.boundary&&l.experiment)
  }
}
assert.equal(seen.size,490);assert.equal(sources.social.accepted,0)
assert.equal(sources.official.length,3)
const sourceStats={before,newRepos,after:seen.size,texts:proof.reduce((a,r)=>a+r.files.length,0),locations:refs.size,x:0}
const engine='../../../production/forge/dispatch/index.mjs'
assert.equal(hash(engine),version,'组件已更改，需要重新核对')
const rows=cases()
const onTime=rows.filter(x=>x.onTime[0]!==x.onTime[1])
const late=rows.filter(x=>x.late[0]!==x.late[1])
assert.equal(onTime.length,54)
assert.equal(late.length,0)
assert.ok(rows.every(r=>r.difference.payoff===r.due&&r.lateDifference.payoff===null))
const examples={}
for(const [k,seed,queued] of [['two',4,false],['one',1,false],['queue',4,true]]){
  const s=sample({...base,seed},{queued})
  examples[k]={trace:trace(s),first:s.first,onTime:compare(s),late:compare(s,s.latest+1),stopped:compare(s,s.at,s.due-1)}
  assert.equal(examples[k].stopped.verdict,'incomplete')
}
const pair=sample()
pair.frames[pair.at-1]|=16
examples.onlyLast=compare(pair,pair.first)
assert.equal(examples.onlyLast.end.a.status,'won')
assert.equal(examples.onlyLast.end.b.status,'lost')
const runs=[4,1].map(mapRun)
const sums=[0,0,0,0]
for(const r of runs){
  assert.equal(r.points.length,r.trace.length)
  assert.equal(r.totals.incomplete,0)
  const span=r.intervals.flatMap(x=>Array(x.end-x.start+1).fill(x.label))
  assert.ok(span.length===r.points.length)
  for(const [i,p] of r.points.entries()){
    const result=p[12]!==Number(r.need===1)?'reversed':p[9]?'same-outcome':'same-payoff'
    assert.equal(result,span[i])
    assert.ok(p[12]===0||p[12]===1)
    sums[result==='reversed'?0:result==='same-outcome'?1:2]++
    sums[3]++
  }
}
assert.deepEqual(sums,[829,391,1250,2470])
const counts={reversed:sums[0],earlierOnly:sums[1],noPayoffDifference:sums[2],ticks:sums[3],
   boundary:rows.length,improved:onTime.filter(x=>x.onTime[1]==='won').length,worse:onTime.filter(x=>x.onTime[1]==='lost').length,lateReversals:late.length}
const page=read('shell.in').replace('/*DATA*/',()=>JSON.stringify(runs).replaceAll('<','\\u003c'))
assert.doesNotMatch(page,/\b(?:src|href)\s*=|https?:|\bfetch\s*\(/i)
check('index.html',page)
const names=[engine,'edge.py','index.mjs','examples.mjs','index.test.mjs','map.mjs','try.mjs','verify.mjs','source.py','records.json','proof.json','sources.json','shell.in','index.html']
const hashes=Object.fromEntries(names.map(k=>[k,hash(k)]))
const data={sourceStats,counts,hashes,runs:runs.map(({points,...summary})=>summary),examples,rows}
check('verification.json',JSON.stringify(data,null,2)+'\n')
console.log(JSON.stringify({sourceStats,counts},null,2))
