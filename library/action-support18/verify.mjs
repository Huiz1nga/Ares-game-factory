import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {inventory,sha,pass} from './inventory.mjs'
import {verifyPack} from './pack.mjs'
import {recognize,leadsFor,supportFor} from './index.mjs'
import {recognize as original} from './recognize.mjs'
import {blind} from './blind.mjs'
import {allRuns,repeats} from './replay.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {feed,signature} from '../../studio/highlights/model.mjs'
const local=name=>new URL(name,import.meta.url)
const text=name=>readFileSync(local(name),'utf8').replace(/\r\n/g,'\n')
const counts=(rows,get)=>rows.reduce((a,row)=>{const k=get(row);a[k]=(a[k]||0)+1;return a},{})
const locked=text('PROTOCOL.md').toLowerCase()
for(const file of ['inventory.mjs','recognize.mjs','blind.mjs'])assert.ok(locked.includes(sha(text(file))),file+' 的固定版本已偏移')
const items=[...inventory()]
const packHash=verifyPack(items)
const lookup=new Map(items.map(v=>[v.record.id,v.record]))
const chosen=()=>sha(JSON.stringify([...byId.values()].map(v=>[v.id,...v.available.map(a=>a.map(b=>[b.key,b.proof?.decision]))])))
const published=()=>sha(JSON.stringify(feed.map(v=>[v.recipe,signature(v.recipe)])))
const priorMenu=chosen(),priorFeed=published()
const has=(row,c)=>!!supportFor(row,c).length
const matched=[],review=[]
for(const v of items){
  const r=v.record,p=byId.get(r.id),signals=leadsFor(r)
  if(!signals.length)continue
  const [a,b,c]=p.available.map(xs=>xs[0])
  const config={engine:a?.engine,pattern:a?.pattern,world:b?.world,feel:c?.feel,tempo:c?.tempo,difficulty:'normal',target:5,seed:77}
  const current=Object.fromEntries(v.sources.map(s=>[s.lang,s.digest]))
  const valid={...current,appid:r.steamId}
  assert.deepEqual(leadsFor(r,valid),signals)
  assert.equal(leadsFor(r,{appid:r.steamId}).length,0)
  assert.equal(leadsFor({...r,summary:(r.summary||'')+'!'}).length,0)
  assert.equal(leadsFor({...r,steamId:r.steamId+1}).length,0)
  const ready=has(r,config)
  const keys=counts(p.available[2],h=>h.proof?.decision)
  matched.push({...v,ready,ask:signals.some(s=>s.type==='ask')})
  review.push({id:r.id,title:r.title,group:v.group,c:v.c,onlyC:v.onlyC,existing:{firstA:a?.key||null,firstC:c?.key||null,counts:keys},sameRecordTrial:ready,signals})
}
const independent=JSON.parse(text('independent.json'))
const sample=blind()
assert.equal(sample.length,independent.length)
let tp=0,tn=0,fp=0,fn=0
const differences=[]
for(const [i,s] of sample.entries()){
  const {key,lang,digest,a,b,span,label}=independent[i]
  assert.deepEqual([s.key.slice(0,16),s.lang,s.digest,s.a,s.b,sha(s.excerpt)],[key,lang,digest,a,b,span])
  const got=original(s.excerpt).map(h=>h.rule)
  assert.deepEqual(recognize(s.excerpt).map(h=>h.rule),got,'额外弃权改变了独立组，须分列')
  if(label&&got.includes(label))tp++
  if(label&&!got.includes(label))fn++
  if(!label&&!got.length)tn++
  fp+=got.filter(h=>h!==label).length
  if((label&&!got.includes(label))||got.some(h=>h!==label))differences.push({key,label,got})
}
const play=allRuns()
assert.ok(play.every(v=>!v.failures.length))
const old=feed.map(x=>({c:lookup.get(x.recipe.ids[2]),config:x.config}))
assert.ok(old.every(v=>v.c))
const visible=old.filter(x=>leadsFor(x.c).length).length
const onScene=old.filter(x=>has(x.c,x.config)).length
const compatibility=matched.map(({record:r,c,onlyC})=>{
  const ref=byId.get(r.id)
  let options=0,first=0,onlyFirst=0
  for(const option of ref.available[2]){
    for(const v of items){
      if(v.record.id===r.id)continue
      const row=byId.get(v.record.id)
      const a=row.available[0][0]
      if(!a||a.proof?.decision!=='pass')continue
      // 只统计 A 首项与 C 候选的可比较性。不抽三元组，不读取用户现有方案。
      const cfg={engine:a.engine,pattern:a.pattern,feel:option.feel,tempo:option.tempo,world:'ink',seed:77,target:5,difficulty:'normal'}
      if(!has(r,cfg))continue
      options++
      if(option===ref.available[2][0]){first++;if(onlyC)onlyFirst++}
    }
  }
  return {id:r.id,c,onlyC,options,first,onlyFirst}
})
for(const row of review){
  const {options,first}=compatibility.find(v=>v.id===row.id)
  row.aRoleCompatibility={options,first}
}
const sum=k=>compatibility.reduce((n,v)=>n+v[k],0)
const onlyC=items.filter(v=>v.onlyC)
const summary={
  verification:{packHash,registered:items.length,verified:items.filter(i=>i.sources.length).length,
    split:counts(items.filter(v=>v.sources.length),v=>v.group),c:counts(items,v=>v.c)},
  onlyC:{count:onlyC.length,access:onlyC.filter(v=>v.sources.length).length,states:counts(onlyC,v=>v.c),
    primaryReason:counts(onlyC,v=>byId.get(v.record.id).available[2][0]?.rule||'empty'),
    found:matched.filter(v=>v.onlyC).length,sameRecordTrial:matched.filter(v=>v.ready&&v.onlyC).length},
  extracted:{titles:matched.length,stages:counts(matched,v=>v.group),types:counts(review.flatMap(v=>v.signals),s=>s.evidence.rule),
    c:counts(matched,v=>v.c),comparisons:matched.filter(v=>v.ask).length,sameRecordTrial:matched.filter(v=>v.ready).length,
    absentC:matched.filter(v=>v.c==='empty').length,independentWithCGap:matched.filter(v=>v.group==='independent'&&v.c!=='supported').length},
  contexts:{size:sample.length,tp,fp,fn,tn,differences},
  compatibility:{orderedPairsAtHead:sum('first'),onlyCAtHead:sum('onlyFirst'),includingAllCOptions:sum('options')},
  old:{published:feed.length,distinctC:new Set(old.map(v=>v.c.id)).size,visible,onScene,priorFeed,priorMenu,keysUnchanged:priorMenu===chosen(),publishedUnchanged:priorFeed===published()},
  trials:{count:play.reduce((n,v)=>n+v.count,0),replays:play,repeatControl:repeats()}
}
assert.ok(summary.old.keysUnchanged&&summary.old.publishedUnchanged)
const packet={warning:'只作来源复读与对照建议，不得替换原选或推高评级。',summary,review}
const bytes=JSON.stringify(packet,null,2)+'\n'
if(process.argv.includes('--once'))writeFileSync(local('candidates.json'),bytes,{flag:'wx'})
console.log(JSON.stringify({...summary,trials:summary.trials.count,onlyC:{...summary.onlyC,primaryReason:Object.keys(summary.onlyC.primaryReason).length}},null,2))
const saved=text('candidates.json')
if(saved!==bytes){
  const snapshot=JSON.parse(saved)
  console.warn('宿主目录摘要 · 首次',snapshot.summary.old.priorMenu,'现在',summary.old.priorMenu)
  snapshot.summary.old.priorMenu=summary.old.priorMenu
  if(JSON.stringify(snapshot,null,2)+'\n'===bytes){
    console.warn('仅宿主全局候选键与判定的综合摘要改变。逐项来源、相关首选、全量统计与公开配方一致。未覆盖旧记录。')
    if(process.argv.includes('--strict-host'))process.exitCode=1
  }else{
    console.warn('存在全局摘要之外的差异，需重新核对。未覆盖旧记录。')
    console.warn('有变化的统计栏目',Object.keys(summary).filter(k=>JSON.stringify(snapshot.summary[k])!==JSON.stringify(summary[k])))
    console.warn('有变化的候选记录数',review.filter((v,i)=>JSON.stringify(v)!==JSON.stringify(snapshot.review[i])).length)
    process.exitCode=1
  }
}
