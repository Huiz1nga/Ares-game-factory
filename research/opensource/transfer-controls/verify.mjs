import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {goal,rate,modes,radius,arrival,pose,sampled} from './model.mjs'
import {createSearch} from '../verified-search/complete/index.mjs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const sha=name=>createHash('sha256').update(read(name)).digest('hex')
assert.equal(sha('proof.json'),'888099fe549b86966f3e929c28252f9b9efc0cc69d72298f51d37822a8b74cc1')
assert.equal(sha('../verified-search/complete/catalog.json'),'04dfdcc6f305451c8de5f97c4be71dec37040edc0f0cfca2be071477e5d32ec7')
const proofs=Object.values(JSON.parse(read('proof.json')))
const patch=JSON.parse(read('records.json'))
const files=proofs.flatMap(p=>p.files)
assert.equal(files.length,18)
assert.equal(new Set(files.map(f=>f.url)).size,18)
const byKind=Object.fromEntries([...Map.groupBy(files,f=>f.kind)].map(([k,v])=>[k,v.length]))
assert.deepEqual(byKind,{license:4,source:11,example:1,guide:1,data:1})
const before=createSearch(),after=createSearch(patch)
assert.equal(before.summary.repos,465)
assert.equal(after.summary.repos,469)
assert.equal(after.summary.external,4)
assert.equal(after.summary.fixed,before.summary.fixed)
assert.equal(after.search({status:'external'}).summary.entries,4)
assert.equal(after.search({licenseStatus:'reported'}).summary.repos,4)
assert.deepEqual(createSearch({version:1,records:[...patch.records,...patch.records]}).summary,after.summary)
assert.equal(new Set(patch.records.map(r=>r.repo.toLowerCase())).size,4)
for(const [i,r] of patch.records.entries()){
  const p=proofs[i]
  assert.equal(r.commitUrl,'https://github.com/'+r.repo+'/commit/'+r.commit)
  assert.match(r.commit,/^[a-f0-9]{40}$/)
  for(const k of ['repo','commit','commitUrl','by','committed'])assert.deepEqual(p[k],r[k])
  assert.equal(r.license,r.engine==='Unity'?'Unity Companion License':'MIT')
  assert.ok(r.author&&r.licenseScope)
  const x=r.lessons[0]
  assert.ok(x.units&&x.risk&&x.use&&x.experiment&&x.parameter)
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
const lab=read('lab.html')
assert.ok(lab.includes(read('model.mjs').replace(/^export /gm,'')))
assert.doesNotMatch(lab,/<script\s+src|<iframe|<img\s|\bfetch\(|\bXMLHttpRequest\b|\beval\(|@import\s|url\(|https?:\/\//i)
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b)
assert.deepEqual([goal,radius,rate],[18,0.4,6])
// 独立小步积分，用第一帧越过松手线的时刻决定松手，并分割起步和停下的末帧。
function integrate(lead,cap,hz){
  let x=0,v=0,brake=false
  for(let tick=0;tick<hz*10;tick++){
    if(x>=goal-lead-1e-9)brake=true
    const a=brake?-rate:rate
    const t=Math.min(1/hz,(brake?v:cap-v)/rate)
    x+=v/hz+a*t*(1/hz-t/2)
    v+=a*t
    if(brake&&v<1e-9)return x
  }
  throw Error('未停下')
}
const tests=[],hzs=[30,60,120]
for(const {cap,label} of modes)for(let i=0;i<=24;i++){
  const r=arrival(i/4,cap)
  eq(pose(r,0).position,0)
  eq(pose(r,r.releaseTime).speed,cap)
  eq(pose(r,r.releaseTime).position,r.release)
  eq(pose(r,r.stopTime).speed,0)
  eq(pose(r,r.stopTime).position,r.stop)
  let last=-1
  for(let tick=0;tick<=r.stopTime*120;tick++){
    const now=pose(r,tick/120)
    assert.ok(now.position>=last-1e-8&&now.speed>=0&&now.speed<=cap+1e-8)
    last=now.position
  }
  const frequencies=hzs.map(hz=>{
    const sample=sampled(r,hz)
    eq(integrate(r.lead,cap,hz),sample.stop)
    assert.ok(sample.delay<1/hz+1e-10&&sample.stop>=r.stop-1e-8)
    return {...sample,stop:+sample.stop.toFixed(4),delay:+sample.delay.toFixed(6)}
  })
  tests.push({label,lead:r.lead,status:r.status,stop:r.stop,seconds:+r.stopTime.toFixed(4),frequencies})
}
const valid=tests.filter(t=>t.status==='停准')
const hitLeads=modes.map(m=>valid.filter(t=>m.label===t.label).map(t=>t.lead))
assert.deepEqual(hitLeads,[[.5,.75,1],[2.75,3,3.25]])
const changed=tests.filter(t=>t.frequencies.some(f=>f.hit!==(t.status==='停准')))
assert.equal(changed.length,1)
assert.equal(changed[0].lead,3.5)
assert.deepEqual(changed[0].frequencies.map(r=>r.hit),[true,false,false])
assert.throws(()=>arrival(NaN,3));assert.throws(()=>arrival(-1,6));assert.throws(()=>arrival(1,0))
const report={baseline:before.summary,preview:after.summary,byKind,locations:files.flatMap(f=>f.links).length,controls:25,
  continuous:tests.length,sampled:tests.length*hzs.length,hitLeads,changed,
  hashes:Object.fromEntries(['proof.json','records.json','model.mjs','lab.html'].map(name=>[name,sha(name)])),tests}
const out=JSON.stringify(report,null,2)+'\n'
if(process.argv.includes('--save'))writeFileSync(new URL('verification.json',import.meta.url),out)
else assert.ok(read('verification.json')===out,'测试快照变化')
console.log('OK',report.preview.repos,'repos',files.length,'texts',report.locations,'locations',report.continuous,'continuous',report.sampled,'sampled',changed.length,'difference')
