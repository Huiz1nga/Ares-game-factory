import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {createScene as workshop} from '../../../production/forge/workshop/index.mjs'
import {createScene as traverse} from '../../../production/forge/traverse/index.mjs'
import {createScene as survive} from '../../../production/forge/survive/index.mjs'
import {compare,record,configOf,pack,unpack} from './index.mjs'
import {sample,runCases} from './cases.mjs'
const get=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(get(name),'utf8')
const hash=text=>createHash('sha256').update(text).digest('hex')
const factory={workshop,traverse,survive}
const data=runCases()
assert.deepEqual(data,JSON.parse(read('examples.json')))
const results=Object.fromEntries(data.map(d=>[d.id,d.result]))
const cli=spawnSync(process.execPath,['run.mjs'],{cwd:get('.'),input:read('request.json'),encoding:'utf8'})
assert.equal(cli.status,0,cli.stderr)
assert.deepEqual(JSON.parse(cli.stdout),results.shift)
const traces=[]
// 直接读公开组件，独立拆段、解码并用累计量判定玩家选择，避免拿结果和自身比较。
function check(c,r,label){
  const a=factory[c.engine](c),hash=createHash('sha256')
  let p=a.snapshot(),tick=0,events=[]
  assert.equal(p.status,'playing');assert.equal(p.score,0)
  hash.update(JSON.stringify(p))
  for(const [m,n] of r.tape){
    for(let j=0;j<n;j++){
      assert.equal(p.status,'playing')
      a.step(1/60,{left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
      const s=a.snapshot()
      hash.update(JSON.stringify(s))
      tick++
      let choice
      if(c.engine==='workshop'){
        if(s.level>p.level)choice='升级'+s.level
        if(s.rejected>p.rejected)choice='拒单'
        if(s.shipped>p.shipped)choice=c.pattern==='switch'?(s.revenue-p.revenue===7+2*s.level?'高价':'低价'):(s.shipped-p.shipped===1?'小单':'大单')
      }
      if(c.engine==='traverse'&&s.score!==p.score){
        assert.ok(['near','spring'].includes(s.branches.at(s.score-1)))
        choice=(s.branches.at(s.score-1)==='near'?'近路':'泉路')+(s.springs.at(s.score-1)?'补给':'未补')
      }
      if(c.engine==='survive'&&s.score!==p.score)choice=s.wind!==p.wind?'提速':'护盾'
      if(choice)events.push({tick,decision:choice,score:s.score})
      p=s
    }
  }
  assert.deepEqual(events,r.events)
  assert.deepEqual(events.map(x=>x.decision),r.choices)
  assert.deepEqual([p.status,p.score,p.target,tick],[r.status,r.score,r.target,r.ticks])
  traces.push({label,status:p.status,score:p.score,tick,digest:hash.digest('hex')})
}
for(const [id,r] of Object.entries(results)){
  const {before,after,base,old,search}=r
  assert.deepEqual(Object.keys(before).filter(k=>before[k]!==after[k]),Object.keys(r.change))
  assert.equal(before.seed,after.seed)
  check(before,base,id+'/base')
  if(!old){assert.equal(base.status,'playing');assert.equal(search,null);continue}
  assert.equal(base.status,'won');assert.equal(old.won,old.status==='won')
  assert.deepEqual(unpack(old.tape),unpack(base.tape).slice(0,old.ticks))
  if(old.ticks<base.ticks)assert.notEqual(old.status,'playing')
  check(after,old,id+'/old')
  assert.equal(search.used,search.trials.length)
  assert.ok(search.used<=r.budget)
  for(const group of ['kept','other']){
    const candidate=search[group]
    if(!candidate)continue
    check(after,candidate,id+'/'+group)
    assert.equal(candidate.status,'won')
    const original=unpack(base.tape)
    assert.ok(unpack(candidate.tape).some((v,i)=>v!==(original[i]??0)))
    assert.equal(JSON.stringify(base.choices)===JSON.stringify(candidate.choices),group==='kept')
  }
}
const {shift,held,four,five,orchard,path,growth,light,short}=results
assert.deepEqual(data.map(d=>d.result.status),['original-changed','original-kept','unknown-budget','alternative-won','alternative-won','alternative-won','alternative-won','original-kept','baseline-unproven'])
const keys=unpack(shift.base.tape),other=unpack(held.base.tape)
assert.equal(keys.length,other.length)
assert.deepEqual(keys.map((v,i)=>[i+1,v,other[i]]).filter(([,a,b])=>a!==b),[[42,0,16]])
assert.deepEqual(shift.old.firstChoiceDifference.after,{tick:47,decision:'升级1',score:1})
assert.equal(held.old.firstChoiceDifference,null)
assert.deepEqual([shift.base.end[3],shift.old.end[3],shift.base.end[4],shift.old.end[4]],[0,1,27,29])
assert.deepEqual(four.base,five.base);assert.deepEqual(four.old,five.old)
assert.deepEqual(four.search.trials,five.search.trials.slice(0,4))
assert.deepEqual(four.search.trials.map(t=>t.score),[3,2,3,4])
assert.equal(four.search.status,'unknown-budget');assert.equal(five.search.kept.ticks,987)
assert.equal(five.search.variation,'unknown-budget')
assert.deepEqual([orchard.old.status,path.old.status,growth.old.status],['playing','lost','playing'])
assert.equal(short.old,null)
assert.equal(light.old.firstMetricDifference,null)
assert.equal(light.search.kept,null)
const zero=compare(four.before,four.change,{tape:four.base.tape,budget:0})
assert.equal(zero.status,'unknown-budget');assert.equal(zero.search.used,0)
const tiny=compare(four.before,four.change,{tape:four.base.tape,budget:16,horizon:1})
assert.equal(tiny.search.cutShort,16);assert.equal(tiny.search.status,'unknown-budget')
const longer=compare({...held.before,target:3},{target:5},{budget:16})
assert.equal(longer.search.preserve,'unknown-strategies')
assert.equal(longer.search.variation,'found')
const c=shift.before
assert.equal(compare(c,shift.change,{horizon:1}).status,'baseline-unproven')
assert.deepEqual(configOf({version:1,applied:{...c,look:'visual',tempo:2,grade:1}}),c)
assert.deepEqual(configOf({config:c}),c)
assert.deepEqual(pack([0,0,31,1,1]),[[0,2],[31,1],[1,2]])
assert.deepEqual(unpack(pack(keys)),keys)
const invalid=[
  ()=>configOf({version:2,applied:c}),()=>configOf({version:1,ids:[]}),
  ()=>configOf({...c,challenge:'decision'}),()=>configOf({...c,engine:'other'}),
  ()=>configOf({...c,seed:0}),()=>configOf({...c,unknown:true}),
  ()=>compare(c,{}),()=>compare(c,{feel:c.feel}),()=>compare(c,{engine:'survive'}),
  ()=>compare(c,{seed:7}),()=>compare(c,{feel:'flow',target:3}),
  ()=>compare(c,{target:4}),()=>compare(c,{pattern:'other'}),
  ()=>compare(c,{target:3},{budget:-1}),()=>compare(c,{target:3},{budget:17}),
  ()=>record(c,{option:16}),()=>record(c,{horizon:7201}),
  ()=>unpack([[0,0]]),()=>unpack([[1,1],[0,7200]]),()=>unpack([[32,1]]),()=>pack([7.5])]
for(const fn of invalid)assert.throws(fn,TypeError)
const grid=[]
for(const engine of Object.keys(factory))for(const pattern of ['pulse','sweep','switch']){
  const before={engine,world:'ink',feel:'flow',pattern,difficulty:'normal',seed:19,target:3}
  const r=compare(before,{world:'neon'},{budget:0})
  assert.equal(r.status,'original-kept');assert.equal(r.search.status,'unknown-budget')
  assert.deepEqual(r.old.choices,r.base.choices)
  assert.equal(r.old.firstMetricDifference,null)
  grid.push({engine,pattern,ticks:r.base.ticks,choices:r.old.choices})
}
const checks={
  node:process.version,
  hashes:Object.fromEntries([...Object.keys(factory).map(e=>'../../../production/forge/'+e+'/index.mjs'),'index.mjs','pilot.mjs','cases.mjs','examples.json','index.html'].map(f=>[f,hash(read(f).replaceAll('\r\n','\n'))])),
  syntheticOnly:true,dt:'1/60',examples:data.length,invalidRejected:invalid.length,grid,
  independentReplays:traces.length,traces
}
const dst=get('verification.json')
if(process.argv.includes('--save'))writeFileSync(dst,JSON.stringify(checks,null,2)+'\n')
else{
  const prior=JSON.parse(read('verification.json'))
  assert.deepEqual({...checks,node:prior.node},prior,'复算摘要不一致，请复查组件版本、Node 版本和输入')
}
console.log('独立录入逐帧复算通过',traces.length,'条，地域对照',grid.length,'组，拒绝异常输入',invalid.length,'组')
