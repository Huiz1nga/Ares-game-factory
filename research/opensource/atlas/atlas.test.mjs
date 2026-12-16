import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {study,topics} from '../../../production/forge/study.mjs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const html=read('./index.html'),data=JSON.parse(html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1])
const entries=data.rows.flatMap(r=>r.entries)
const g=JSON.parse(read('../growth/records.json'))
const params=Object.fromEntries(g.recipes.map(x=>[x.id,x.webParams]))
const compare=(key,value)=>assert.deepEqual(value,g.simulation[key].expected,key)
test('主仓排重，文件出处与采用范围',()=>{
 assert.equal(new Set(data.rows.map(r=>r.name.toLowerCase())).size,415)
 assert.equal(entries.length,458)
 const matched=topics.flatMap(study).filter(c=>c.path)
 assert.deepEqual(new Set(entries.filter(e=>e.adoption).map(e=>e.id)),new Set(matched.map(c=>c.id)))
 assert.equal(entries.filter(e=>e.adoption?.[0]==='仅逻辑').length,5)
 for(const e of entries){
  if(e.kind==='有源码出处')assert.match(e.upstream,/\/blob\/[a-f0-9]{40}\/.+#L\d+/)
  if(e.license!=='未确认')assert.match(e.licenseUrl,/^https:\/\/github\.com\//)
  for(const h of [e.report,e.archive,e.tested?.[1],e.adoption?.[2]].filter(Boolean))assert.ok(statSync(new URL(h,import.meta.url)).isFile())
  if(e.tested)assert.ok(e.tested[0])
  assert.ok(e.boundary&&e.observation&&e.tags.length)
 }
})
test('独立实验均有直接来源引用、页签指引和离线文件',()=>{
 assert.equal(data.demos.length,33)
 assert.equal(new Set(data.demos.map(d=>d.href)).size,15)
 for(const [i,d] of data.demos.entries()){
  const refs=entries.filter(e=>e.demo.includes(i)).map(e=>e.id)
  assert.deepEqual(new Set(refs),new Set(d.refs))
  assert.ok(d.step&&d.name)
  assert.match(read(d.href),/<html/i)
 }
 assert.doesNotMatch(html,/<(?:script|img|iframe|link)\b[^>]*(?:src|href)=/i)
})
test('采收经营，缺料与满仓不扣料，在制与可售分开',()=>{
 function batch({units,ticks},stock,steps,slots=8){
  let progress=0,goods=0
  for(let t=0;t<steps;t++){
   if(!progress&&stock>=units&&slots-goods>=units){stock-=units;progress=ticks}
   if(progress&&!--progress)goods+=units
  }
  return [stock,progress?units:0,goods]
 }
 const {capacity:A,speed:B}=params.batch
 compare('batch',[batch(A,2,180),batch(B,2,180),batch(A,4,240),batch(B,4,240),batch(A,4,240,0)])
 assert.deepEqual([2,4].map(n=>[A,B].map(p=>batch(p,n,240)[2])),[[0,2],[4,2]])
})
test('第三人称移动，遮挡立即收近、离开缓慢恢复',()=>{
 const {preferredTiles:d,padTiles:pad,recoveryHalfLifeTicks:half}=params.boom
 const distance=hits=>Math.min(d,...hits.map(h=>h-pad))
 const recover=(near,t)=>d-(d-near)*.5**(t/half)
 const z=distance([2.2])
 compare('boom',[z,recover(z,12),recover(z,24)])
 compare('corners',[distance([]),distance([Infinity,1.7,Infinity,Infinity,Infinity])])
 const {tilesPerSecond:v,sampleTicks:t}=params['camera-move']
 const move=(x,z,yaw)=>{const a=yaw*Math.PI/180,s=v*t/g.stepHz/Math.max(1,Math.hypot(x,z));return [(x*Math.cos(a)-z*Math.sin(a))*s,(x*Math.sin(a)+z*Math.cos(a))*s].map(n=>Math.abs(n)<1e-12?0:n)}
 compare('camera-move',[move(0,-1,0),move(0,-1,90),Math.hypot(...move(1,-1,0)),move(0,0,0)])
})
test('俯视生存，三种升级与连续跨级的选择次数',()=>{
 const {speedPxS:v,pickupRadiusPx:r,graceTicks:t}=params.draft
 compare('draft',[(v[1]-v[0])/2,r.map(x=>x>=36),t.map(x=>x>36)])
 let xp=11,n=0
 for(const cost of params.queue.thresholdXp)if(xp>=cost){xp-=cost;n++}
 compare('queue',[n,xp,--n>0,--n>0])
 const {warningTicks:limit,safeDistancePx:safe}=params.warning
 const appear=(tick,start,end)=>tick>=limit&&Math.min(start,end)>=safe
 compare('warning',[appear(35,150,150),appear(36,150,150),appear(36,150,80),appear(36,80,150)])
})

