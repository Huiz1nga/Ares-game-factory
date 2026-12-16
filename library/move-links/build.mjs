// Offline build and independent review preparation. Never overwrites the locked batch.
import {rows,read,load,save,write,hash,sha,count} from './pool.mjs'
import {operations} from './operations.mjs'
import {find} from './extract.mjs'
import {games} from '../../fusion/weave/components.mjs'
import assert from 'node:assert/strict'

const {pool,frame,initial}=rows()
const order=(a,b)=>a.random.localeCompare(b.random)
const seed=frame.seed
const short=x=>x.tag.slice(0,24)
const address=h=>[h.locale,h.at,h.size,h.to,h.len]
const mask=(x,h)=>[short(x),...address(h)]
const intake=pool.filter(x=>x.gap)
const version=Object.fromEntries(['extract.mjs','more.mjs','operations.mjs','index.mjs','build.mjs'].map(f=>[f,sha(read(f))]))
const append=(x,hit)=>({x,h:address(hit),random:hash([seed,'random reading',x.tag]),entry:mask(x,hit)})
const duplicate=(x,h)=>{
 const s=x.data[h.locale].text
 const line=s.slice(0,h.at).split(/[.!?。！？\n；;]/).at(-1)+s.slice(h.at).split(/[.!?。！？\n；;]/)[0]
 return sha(line.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,''))
}
function publish(x,h){
 const v=x.data[h.locale], [key]=operations[h.code]
 const [e,p]=key.split('.')
 assert.ok(games[e].variants[p])
 assert.ok(h.at>=0&&h.size>0&&h.to>=h.at+h.size&&h.len>0&&h.to+h.len<=v.text.length)
 const kind=x.keys.length===0?'empty':x.keys[0]===key?'same':x.keys.includes(key)?'existing':
  x.keys.some(t=>t.split('.')[0]===e)?'variant':'family'
 return {tag:short(x),kind,side:x.side,code:h.code,key,old:x.keys,
  row:[x.id,[x.bind,v.digest,v.locale,v.identity,h.code,h.at,h.size,h.to,h.len]]}
}
// Hard control: neither claimed nor rejected by an actionable grammar.
// These are topical co-occurrences only, deliberately never exported to the client.
function control(x){
 const near=/\b(?:choose|choice|decide|decision|spend|invest|collect|gather|place|use|hide|avoid|plan|select|jump|upgrade|earn|gain|sell|level up|unlock|craft|recruit|build|manage)\w*\b.{2,46}?\b(?:skills?|relationships?|characters?|improve|effects?|impact|unlock|abilities|upgrades?|resources|income|money|outcome|choices|story|endings?|fate|decisions?|benefits|profits?|traits|craft|build|abilities|points|result|team|enemies|tower|building|equipment)\b|(?:选择|决定|使用|花费|解锁|积累|采集|交易|获得|管理|躲避|跳跃|招募|升级|搭配|制作|修建).{1,14}?(?:关系|故事|命运|影响|状态|技能|等级|特长|能力|金钱|提升|属性|条件|收入|资源|建造|生产|加工|制作|装备|升级|解锁|敌人|成长|经验|队伍)/iu
 for(const d of Object.values(x.data)){
  for(const q of d.text.split(/[。.!！?？\n;；]/u)){
   const m=q.match(near)
   if(!m)continue
   const at=d.text.indexOf(q)+m.index
   return {locale:d.locale,at,size:1,to:at+m[0].length-1,len:1}
  }
 }
}
const collect=()=>{
 const checks=[],controls=[],approved=[],status={dev:{},check:{}},stats={dev:{},check:{}}
 const devSentences=new Set()
 for(const side of ['dev','check'])for(const x of intake.filter(x=>x.side===side)){
  const trail=[]
  const {hit,status:outcome}=find(x.data,stats[side],trail)
  let result=outcome
  if(side==='dev')for(const h of trail)devSentences.add(duplicate(x,h))
  if(side==='check'&&trail.some(h=>devSentences.has(duplicate(x,h))))result='contaminated'
  if(result==='ok')approved.push(publish(x,hit))
  const track=status[side]
  track[result]=(track[result]||0)+1
  if(side==='dev'||result==='contaminated')continue
  if(trail.length)checks.push(append(x,hit||trail[0]))
  else {
   const h=control(x)
   if(h)controls.push(append(x,h))
  }
 }
 // Mask method status and prediction. Shuffling key is unrelated to the move.
 const chosen=checks.sort(order).slice(0,120)
 const items=chosen.concat(controls.sort(order).slice(0,Math.min(24,120-chosen.length))).sort(order)
 assert.equal(items.length,new Set(items.map(x=>x.entry[0])).size)
 const panel={version,source:frame.store,items:items.map(v=>v.entry)}
 const data=approved.sort((a,b)=>a.row[0]-b.row[0])
 const output='// Public description fingerprints and two UTF-16 locations, no source text.\nexport const links=new Map([\n'+
   data.map(x=>JSON.stringify(x.row)).join(',\n')+'\n])'
 const bins={dev:{},check:{},all:{}}
 for(const side of ['dev','check','all']){
  const rows=side==='all'?data:data.filter(x=>x.side===side)
  bins[side]={n:rows.length,kind:count(rows,r=>r.kind),relations:count(rows,r=>r.code),
  branches:count(rows,r=>r.key),language:count(rows,r=>r.row[1][2]),identity:count(rows,r=>r.row[1][3]),
  type:count(rows,r=>operations[r.code][1])}
 }
 const result={version,scope:frame.previous,store:frame.store,stats,status,bins,
  output:sha(output),panelHash:hash(panel),frame:hash(initial),
  controls:items.filter(x=>controls.includes(x)).map(x=>x.entry[0]),
  sampled:chosen.length,rawCheck:checks.length,
  classification:data.map(({row,...x})=>x)}
 return {panel,result,output}
}
if(process.argv[2]==='--inspect'){
 const p=load('reading.json'),from=Number(process.argv[3]||1),to=Number(process.argv[4]||p.items.length)
 assert.equal(p.source,frame.store)
 for(let i=from-1;i<Math.min(to,p.items.length);i++){
  const [tag,locale,at,,b,l]=p.items[i]
  const x=pool.find(x=>short(x)===tag)
  assert.equal(x.side,'check')
  const d=x.data[locale],z=locale==='schinese'
  const left=d.text.slice(0,at).split(/[。.!！?？\n;；]/).at(-1).slice(z?-16:-42)
  const right=d.text.slice(b+l).split(/[。.!！?？\n;；]/)[0].slice(0,z?12:24)
  let s=(left+d.text.slice(at,b+l)+right).replace(/[《][^》]*[》]/g,'□')
  for(const name of [x.r.en,x.r.title,...x.r.aliases||[]].filter(t=>t&&t.length>=3))s=s.replaceAll(name,'□')
  console.log(i+1,z?s.slice(0,73):s.split(/\s+/).slice(0,24).join(' '))
 }
}else{
 const {panel,result,output}=collect()
 if(process.argv[2]==='--freeze'){
  save('reading.json',panel)
  write('locations.mjs',output)
  save('batch.json',{...result,created:new Date().toISOString()})
  console.log('masked records',panel.items.length,'dev',result.bins.dev)
 }else{
  const {created,...old}=load('batch.json')
  assert.equal(hash(panel),old.panelHash)
  assert.equal(sha(output),old.output)
  assert.equal(output,read('locations.mjs'))
  assert.equal(hash(panel),hash(load('reading.json')))
  assert.deepEqual(old.version,version)
  assert.equal(hash(result.stats),hash(old.stats))
  console.log({sameSource:old.store===frame.store,sameScope:old.scope===frame.previous,locations:old.classification.length,
   checked:panel.items.length,sameClassification:hash(result.classification)===hash(old.classification)})
 }
}
