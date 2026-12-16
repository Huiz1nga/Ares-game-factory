import {test} from 'node:test'
import assert from 'node:assert/strict'
import {describeArt,planPair,observe,probes} from '../index.mjs'
import {profiles} from '../../../../fusion/weave/catalog.mjs'
import {records} from '../../../../library/live-catalog.mjs'
import {lighting} from '../../../../fusion/weave/color.mjs'
import {authorChoice} from '../../../../fusion/weave/intent.mjs'

const byId=new Map(records.map(r=>[r.id,r]))
const resolve=id=>lighting(byId.get(id))
const core={engine:'jump',pattern:'sweep',target:5,difficulty:'normal',seed:131,feel:'flow'}
function slot(row,selection){
  const {world,look,grade}=selection
  return {rows:[null,row],selections:[null,selection],config:{...core,world,...look?{look}:{},...grade?{grade}:{}}}
}
const available=profiles.flatMap(row=>row.available[1].map(v=>slot(row,v)))
const measured=available.find(q=>q.config.look==='spectrum')
const mixed=available.find(q=>q.config.look!=='spectrum'&&q.config.grade)
test('公开画面槽逐项核对，只有截图取色才要求可独立核对的记录',()=>{
  const counts={}
  for(const row of available){
    const s=describeArt(row,resolve)
    counts[s.kind]=(counts[s.kind]||0)+1
    assert.equal(s.verified,!!row.config.grade)
    assert.notEqual(s.kind,'unknown')
    const pair=planPair(row,{resolve})
    assert.deepEqual(pair.after,row.config)
    assert.equal(pair.before.engine,core.engine)
    assert.equal(pair.before.seed,core.seed)
    assert.ok(!pair.sameArt)
  }
  console.log('Offers, not works',available.length,counts)
})
test('取色与画法可以分开，作者自选不带作品名',()=>{
  const a=planPair(measured,{resolve})
  assert.equal(a.mode,'light')
  assert.ok(!a.before.grade&&!a.before.look)
  const b=planPair(mixed,{resolve})
  assert.equal(b.before.look,mixed.config.look)
  assert.ok(!b.before.grade)
  assert.ok(!planPair(mixed,{mode:'base'}).before.look)
  const own=slot(measured.rows[1],authorChoice(1,'~neon.noir'))
  assert.equal(describeArt(own).kind,'custom')
  assert.equal(describeArt(own).title,'')
  assert.equal(planPair(own).mode,'base')
})
test('不强行确认缺失或错误记录，缺失光色参数停绘',()=>{
  assert.equal(describeArt(measured).verified,false)
  const proof=resolve(measured.rows[1].id)
  for(const bad of [()=>null,()=>{throw Error('missing')},()=>({...proof,measurement:{...proof.measurement,digest:'b'.repeat(64)}}),()=>({...proof,grade:[...proof.grade.slice(0,6),99]})]){
    const s=describeArt(measured,bad)
    assert.equal(s.kind,'unknown')
    assert.equal(s.title,'')
  }
  assert.equal(describeArt({...measured,selections:null},resolve).kind,'unknown')
  const invalid={...measured,config:{...measured.config,grade:null}}
  assert.throws(()=>planPair(invalid))
  assert.throws(()=>planPair(measured,{mode:'other'}))
})
test('跨作品不带入另一玩法、控制、种子和挑战，不篡改输入数组',()=>{
  const other={...mixed,config:{...mixed.config,feel:'snap',seed:98,engine:'story',tempo:'fast',challenge:'decision'}}
  const a=structuredClone(measured),b=structuredClone(other)
  const pair=planPair(measured,{other,resolve})
  assert.deepEqual(pair.before,{...mixed.config,...core})
  pair.before.grade[0]='changed'
  pair.after.grade[0]='changed'
  assert.deepEqual(measured,a)
  assert.deepEqual(other,b)
  const same=planPair(measured,{other:measured,resolve})
  assert.ok(same.sameArt&&same.sameSwatches)
})
const make=()=>({width:960,height:540,data:new Uint8ClampedArray(960*540*4).fill(255)})
test('局部均值相同也可逐点不同，差值图读数与探针在原图坐标对应',()=>{
  const a=make(),b=make()
  a.data[0]=0;b.data[4]=0
  const stats=observe(a,b)
  assert.equal(stats.different,2)
  assert.equal(stats.maxChannel,255)
  assert.equal(stats.mean,510/(3*960*540))
  assert.equal(stats.peak.before,stats.peak.after)
  assert.equal(stats.peak.different,2)
  assert.equal(stats.quiet.different,0)
  assert.deepEqual(stats.peak,stats.point(-37,2))
  assert.equal(stats.point(9999,9999).y,533)
  assert.equal(stats.point(NaN,324),null)
  const raw=make()
  stats.heat(raw.data)
  assert.deepEqual(Array.from(raw.data.slice(0,12)),[255,255,255,255,255,255,255,255,0,0,0,255])
  const pair=planPair(measured)
  const list=probes(pair,stats)
  assert.deepEqual(list.map(p=>p.color),pair.after.grade.slice(0,3))
  assert.equal(list[1].y,238)
  assert.equal(list[1].x,pair.after.grade[6]<0?506:458)
  assert.throws(()=>observe(a,{}))
  a.data[99]=0
  assert.throws(()=>observe(a,b))
})
