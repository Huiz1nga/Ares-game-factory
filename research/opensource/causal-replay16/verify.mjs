import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {compare,run,trace,relocate,act,menu,start,names,setupActions} from './model.mjs'
import {createSearch} from '../verified-search/complete/index.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n')
const json=f=>JSON.parse(read(f))
const sha=f=>createHash('sha256').update(read(f)).digest('hex')
const pins={
  'proof-g.json':'eddf6a64b622f12dc313aac9c83003ac493b3419851b86d9167789dc015bd6d3',
  'proof-h.json':'35e162cd97678a48869cf68ad707d6a23af5b1540bde5ddb4ce38a332ff5d057',
  'proof-a.json':'a40f30945103c38f59c1470e06da61f3e99eb5214c9bc2349ae95accbafbb87d',
  '../verified-search/complete/catalog.json':'04dfdcc6f305451c8de5f97c4be71dec37040edc0f0cfca2be071477e5d32ec7',
  '../transfer-controls/records.json':'00ec327dc18753fbe901d3b4014e55284c2ea5322860742fe922c399ba9c9a94',
  '../decision-inputs15/records.json':'d37ac67e38093d7ac321e8c2932788bad940552aa8be4caa97caa2fcffd31d31'
}
for(const [f,value] of Object.entries(pins))assert.equal(sha(f),value,f)
const sources=['g','h','a'].map(k=>json('proof-'+k+'.json'))
const patch=json('records.json')
const prior=['transfer-controls','decision-inputs15'].flatMap(d=>json('../'+d+'/records.json').records)
const preview=records=>createSearch({version:1,records}).summary
const before=preview(prior),after=preview([...prior,...patch.records])
assert.equal(before.repos,472);assert.equal(after.repos,475)
assert.equal(before.fixed,after.fixed);assert.equal(after.external,10)
const files=sources.flatMap(e=>e.files)
assert.equal(new Set(files.map(f=>f.url)).size,18)
const byKind=Object.fromEntries([...Map.groupBy(files,f=>f.kind)].map(([k,v])=>[k,v.length]))
for(const [i,p] of sources.entries()){
  const r=patch.records[i]
  for(const k of ['repo','commit','commitUrl','by','committed'])assert.deepEqual(p[k],r[k])
  assert.equal(p.commitUrl,'https://github.com/'+p.repo+'/commit/'+p.commit)
  assert.match(p.commit,/^[a-f0-9]{40}$/)
  assert.equal(r.license,i?'MIT':'MIT OR Apache-2.0')
  assert.deepEqual([r.licenseProof,...r.licenseAlternatives],p.files.filter(f=>f.kind==='license'))
  const x=r.lessons[0]
  assert.ok(x.boundary&&x.parameter&&x.risk&&x.experiment)
  assert.equal(x.url,p.files[1].links[0])
  assert.equal(x.blob,p.files[1].blob)
  assert.deepEqual(x.files,p.files.filter(f=>f.kind!=='license'))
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

// 从两次独立的等差数列求和，核对每个接手点的全量轨迹。
const out=[]
for(const boost of [18,19]){
  const cases=[]
  const ref=run(boost)
  function distance(start,n){
    const length=Math.min(boost,Math.max(0,n-start+1))
    return length*(2*boost+1-length)/2
  }
  for(let k=0;k<=60;k++){
    const c=compare(k,boost)
    const held=k>=5&&k<=17||k>=35&&k<=47
    const repeat=held&&k!==17&&k!==47
    assert.equal(c.at.x,distance(5,k)+distance(35,k))
    assert.equal(c.at.down,held)
    assert.equal(c.reference.end,boost*(boost+1))
    assert.equal(c.complete.first,null)
    assert.equal(c.complete.steps,60-k)
    assert.equal(c.guarded.first,null)
    assert.equal(c.guarded.steps,boost===19?60:60-k)
    assert.equal(c.partial.first,held?k:null)
    assert.equal(c.partial.visible,repeat?k+1:null)
    assert.equal(c.partial.pulses,repeat?3:2)
    assert.equal(c.stale.first,boost===19&&k>=5?k:null)
    assert.equal(c.flat.end,0)
    assert.deepEqual(run(boost,undefined,structuredClone(c.at)).frames,ref.frames.slice(k))
    cases.push(c)
  }
  out.push({boost,marks:cases.length,exact:cases.filter(c=>c.complete.first===null).length,
    latchMismatch:cases.filter(c=>c.partial.first!==null).length,
    visibleMismatch:cases.filter(c=>c.partial.visible!==null).length,
    staleMismatch:cases.filter(c=>c.stale.first!==null).length,
    guardedExact:cases.filter(c=>c.guarded.first===null).length,
    sample:cases[10],edgeCase:cases[17]})
}
assert.equal(compare(10).partial.end,435)
assert.equal(compare(17).partial.end,342)
assert.equal(compare(10,19).stale.end,361)
assert.equal(compare(10,19).guarded.arrived,false)
assert.throws(()=>compare(61));assert.throws(()=>run(19,[[4,false],[1,true]]))

const paths=[[]]
let endings=0,rejections=0
const menuSet=new Map()
const revenue=new Set()
for(const path of paths){
  const current=trace(path),s=current.state
  const p=path.find(k=>k==='fruit'||k==='book')
  const ordered=path.includes('weigh')&&path.indexOf('weigh')<path.indexOf('meet')
  const expected=p?[p==='fruit'?'sendFruit':'sendBook']:[...(ordered?['pair']:[]),'sendFruit','sendBook']
  assert.deepEqual(current.options,expected)
  assert.deepEqual(menu(JSON.parse(JSON.stringify(s))),expected)
  menuSet.set(expected.join('/'),expected)
  for(const key of Object.keys(names)){
    const res=act(s,key)
    if(!res.ok){assert.deepEqual(res.state,s);rejections++;continue}
    if(setupActions.includes(key)){
      assert.ok(path.length<3)
      paths.push([...path,key])
    }else{
      assert.ok(expected.includes(key))
      assert.equal(res.state.clients,key==='pair'?2:1)
      assert.equal(res.state.coins,p?7:key==='pair'?6:4)
      assert.deepEqual(menu(res.state),[])
      for(const repeat of Object.keys(names))assert.deepEqual(act(res.state,repeat).state,res.state)
      revenue.add(res.state.coins)
      endings++
    }
  }
}
assert.deepEqual([...revenue].sort(),[4,6,7])
const menus=[...menuSet.values()]
let cross=0,slotMismatch=0,wrongChoice=0,emptyIndex=0,equalCountChanged=0,vanished=0
for(const a of menus)for(const b of menus)for(let i=0;i<a.length;i++){
  const check=relocate(a,b,i)
  cross++
  if(check.bySeat!==a[i])slotMismatch++
  if(check.bySeat===null)emptyIndex++
  else if(check.bySeat!==a[i])wrongChoice++
  if(check.sameLength&&check.bySeat!==a[i])equalCountChanged++
  if(check.byId===null)vanished++
  assert.equal(check.byId,b.includes(a[i])?a[i]:null)
}
assert.deepEqual([cross,slotMismatch,wrongChoice,emptyIndex,equalCountChanged,vanished],[28,19,12,7,2,9])
assert.deepEqual(trace(['weigh','meet']).options,['pair','sendFruit','sendBook'])
assert.deepEqual(trace(['meet','weigh']).options,['sendFruit','sendBook'])
assert.deepEqual(trace(['fruit','weigh','meet']).options,['sendFruit'])
assert.equal(trace(['weigh','meet','fruit','pair']).state.shipped,null)
assert.equal(trace(['meet','weigh','meet']).state.permit,false)
assert.deepEqual(relocate(['sendFruit'],['sendBook']),{sameLength:true,expected:'sendFruit',bySeat:'sendBook',byId:null})
assert.equal(relocate(['sendFruit','sendBook'],['pair','sendFruit','sendBook']).byId,'sendFruit')
assert.deepEqual(trace([]).state,start())
const report={before,after,byKind,links:files.flatMap(f=>f.links).length,boat:out,story:{legalPrefixes:paths.length,endings,rejections,menus,cross,slotMismatch,wrongChoice,emptyIndex,equalCountChanged,vanished},
  digest:Object.fromEntries(['records.json','model.mjs','lab.html','lab.js','offline.html'].map(f=>[f,sha(f)]))}
const body=JSON.stringify(report,null,2)+'\n'
if(process.argv.includes('--save'))writeFileSync(new URL('verification.json',import.meta.url),body)
else assert.ok(body===read('verification.json'),'快照发生变化')
console.log('OK',report.after.repos,report.byKind,report.links,out.map(({sample,edgeCase,...summary})=>summary),report.story)
