import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {start,decide,replay,session,tap,choices,pair,comparisons,free,knows,orders} from './model.mjs'
import {createSearch} from '../verified-search/complete/index.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n')
const json=f=>JSON.parse(read(f))
const sha=f=>createHash('sha256').update(read(f)).digest('hex')
const pins={
  'proof.json':'6b9b91e4d13cdbc7e2686a7b35bb962985162469a0be5c65e904cfb826de3cd0',
  'records.json':'e136c5ae17d3f5f0f86cc4a239f8a75a0d327c4146c1e116e1bd80e0065a2ecb',
  '../roster17/records.json':'2f1557c693ab149f13d87fb3802c7b563922cb534fa3267a4f75622286cd3559',
  '../causal-replay16/records.json':'b809e6d7ee6018fa5ac893110b3f57eacfe2239052af4c8e5d82e1cd7cc0374e',
  '../verified-search/complete/catalog.json':'04dfdcc6f305451c8de5f97c4be71dec37040edc0f0cfca2be071477e5d32ec7',
  '../transfer-controls/records.json':'00ec327dc18753fbe901d3b4014e55284c2ea5322860742fe922c399ba9c9a94',
  '../decision-inputs15/records.json':'d37ac67e38093d7ac321e8c2932788bad940552aa8be4caa97caa2fcffd31d31'
}
for(const [f,value] of Object.entries(pins))assert.equal(sha(f),value,f)
const patch=json('records.json'),proof=json('proof.json'),scan=json('candidates.json')
const prior=['transfer-controls','decision-inputs15','causal-replay16','roster17'].flatMap(d=>json('../'+d+'/records.json').records)
const preview=records=>createSearch({version:1,records}).summary
const seen=new Set(json('../verified-search/complete/catalog.json').entries.concat(prior).map(p=>p.repo.toLowerCase()))
const before=preview(prior),after=preview([...prior,...patch.records])
assert.equal(before.repos,477)
assert.equal(after.repos,479)
assert.equal(before.entries,513)
assert.equal(after.entries,517)
assert.equal(before.fixed,after.fixed)
assert.equal(seen.size,477)
assert.equal(scan.social.admitted,0)
assert.equal(scan.accepted.length,2)
assert.equal(proof.length,2)
const refs=new Set()
for(const [i,p] of proof.entries()){
  assert.ok(!seen.has(p.repo.toLowerCase()))
  seen.add(p.repo.toLowerCase())
  const r=patch.records[i]
  for(const field of ['repo','author','commit','commitUrl','tree','committed','by'])assert.deepEqual(r[field],p[field])
  assert.equal(p.commitUrl,'https://github.com/'+p.repo+'/commit/'+p.commit)
  assert.equal(p.commitUrl,scan.accepted[i].commit)
  assert.match(p.commit,/^[a-f0-9]{40}$/)
  assert.equal(r.license,'MIT')
  assert.ok(r.licenseScope)
  assert.equal(r.licenseProof.path,'LICENSE')
  assert.equal(r.licenseProof.url,scan.accepted[i].license.split('#')[0])
  const material=[r.licenseProof,...r.lessons.flatMap(l=>l.files)]
  assert.equal(material.length,p.files.length)
  for(const l of r.lessons){
    assert.ok(l.principle&&l.boundary&&l.parameter&&l.experiment&&l.risk)
    assert.ok(l.files[0].links.includes(l.url))
    assert.equal(l.blob,l.files[0].blob)
  }
  for(const f of p.files){
    const {links,...saved}=material.find(t=>t.path===f.path)
    assert.deepEqual(saved,f)
    assert.equal(f.url,'https://github.com/'+r.repo+'/blob/'+r.commit+'/'+f.path)
    assert.match(f.blob,/^[a-f0-9]{40}$/)
    assert.match(f.sha256,/^[a-f0-9]{64}$/)
    for(const link of links){
      assert.ok(link.startsWith(f.url+'#L'))
      const [lo,hi]=link.slice(f.url.length+2).split('-L').map(Number)
      assert.ok(lo>=1&&lo<=(hi||lo)&&(hi||lo)<=f.lines)
      refs.add(link)
    }
  }
}
for(const e of scan.unverified)assert.ok(!patch.records.some(r=>e.repo.toLowerCase()===r.repo.toLowerCase()))
assert.ok(seen.has(scan.duplicate[0].repo))
const lab=read('lab.js'),single=read('index.html')
assert.ok(lab.includes(read('model.mjs').replace(/^export /gm,'')))
assert.ok(single.includes(lab))
assert.doesNotMatch(single,/<script\s+src|<iframe|<img\s|\bfetch\(|\bXMLHttpRequest\b|\beval\(|@import\s|url\((?!#(?:dissolve|sky|beam)\))|https?:\/\//i)
assert.equal(read('lab.html').replace("script-src 'self'","script-src 'unsafe-inline'").replace('<script src="lab.js"></script>',()=>'<script>\n'+lab+'</script>'),single)


// 对照上游门槛的局部算术，不解释外来表达式。
const localComparisons=[
  [1,false],[1,true],[2,false],[2,true]
].map(([knowledge,learned])=>knowledge>=2||learned)
assert.deepEqual(localComparisons,[false,true,true,true])
assert.deepEqual([[0,0],[0,1],[1,0],[1,1]].map(([x,y])=>x>=1&&y>=1),[false,false,false,true])
assert.equal([].every(Boolean),true)
assert.ok(!choices(start()).some(m=>m.id==='gate'))
assert.equal(decide(start(),'').ok,false)
// 独立账本，从完整历史推算留电和成本，不使用模型中的状态转换。
function totals(path,base){
  const [p,prep,route,landing]=path
  const lamp=p==='keeper'?1:0
  const stock=base+Number(prep==='charge')
  const fee=route==='gate'?(prep==='read'?1:2):route==='shoal'?3:0
  const used=fee+Number(landing==='beacon')+(landing?lamp:0)
  const energy=stock-used,reserve=landing?0:lamp
  let status='playing',open=[]
  const gap=energy-reserve
  if(landing)status='won'
  else if(route){
    if(prep==='read')open.push('chart')
    if(gap>=1)open.push('beacon')
    if(!open.length)status='lost'
  }else if(prep){
    if(p==='keeper'&&gap>=(prep==='read'?1:2))open.push('gate')
    if(gap>=3)open.push('shoal')
  }else open=p?['read','charge']:['keeper','flowers']
  return {energy,reserve,status,open}
}
function exhaustive(power){
  const stats={power,nodes:0,won:0,lost:0,blocked:0,warned:0,terminal:[]}
  function walk(path){
    const x=session(path,power)
    const {state:s,menu}=x.read()
    const tally=totals(path,power)
    stats.nodes++
    assert.deepEqual(s.history,path)
    assert.equal(s.energy,tally.energy)
    assert.equal(s.reserve,tally.reserve)
    assert.equal(s.status,tally.status)
    assert.ok(free(s)>=0&&s.energy<=5)
    assert.equal(knows(s),path.includes('read'))
    assert.deepEqual(menu.filter(o=>o.ok).map(o=>o.id),tally.open)
    assert.deepEqual(replay(path,power).state,s)
    if(path.length){
      x.undo()
      assert.deepEqual(x.read().state,replay(path.slice(0,-1),power).state)
    }
    x.reset()
    assert.deepEqual(x.read().state,start(power))
    if(s.status!=='playing'){
      stats[s.status]++
      stats.terminal.push([path.join(' '),s.status,s.energy])
      for(const key of orders.flat())assert.equal(decide(s,key).ok,false)
      return
    }
    assert.ok(tally.open.length>0)
    assert.deepEqual(menu.map(o=>o.id),orders[path.length])
    for(let side=0;side<2;side++){
      const c=session(path,power),item=menu[side]
      const res=tap(c,side)
      const ok=tally.open.includes(item.id)
      const after=c.read().state
      assert.equal(res.ok,ok)
      if(!ok){
        stats.blocked++
        assert.ok(res.reason)
        assert.deepEqual(after,s)
        const other=tap(c,1-side)
        assert.equal(other.ok,true)
        continue
      }
      assert.deepEqual(after.history,[...path,item.id])
      if(item.warn)stats.warned++
      assert.equal(!!item.warn,after.status==='lost')
      walk([...path,item.id])
    }
  }
  walk([])
  return stats
}
const trees=[3,4].map(exhaustive)
assert.equal(trees[0].lost,1)
assert.equal(trees[1].lost,0)
const twin=comparisons.map((p,i)=>{
  const variants=[0,1].map(side=>{
    const inputs=[side?{right:true}:{left:true},{},{action:true},{}]
    const boats=pair(i).map(c=>{
      const before=c.read().state
      let result
      for(const keys of inputs)result=c.step(keys)||result
      const {state,menu}=c.read()
      if(!result.ok)assert.deepEqual(state,before)
      return {before,result,after:state,next:menu.filter(m=>m.ok).map(m=>m.id)}
    })
    return {side,inputs,boats}
  })
  return {title:p.title,variants}
})
const [gate,chart,power]=twin.map(t=>t.variants.map(v=>v.boats))
assert.deepEqual(gate.map(r=>r.map(v=>v.result.ok)),[[true,false],[false,true]])
assert.deepEqual(gate[0].map(r=>r.before.energy),[3,3])
assert.deepEqual(chart.map(r=>r.map(v=>v.result.ok)),[[true,false],[true,true]])
for(const k of ['onboard','energy','reserve','route','status','initial'])assert.equal(chart[0][0].before[k],chart[0][1].before[k])
assert.equal(chart[0][1].before.energy,2)
assert.deepEqual(power[1].map(r=>r.result.ok),[true,true])
assert.deepEqual(power[1].map(r=>r.after.status),['playing','lost'])
assert.deepEqual(power[1].map(r=>r.next),[['beacon'],[]])
assert.equal(replay(['keeper','charge','gate','beacon']).state.status,'won')
const held=session()
for(let i=0;i<60;i++)held.step({action:true})
assert.deepEqual(held.read().state.history,['keeper'])
held.step()
held.step({left:true,right:true,action:true})
assert.deepEqual(held.read().state.history,['keeper'])
held.step()
held.step({down:true,action:true})
assert.deepEqual(held.read().state.history,['keeper','charge'])
held.step()
held.step({up:true,action:true})
assert.equal(held.read().state.route,'gate')
const stale=session(['keeper','read'])
const ticket=stale.ticket()
assert.equal(stale.send(ticket).ok,true)
stale.undo()
assert.equal(stale.send(ticket).ok,false)
assert.equal(stale.send(stale.ticket()).ok,true)
const snap=stale.read()
snap.state.history.length=0
assert.equal(stale.read().state.history.length,3)
assert.equal(stale.send({}).ok,false)
assert.throws(()=>session(['flowers','read','gate']))
assert.throws(()=>session([],2))
const sheet=json('fusion.json')
for(const p of sheet.prompts){
  for(const ref of p.evidence)assert.ok(refs.has(ref))
  for(const id of p.cases)assert.ok(sheet.cases.some(x=>x.id===id))
}
for(const row of sheet.cases){
  const frames=sheet.inputFrames[row.slot]
  const example=twin[row.pair].variants[row.slot==='L'?0:1]
  assert.deepEqual(frames,example.inputs)
  for(const [i,key] of ['a','b'].entries()){
    const [n,history,...expected]=row[key]
    const r=session([],n)
    for(const token of history){
      let result
      for(const f of sheet.inputFrames[token])result=r.step(f)||result
      assert.ok(result.ok)
    }
    assert.deepEqual(r.read().state,example.boats[i].before)
    assert.equal(r.read().menu[Number(row.slot==='R')].id,row.action)
    let result
    for(const f of frames)result=r.step(f)||result
    const {state,menu}=r.read()
    assert.deepEqual([result.ok,state.status,state.energy,state.reserve,menu.filter(m=>m.ok).map(m=>m.id)],expected)
  }
}
const report={before,after,sheetCases:sheet.cases.map(c=>c.id),texts:proof.flatMap(p=>p.files).length,lineLinks:refs.size,sourcePins:pins,trees,twin}
const saved=JSON.stringify(report,null,2)+'\n'
if(process.argv.includes('--save'))writeFileSync(new URL('verification.json',import.meta.url),saved)
else assert.ok(read('verification.json')===saved,'复算结果有变化')
console.log(JSON.stringify({before,after,lineLinks:refs.size,trees},null,2))
