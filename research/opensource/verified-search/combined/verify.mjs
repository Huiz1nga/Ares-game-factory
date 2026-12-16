import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {adviceFor,transferFor} from './index.mjs'
import {createSearch,search} from './search.mjs'
import {combine,sha} from './merge.mjs'
import base from '../catalog.json' with {type:'json'}
import data from './catalog.json' with {type:'json'}
import inventory from './inventory.json' with {type:'json'}
import {available} from '../../../../fusion/weave/components.mjs'
import {controlScheme,dragAxes,edgeBuffer} from '../../../../studio/forge/runtime.mjs'
import {createScene} from '../../../../production/forge/workshop/index.mjs'

const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')
const a=read('../../play-controls/records.json'),b=read('../../play-controls/verified.json')
const merged=combine(a,b)
assert.deepEqual(merged.catalog,data)
assert.deepEqual(data.entries.slice(0,base.entries.length),base.entries)
assert.equal(inventory.hashes.base,sha(read('../catalog.json')))
assert.equal(inventory.hashes.combined,sha(read('catalog.json')))
assert.equal(inventory.hashes.advice,sha(read('index.mjs')))
assert.deepEqual(inventory.after,merged.report.after)
assert.deepEqual(inventory.matched,{files:19,source:11,license:8})
for(const [dimension,want] of Object.entries({repos:[449,457,457],entries:[492,503,503],fixed:[434,434,442],fixedEntries:[475,475,486],
  external:[0,8,0],leadOnly:[15,15,15],lead:[17,17,17],pending:[2,2,2],review:[20,20,20]})){
  assert.deepEqual(['before','declaration','after'].map(stage=>inventory[stage][dimension]),want)
}
const counts=search({limit:0}).summary
assert.equal(counts.repos,457)
const added=search({mechanism:'本批核验',status:'fixed'})
assert.deepEqual([added.summary.repos,added.summary.entries],[8,11])
assert.deepEqual(added.items.flatMap(r=>r.entries.map(x=>x.digest)).sort(),JSON.parse(b).filter(x=>x.kind==='source').map(x=>x.sha256).sort())
for(const item of added.items.flatMap(r=>r.entries)){
  assert.equal(item.license,'MIT')
  assert.match(item.digest,/^[0-9a-f]{64}$/)
  assert.match(item.licenseDigest,/^[0-9a-f]{64}$/)
  for(const key of ['blob','licenseBlob'])assert.match(item[key],/^[0-9a-f]{40}$/)
}
const joy=search({mechanism:'本批核验',device:'touch'})
assert.deepEqual(joy.items.flatMap(g=>g.entries.map(e=>e.id)),['play-controls/stick'])
assert.equal(search({status:'fixed',licenseStatus:'pending'}).summary.repos,0)
assert.equal(search({status:'leadOnly'}).summary.repos,15)
assert.equal(search({engine:'UE4',mechanism:'本批核验'}).summary.entries,2)
assert.equal(search({device:'keyboard',mechanism:'本批核验'}).summary.entries,0)
const repeated=createSearch(JSON.parse(a))
assert.equal(repeated.summary.repos,457)
assert.equal(repeated.summary.fixed,442)
// 缺文件、重复核验、错位置、摘要漂移、事实文字变化、错误许可证位置都须中止。
const broken=[
  (patch,ledger)=>ledger.pop(),
  (patch,ledger)=>ledger[1]=ledger[0],
  (patch,ledger)=>ledger[4].path+='-other',
  (patch,ledger)=>ledger[3].sha256='a'.repeat(64),
  patch=>patch.records[2].lessons[0].parameter='其他参数',
  patch=>patch.records[1].licenseProof.url=patch.records[2].licenseProof.url
]
for(const edit of broken){
  const x=JSON.parse(a),y=JSON.parse(b)
  edit(x,y)
  assert.throws(()=>combine(JSON.stringify(x,null,2)+'\n',JSON.stringify(y,null,2)+'\n'))
}
assert.doesNotMatch(read('index.mjs'),/\bimport\b|\bfetch\b|document\.|window\.|catalog\.json|\beval\b/)
assert.ok(inventory.note.bytes<16384)
assert.equal(available.length,25)
let combos=0,cards=0
const used=new Set(),sources=new Set(),byEngine={}
const basic={world:'ink',target:5,difficulty:'normal',seed:40}
for(const engine of available){
  byEngine[engine]=0
  for(const pattern of ['sweep','switch','pulse'])for(const feel of ['snap','flow','weight'])for(const device of ['touch','keyboard']){
    const c=Object.freeze({...basic,engine,pattern,feel})
    const original=adviceFor(c,device),out=transferFor(c,device)
    assert.deepEqual(original,adviceFor({...c},device))
    assert.equal(original.length,out.length)
    assert.ok(original.length>0&&original.length<=2)
    assert.equal(new Set(out.map(i=>i.id)).size,out.length)
    const [button]=controlScheme(c)
    for(const [i,item] of out.entries()){
      for(const key of ['title','action','risk','test','parameter','source','origin','license','licenseUrl'])assert.ok(item[key]?.trim())
      assert.equal(item.device,device)
      assert.equal(item.limit,item.risk)
      assert.ok(item.test.includes(original[i].parameter))
      assert.deepEqual(item.sources,[item.source])
      const e=data.entries.find(e=>e.id===item.id)
      assert.ok(e.status==='fixed'&&e.licenseStatus==='proof'&&e.refs.includes(item.source))
      assert.equal(e.licenseUrl,item.licenseUrl)
      assert.equal(e.observation,item.origin)
      assert.match(item.source,/\/blob\/[a-f0-9]{40}\/.+#L\d+/)
      if(device==='touch')assert.doesNotMatch(item.action,/空格|键盘/)
      else assert.doesNotMatch(item.action,/首指|触点|触屏|摇杆|触控|拖动方向/)
      if(!button)assert.doesNotMatch(item.action,/空格|动作钮/)
      used.add(item.id);sources.add(e.repo)
    }
    const fields=out.map(v=>[v.title,v.action,v.test].join(' ')).join(' ')
    if(engine==='pulse'&&pattern==='switch')assert.match(fields,/左、右/)
    if(engine==='pulse'&&pattern==='sweep')assert.match(fields,/松开/)
    if(engine==='workshop'&&pattern==='switch')assert.match(fields,/报价/)
    if(engine==='deduce'&&device==='keyboard')assert.ok(fields.includes(String(({flow:300,snap:183,weight:417})[feel])))
    if(engine==='dispatch')assert.match(fields,/改派/)
    if(engine==='expedition')assert.doesNotMatch(fields,/摇杆|浮动/)
    const usesStick=out.some(item=>item.id==='play-controls/stick')
    assert.equal(usesStick,device==='touch'&&['fly','survive','traverse','aim'].includes(engine))
    combos++;byEngine[engine]++;cards+=out.length
  }
}
assert.equal(used.size,inventory.note.references)
assert.equal(combos,450)
for(const [engine,pattern,device] of [['other','pulse','touch'],['survive','bad','touch'],['deck','sweep','gamepad'],['__proto__','switch','keyboard']]){
  assert.deepEqual(adviceFor({engine,pattern},device),[])
}
assert.deepEqual(adviceFor(null,'keyboard'),[])
// 用真实宿主的公开纯函数和场景，只喂合成键。
const stick=[dragAxes(10,0,48),dragAxes(12,0,48),dragAxes(10,0,48,2),dragAxes(7,0,48,2)]
assert.deepEqual(stick,[0,2,2,0])
const keys=edgeBuffer()
for(const x of [2,18,18,2,0])keys.push(x)
const chord=[keys.take(),keys.take(),keys.take(),keys.take()]
assert.deepEqual(chord,[2,18,2,0])
function sell(direction){
  const scene=createScene({...basic,engine:'workshop',pattern:'switch',feel:'flow'})
  const press=input=>{scene.step(1/60,input);for(let i=0;i<12;i++)scene.step(1/60,{})}
  for(const key of ['action','right','action','right'])press({[key]:true})
  const before=scene.snapshot()
  assert.deepEqual([before.goods,before.order.budget,before.coins],[1,4,0])
  press({[direction]:true,action:true})
  const {score,goods,coins,rejected}=scene.snapshot()
  return {score,goods,coins,rejected}
}
const high=sell('up'),low=sell('down')
assert.deepEqual(high,{score:0,goods:1,coins:0,rejected:1})
assert.deepEqual(low,{score:1,goods:0,coins:4,rejected:0})
const results={counts,matched:inventory.matched,invalidManifests:broken.length,
  selfTest:{combos,cards,byEngine,used:[...used],repos:sources.size},
  observed:{radius48:stick,keyMasks:chord,order:{config:{...basic,engine:'workshop',pattern:'switch',feel:'flow'},high,low}},
  scope:'公开函数、合成输入和建议结构检查，不代表所有组件均实玩或在同一设备上验收。'}
if(process.argv.includes('--save'))writeFileSync(new URL('verification.json',import.meta.url),JSON.stringify(results,null,2)+'\n')
else assert.deepEqual(results,JSON.parse(read('verification.json')))
console.log('通过',combos,'组建议',used.size,'份来源',inventory.note.bytes,'字节',JSON.stringify(results.observed))
