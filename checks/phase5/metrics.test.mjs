import test from 'node:test'
import assert from 'node:assert/strict'
import {archive,blind,digest,distribution,measure,opts,readJSON} from './common.mjs'
import {checkTriple,scenario} from './compose.mjs'
import {axes,clusters,matrix} from './runtime.mjs'
import {simulate} from './probe.mjs'

test('八种掩码计数与逐组三个不同编号、逐种分工枚举相同',()=>{
  const ids=[0,0,1,2,3,4,5,6,7,7,7].map((mask,n)=>({mask,n}))
  const pools=[1,2,4].map(bit=>new Set(ids.filter(x=>x.mask&bit)))
  const measured=measure(ids,pools)
  let fixed=0,flexible=0,all=0
  const ways=Array(7).fill(0)
  for(const a of ids)for(const b of ids)for(const c of ids){
    if(new Set([a,b,c]).size<3)continue
    all++
    if(a.mask&1&&b.mask&2&&c.mask&4)fixed++
    const trio=[a,b,c]
    let choices=0
    for(const x of trio)for(const y of trio)for(const z of trio)
      if(x!==y&&y!==z&&x!==z&&(x.mask&1)&&(y.mask&2)&&(z.mask&4))choices++
    if(choices)flexible++
    ways[choices]++
  }
  assert.deepEqual([measured.total,measured.fixed,measured.flexible,measured.ways],[all,fixed,flexible,ways])
  assert.equal(measure([1,2,3],[new Set([1]),new Set([1]),new Set([2,3])]).flexible,0)
})

test('固定抽号的两种抽样范围、首题与失败位置均保留',()=>{
  const b=blind(),f=archive()
  assert.deepEqual(b.first.ids,['steam-1222730','steam-206440','steam-562010'])
  assert.deepEqual(f.first.ids,['SKY','phase4c-journey','steam-410340'])
  for(const frame of [b,f]){
    assert.equal(frame.rows.length,100)
    assert(frame.rows.every(x=>new Set(x.ids).size===3))
    assert.deepEqual(frame.rows[0],frame.first)
  }
  const old=readJSON('old-1000.json')
  assert.equal(old.summary.sequenceHash,digest(old.rows))
  assert.equal(old.rows.length,1000)
  assert.equal(old.summary.rule.unique,6)
  assert.equal(old.summary.filters.fixed,62371056)
  assert.equal(old.summary.filters.unorderedFlexible,56534166)
  assert.equal(distribution(['A','A','B','A']).pairPercent,50)
  assert.equal(distribution([]).pairPercent,null)
})
test('拒绝悄悄调换、未授权字段、改写档案及同组漂移',()=>{
  const rows=[{id:'a',engine:'drive',pattern:'sweep'},{id:'b',world:'neon'},{id:'c',feel:'snap'}]
  const fake=()=>({status:'ready',config:{engine:'drive',pattern:'sweep',world:'neon',feel:'snap',...opts},gaps:[],contributions:['a','b','c']})
  assert.throws(()=>checkTriple(fake,[rows[1],rows[0],rows[2]]))
  assert.throws(()=>checkTriple(()=>{const a=fake();a.config.title='同题';return a},rows))
  assert.throws(()=>checkTriple(x=>{x[0].id='rewrite';return fake()},rows))
  let i=0
  assert.throws(()=>checkTriple(()=>({...fake(),serial:i++}),rows))
  assert.equal(rows[0].id,'a')
})
test('只换种子、标题、文案、颜色、隐形绘制指令均不能新增类别',()=>{
  const config={engine:'drive',world:'ink',feel:'weight',pattern:'pulse',...opts}
  assert.equal(scenario(config),scenario({...config,seed:9000,target:7,title:'换名'}))
  const rows=['a','b','c','d','e'].map(key=>({key,status:'ready'}))
  const a={motion:'m',response:'r',layout:'l',frame:'f',geometry:'g'}
  const r=clusters(rows,{a,b:{...a,frame:'其他颜色'},c:{...a,geometry:'不可见图形'},
    d:{...a,frame:'不同画面',geometry:'不同几何'},e:{issue:'未完成'}})
  assert.equal(r.verified,4)
  assert.equal(r.unverified,1)
  assert.equal(r.interaction.unique,1)
  assert.equal(r.withGeometry.unique,2)
  const all=Object.fromEntries(matrix.map(c=>[scenario(c),{...a,frame:c.world}]))
  assert.equal(axes(all).fly.byAxis.world.distinct,0)
  assert.equal(axes(all).drive.byAxis.pattern.distinct,0)
  assert.equal(axes(all).jump.byAxis.feel.distinct,0)
})
test('输入探针忽略种子、题面、枚举标签，只有提示变化不能通过',()=>{
  const make=config=>{
    let x=0,y=0
    return {snapshot:()=>({status:'playing',score:0,target:5,hint:config.title,x,y,seed:config.seed}),
      step(dt,i){x+=Number(i.right)-Number(i.left);y+=Number(i.action)},reset(){x=y=0}}
  }
  const c={engine:'jump',target:5,title:'甲',seed:42}
  assert.deepEqual(simulate(make,c),simulate(make,{...c,title:'乙',seed:17}))
  assert.throws(()=>simulate(()=>({...make(c),step(){}}),c),/运动差异/)
})
test('留存的前两轮测量使用同一题号与源码，核对聚类、实画、复位和穷举边界',()=>{
  const a=readJSON('run-01.json'),r=readJSON('run-02.json'),c=readJSON('census-01.json')
  assert.deepEqual(a.before,r.before)
  assert.deepEqual(r.before,r.after)
  assert.equal(r.humanEvidence,false)
  assert.equal(r.runtime.offline,true)
  assert.deepEqual(r.composition.full.map(x=>x.ids),blind().rows.map(x=>x.ids))
  assert.deepEqual(r.composition.within.map(x=>x.ids),archive().rows.map(x=>x.ids))
  assert.deepEqual(r.composition.within.filter(x=>x.status==='blocked').map(x=>x.n),[4,44,74,89])
  assert.deepEqual(r.axes,axes(r.runtime.evidence))
  assert.equal(Object.values(r.runtime.evidence).filter(x=>x.replay?.samePath&&x.replay.samePixels).length,108)
  for(const [k,key] of [['blind','full'],['archive','within'],['strict','selected']]){
    const rows=r.composition[key]
    assert.deepEqual(rows.map(x=>x.ids),a.composition[key].map(x=>x.ids))
    assert.deepEqual(r.clusters[k],clusters(rows,r.runtime.evidence))
  }
  assert.equal(c.profileHash,r.composition.stats.hash)
  assert.deepEqual(c.availability,r.composition.stats.roles)
  assert.deepEqual(c.tally,{ready:22736,blocked:1624,bad:0})
  assert.deepEqual(Object.keys(c.frequencies).sort(),matrix.map(scenario).sort())
  assert.equal(c.previous.interactions.collisionPairs,readJSON('old-1000.json').summary.rule.collisionPairs)
})
test('并行更新后的第三轮保留原始抽号，核验完整矩阵与运行时聚类',()=>{
  const r=readJSON('run-03.json'),prev=readJSON('run-02.json')
  assert.deepEqual(r.before,r.after)
  assert.equal(r.runtime.offline,true)
  assert.equal(r.composition.stats.hash,prev.composition.stats.hash)
  assert.deepEqual(r.issues,[])
  assert.deepEqual(r.missing,[])
  assert.deepEqual(r.axes,axes(r.runtime.evidence))
  const e=r.runtime.evidence
  for(const [k,source] of [['blind','full'],['archive','within'],['strict','selected']]){
    const rows=r.composition[source]
    assert.deepEqual(rows.map(x=>[x.ids,x.status,x.key]),prev.composition[source].map(x=>[x.ids,x.status,x.key]))
    assert.deepEqual(r.clusters[k],clusters(rows,e))
  }
  const all=matrix.map(c=>({status:'ready',key:scenario(c)}))
  assert.equal(clusters(all,e).interaction.unique,27)
  assert.equal(clusters(all,e).withGeometry.unique,108)
  assert.equal(new Set(matrix.filter(c=>c.world==='alpine'&&c.feel==='flow').map(c=>e[scenario(c)].layout)).size,9)
  assert(Object.values(e).every(x=>x.replay.samePixels&&x.replay.samePath))
  for(const engine of Object.values(r.axes)){
    assert.equal(engine.tested,36)
    assert(Object.values(engine.byAxis).every(v=>v.distinct===v.all))
  }
})
