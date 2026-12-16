import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {here,hash} from './offline.mjs'
import {first,pairedReport,unanswered,classify,compare,columns} from './paired.mjs'
import {router,matrices} from './assembly.mjs'
import {fixtures,registry,patterns,modes,tape} from './register.mjs'
import {analyze,load,defaults} from './analyze.mjs'

const primary=load(defaults[0],0)
const captured=JSON.parse(readFileSync(join(here,'summary-e3e5445291626b12.json')))
test('公开记录的字节、配置与重复计算一致，生产有变化时不覆写旧件',()=>{
  assert.equal(hash(JSON.stringify(captured)).slice(0,16),'e3e5445291626b12')
  for(const [n,item] of defaults.entries())assert.deepEqual(load(item,n).atStart,primary.atStart)
  const latest=analyze()
  if(latest.assemblyMatches)assert.deepEqual(latest,captured)
  else{
    assert.deepEqual(latest.short,captured.short)
    assert.deepEqual(latest.visuals,captured.visuals)
  }
})
test('每种玩法、每一变体都注册了实键、观察字段和局限',()=>{
  const rows=primary.out.flatMap(x=>x.rows)
  assert.equal(rows.length,75)
  assert.deepEqual(rows.map(r=>r.config),fixtures())
  assert.equal(Object.keys(registry).length,25)
  for(const [engine,r] of Object.entries(registry)){
    assert.ok(r.fields.length&&r.error)
    for(const pattern of patterns){
      const commands=tape(engine,pattern)
      assert.ok(commands.every(m=>m>=0&&m<32&&Number.isInteger(m)))
      assert.ok(commands.some(Boolean)&&commands.includes(0))
      const q=rows.find(t=>t.config.engine===engine&&t.config.pattern===pattern)
      assert.ok(q.action.pressed>0&&q.action.clock&&q.action.replay&&q.action.reset)
    }
  }
  assert.throws(()=>tape('not-registered','sweep'))
})
test('共用纹理、缓存高度、裁剪均有合成阳性，滤镜、文字和纯颗粒阴性，空画面待验',()=>{
  const v=primary.validation
  assert.equal(v.length,9)
  assert.ok(v.every(r=>r.expect===r.strict))
  assert.ok(v.some(r=>r.legacy===false&&r.strict===true))
  assert.ok(v.some(r=>r.legacy===null&&r.strict===true))
  assert.ok(v.some(r=>r.strict===null))
  assert.equal(captured.visuals.legacyOnly,1)
  assert.equal(captured.visuals.missingStrict,1)
})
test('不靠超时和缺帧抹掉失败，技术试玩与得分、终局单列',()=>{
  for(const [mode,result] of Object.entries(captured.smoke.modes)){
    assert.ok(modes.includes(mode))
    for(const k of columns){
      const v=result.flags[k]
      assert.equal(v.yes+v.no+v.unknown,75)
    }
    assert.equal(result.humanUnknown,75)
    for(const histogram of result.roles)assert.equal(Object.values(histogram).reduce((a,b)=>a+b,0),75)
  }
  assert.equal(captured.short.verifiedWin,0)
  assert.equal(captured.extended.verifiedWin,4)
  assert.equal(captured.guided.verifiedWin,8)
  assert.equal(captured.discrete.verifiedWin,3)
  for(const i of [2,3])assert.ok(load(defaults[i],i).out.every(r=>r.same&&r.action.reset&&r.action.replay))
})
test('自动换位必须另行同意，锁定玩法不被推翻，首位异常不能递补第二名',()=>{
  const control=router()
  const {api,ids}=control.setup(fixtures()[0],matrices.find(m=>m[0]==='gapAtPlay'))
  assert.throws(()=>first(api,ids,'auto'))
  assert.equal(first(api,ids,'original',false,true).flags.ready,false)
  assert.equal(first(api,ids,'auto',true,true).flags.ready,true)
  assert.equal(first(api,ids,'lockPlay',true,true).flags.ready,false)
  const broken={...api,arrangements(...args){
    const list=api.arrangements(...args)
    list[0].plan.config.feel='altered';return list
  }}
  assert.throws(()=>first(broken,ids,'auto',true,true))
  assert.throws(()=>first(api,[ids[1],ids[1],ids[2]],'original'))
})
test('有 pass 无出处、类比、弱项各自保留，错配配置拒收',()=>{
  const control=router()
  for(const key of ['analogy','noTrace','stillConfirm']){
    const {api,ids}=control.setup(fixtures()[0],matrices.find(m=>m[0]===key))
    const a=first(api,ids,'original',false,true)
    assert.equal(a.flags.supported,false)
    assert.equal(a.flags.explicitConfirm,key==='stillConfirm')
    assert.equal(a.flags.threeClaims,key!=='stillConfirm')
    assert.equal(a.flags.threeLinked,key!=='noTrace')
    assert.throws(()=>classify(a,{config:{...fixtures()[0],seed:202}}))
    assert.equal(classify(a,null).flags.trial,null)
  }
})
test('有序配对拒绝重复和错位，增减分别计，未回包保持分母',()=>{
  const rows=Object.fromEntries(modes.map(k=>[k,Array.from({length:5},(_,i)=>unanswered('synthetic-'+i,k,'timeout'))]))
  for(const [i,v] of [true,false,true,false].entries())rows.original[i].flags.ready=v
  for(const [i,v] of [true,true,false,false].entries())rows.auto[i].flags.ready=v
  const r=pairedReport(rows,5)
  assert.deepEqual(r.differences.original_auto.table.ready,{both:1,gain:1,loss:1,neither:1,unknown:1})
  assert.deepEqual(r.totals.lockPlay.flags.jointWin,{yes:0,no:0,unknown:5})
  assert.throws(()=>pairedReport(rows,6))
  assert.throws(()=>compare(rows.original,rows.auto.slice().reverse()))
  assert.throws(()=>compare([rows.auto[0],rows.auto[0]],[rows.original[0],rows.original[0]]))
})


test('三模式异构首答逐个装载，不串用原序截图或动作数据',()=>{
  const record=JSON.parse(readFileSync(join(here,'allocation-7938d70e41fa0905.json')))
  assert.equal(hash(JSON.stringify(record)).slice(0,16),'7938d70e41fa0905')
  assert.deepEqual(record.files,primary.atStart)
  const groups=Object.fromEntries(modes.map(m=>[m,[]]))
  assert.equal(record.cells.length,15)
  for(const {row,result} of record.cells){
    assert.deepEqual(row.config,result.config)
    assert.ok(row.action.replay&&row.action.reset&&row.action.clock)
    groups[result.mode].push(result)
  }
  for(let i=0;i<5;i++){
    const [original,auto,keep]=modes.map(k=>groups[k][i])
    assert.equal(keep.config.engine,original.config.engine)
    assert.notEqual(auto.config.engine,original.config.engine)
    assert.notDeepEqual(keep.config,original.config)
    assert.ok(auto.flags.supported&&!original.flags.supported&&!keep.flags.supported)
  }
  assert.deepEqual(pairedReport(groups,5),record.report)
})
