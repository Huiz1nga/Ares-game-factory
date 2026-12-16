import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {experiments,stations,gateAt,replay} from './model.mjs'
import {createSearch} from '../verified-search/complete/index.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const sha=name=>createHash('sha256').update(read(name)).digest('hex')
const json=name=>JSON.parse(read(name))
assert.equal(sha('proof.json'),'50b84e93f3ee802c0f9b2bed52ba4c30199e9ab5721bdd59af95b06725fe7a94')
assert.equal(sha('../verified-search/complete/catalog.json'),'04dfdcc6f305451c8de5f97c4be71dec37040edc0f0cfca2be071477e5d32ec7')
assert.equal(sha('../transfer-controls/records.json'),'00ec327dc18753fbe901d3b4014e55284c2ea5322860742fe922c399ba9c9a94')
const prior=json('../transfer-controls/records.json'),patch=json('records.json')
const proofs=Object.values(json('proof.json')),files=proofs.flatMap(p=>p.files)
assert.equal(files.length,12)
assert.equal(new Set(files.map(f=>f.url)).size,12)
const byKind=Object.fromEntries([...Map.groupBy(files,f=>f.kind)].map(([k,v])=>[k,v.length]))
assert.deepEqual(byKind,{license:3,source:9})
const before=createSearch(prior),after=createSearch({version:1,records:[...prior.records,...patch.records]})
assert.equal(before.summary.repos,469)
assert.equal(after.summary.repos,472)
assert.equal(after.summary.external,7)
assert.equal(after.summary.fixed,before.summary.fixed)
assert.equal(new Set(patch.records.map(r=>r.repo.toLowerCase())).size,3)
for(const [i,r] of patch.records.entries()){
  const p=proofs[i]
  assert.equal(r.commitUrl,'https://github.com/'+r.repo+'/commit/'+r.commit)
  assert.match(r.commit,/^[a-f0-9]{40}$/)
  for(const k of ['repo','commit','commitUrl','by','committed'])assert.deepEqual(p[k],r[k])
  assert.ok(r.by.includes(r.repo.split('/')[0]))
  assert.equal(r.license,'MIT')
  assert.ok(r.author&&r.licenseScope)
  const x=r.lessons[0]
  assert.ok(x.derived&&x.risk&&x.experiment&&x.parameter)
  assert.equal(x.url,p.files[1].links[0])
  assert.equal(x.blob,p.files[1].blob)
  assert.deepEqual([r.licenseProof,...x.files],p.files)
  for(const f of p.files){
    assert.equal(f.url,'https://github.com/'+r.repo+'/blob/'+r.commit+'/'+f.path)
    assert.equal(f.http,200)
    assert.match(f.blob,/^[a-f0-9]{40}$/)
    assert.match(f.sha256,/^[a-f0-9]{64}$/)
    for(const link of f.links){
      assert.ok(link.startsWith(f.url+'#L'))
      const [lo,hi]=link.slice(f.url.length+2).split('-L').map(Number)
      assert.ok(lo>=1&&lo<=(hi||lo)&&(hi||lo)<=f.lines)
    }
  }
}
const lab=read('lab.js'),single=read('offline.html')
assert.ok(lab.includes(read('model.mjs').replace(/^export /gm,'')))
assert.ok(single.includes(lab))
assert.doesNotMatch(single,/<script\s+src|<iframe|<img\s|\bfetch\(|\bXMLHttpRequest\b|\beval\(|@import\s|url\(|https?:\/\//i)
assert.equal(read('lab.html').replace("script-src 'self'","script-src 'unsafe-inline'").replace('<script src="lab.js"></script>',()=>'<script>\n'+lab+'</script>'),single)
function paths(key,depth){
  let p=[[]]
  for(let i=0;i<depth;i++)p=p.flatMap(t=>Object.keys(experiments[key].actions).map(k=>[...t,k]))
  return p
}
const stockRoutes=[[],[]]
let stockPaths=0,refusals=0
for(const path of paths('stock',5)){
  stockPaths++
  const end=replay('stock',path)
  for(let side=0;side<2;side++){
    const row=end[side]
    let count=0,money=5
    for(let pos=0;pos<5;pos++){
      const op=path[pos],prefix=path.slice(0,pos+1)
      const current=replay('stock',prefix)[side].state
      const prev=replay('stock',prefix.slice(0,-1))[side].state
      if(row.log[pos].ok){
        if(op==='buy'){count++;money-=side+2}
        else if(op==='small'){count--;money+=4}
        else {count-=2;money+=prev.small?7:9}
      }else{
        assert.deepEqual(current,prev)
        refusals++
      }
      assert.ok(count>=0&&count<=2&&money>=0)
      assert.deepEqual([current.units,current.coins],[count,money])
    }
    if(row.won)stockRoutes[side].push({path,coins:row.state.coins})
  }
}
assert.deepEqual(stockRoutes.map(a=>a.length),[3,1])
const large=experiments.stock.demos[0][1],small=experiments.stock.demos[1][1]
assert.deepEqual(replay('stock',large).map(r=>[r.won,r.state.coins]),[[true,12],[false,6]])
assert.deepEqual(replay('stock',small).map(r=>[r.won,r.state.coins]),[[true,10],[true,7]])
assert.deepEqual(replay('stock',[...large,'buy','buy','large']).map(r=>[r.won,r.state.coins]),[[true,12],[true,7]])
assert.deepEqual(Object.keys(stations).filter(k=>stations[k].join('')==='蓝晚'),['bay'])
let proofPaths=0,strict=0,guess=0,retry=0
for(const path of paths('proof',4)){
  proofPaths++
  const [a,b]=replay('proof',path)
  assert.equal(a.won,path.includes('bay'))
  const hasSolution=path.some((k,i)=>k==='bay'&&['seal','ticket'].every(x=>path.slice(0,i).includes(x)))
  assert.equal(b.won,hasSolution)
  strict+=Number(b.won);guess+=Number(a.won)
  if(b.won&&b.log.some(x=>!x.ok&&!x.locked&&Object.hasOwn(stations,x.input)))retry++
  for(let i=0;i<path.length;i++){
    if(!b.log[i].ok)assert.deepEqual(replay('proof',path.slice(0,i))[1].state,replay('proof',path.slice(0,i+1))[1].state)
  }
}
const correction=['seal','ticket','bridge','bay']
assert.ok(replay('proof',correction).every(r=>r.won))
assert.ok(!replay('proof',['seal','seal','bay'])[1].won)
assert.ok(!replay('proof',['bay','seal','ticket'])[1].won)
assert.ok(replay('proof',['bay','seal','ticket','bay'])[1].won)
const winners=[[],[]],partition={both:0,timeOnly:0,spaceOnly:0,neither:0}
for(let t=-180;t<=180;t++){
  const [a,b]=replay('gate',[t])
  const isTime=t>=-90&&t<=90,isPosition=t>=60&&t<=180
  assert.equal(a.won,isTime)
  assert.equal(b.won,isTime&&isPosition)
  assert.equal(b.state.space,isPosition)
  assert.equal(b.state.passBoth,b.won)
  partition[isTime?(isPosition?'both':'timeOnly'):(isPosition?'spaceOnly':'neither')]++
  if(a.won)winners[0].push(t)
  if(b.won)winners[1].push(t)
}
assert.deepEqual(winners.map(a=>[a[0],a.at(-1),a.length]),[[-90,90,181],[60,90,31]])
assert.deepEqual(replay('gate',[0,60,120])[1].log.map(r=>r.ok),[false,true,false])
assert.throws(()=>gateAt(1.5));assert.throws(()=>gateAt(181));assert.throws(()=>replay('stock',['bonus']))
const results={
  baseline:before.summary,preview:after.summary,byKind,links:files.flatMap(f=>f.links).length,
  stock:{stockPaths,stockRoutes,unchangedRefusals:refusals},
  proof:{proofPaths,aAccepted:guess,bAccepted:strict,bAcceptedAfterStationRefusal:retry,correction},
  gate:{cases:361,partition,examples:[-91,-90,0,59,60,90,91,120].map(gateAt)},
  hashes:Object.fromEntries(['proof.json','records.json','model.mjs','lab.html','lab.js','offline.html'].map(name=>[name,sha(name)]))
}
const out=JSON.stringify(results,null,2)+'\n'
if(process.argv.includes('--save'))writeFileSync(new URL('verification.json',import.meta.url),out)
else assert.ok(read('verification.json')===out,'检查快照有变化')
console.log('OK',JSON.stringify({...results,hashes:undefined}))
