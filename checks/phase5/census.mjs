// Separate deterministic controls, never used as replacements for either blind set.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {games} from '../../library/database.mjs'
import {createGame,shortestPath} from '../../production/rules.mjs'
import {archive,blind,digest,distribution,measure,opts,readJSON,save} from './common.mjs'
import {engines,feels,patterns,worlds,scenario} from './compose.mjs'

function oldTrace(setting){
  const [engine,palette,pace,forgiving,t]=setting.split('/')
  const g=createGame({engine,params:{palette,pace,forgiving:forgiving==='true',target:Number(t)}})
  const path=[],layout=[]
  function log(){
    const {status,score,retries,cell,steps,basket,remainingMs,distance,lane,speed,fastMs,slowMs}=g.snapshot()
    path.push([status,score,retries,cell,steps,basket,remainingMs,distance,lane,speed,fastMs,slowMs])
  }
  const act=k=>{typeof k==='number'?g.tick(k):g.input(k);log()}
  log()
  if(engine==='grid'){
    layout.push([g.state.cracks,g.state.crystals])
    shortestPath(Number(t)).forEach(act)
  }else for(let i=0;i<Number(t);i++){
    const s=g.snapshot()
    if(engine==='route'){
      layout.push(s.gate)
      act(s.gate.lane);act(s.gate.speed)
      const half=(s.gate.speed==='fast'?s.fastMs:s.slowMs)/2
      act(half);act(half)
    }else{
      layout.push(s.order)
      s.order.forEach((n,j)=>{for(let k=0;k<n;k++)act(['berry','pear','grape'][j])})
      act(150);act('ship')
    }
  }
  assert.equal(g.state.status,'won')
  return {layout:digest(layout),behavior:digest([layout,path])}
}
const old=readJSON('old-1000.json')
const traces=Object.fromEntries([...new Set(old.rows.map(r=>r.setting))].map(k=>[k,oldTrace(k)]))
const previous={traces,maps:distribution(old.rows.map(r=>traces[r.setting].layout)),
  interactions:distribution(old.rows.map(r=>traces[r.setting].behavior))}
assert.equal(previous.interactions.unique,old.summary.rule.unique)
assert.equal(previous.interactions.collisionPairs,old.summary.rule.collisionPairs)
const sources=['library/dna/index.mjs','fusion/forge/index.mjs']
const fingerprints=()=>sources.map(s=>digest(readFileSync(new URL('../../'+s,import.meta.url))))
const begin=fingerprints()
// Historical census is scoped to the first 30 IDs, including after later corpus expansions.
const frame=archive()
const {profiles:allProfiles}=await import('../../library/dna/index.mjs')
const profiles=allProfiles.filter(r=>frame.catalog.includes(r.id))
const {compose}=await import('../../fusion/forge/index.mjs')
const original=digest(profiles),b=blind()
const current=new Map(games.map(g=>[g.id,g]))
const index=new Map(profiles.map(r=>[r.id,r]))
const fields=['title','source','play','art','touch','limit']
const unique=Object.fromEntries(fields.map(f=>[f,new Set(profiles.map(r=>r[f])).size]))
const issues=[]
const issue=msg=>{if(issues.length<12)issues.push(msg)}
if(profiles.length!==index.size||profiles.length!==new Set(profiles).size)issue('重复编号或对象引用')
for(const p of profiles){
  const item=current.get(p.id)
  if(!item||item.title!==p.title||item.url!==p.source)issue('目录与档案标题或来源不一致 '+p.id)
  if(fields.some(f=>typeof p[f]!=='string'||!p[f].trim()))issue('缺档案描述或边界 '+p.id)
}
const rows=frame.catalog.map(id=>index.get(id))
assert(rows.every(Boolean),'固定档案缺失，不替换')
const supports=[r=>engines.includes(r.engine)&&patterns.includes(r.pattern),r=>worlds.includes(r.world),r=>feels.includes(r.feel)]
const roles=supports.map(test=>new Set(rows.filter(test).map(r=>r.id)))
const counts=measure(frame.catalog,roles)
const availability=measure(b.catalog,roles)
const tally={ready:0,blocked:0,bad:0}
const bins=new Map()
for(const a of rows)for(const v of rows)for(const c of rows){
  if(a===v||a===c||v===c)continue
  const triple=[a,v,c]
  try{
    const should=triple.every((p,i)=>roles[i].has(p.id))
    const result=compose(triple,{...opts})
    assert.equal(result.status,should?'ready':'blocked')
    if(should){
      const wanted={engine:a.engine,pattern:a.pattern,world:v.world,feel:c.feel,...opts}
      assert.deepEqual(result.config,wanted)
      for(const [i,p] of triple.entries()){
        assert(result.contributions[i].includes(p.title),'来源归属错置')
        assert(result.gaps.some(s=>s.includes(p.limit)),'简化边界丢失')
      }
      const k=scenario(result.config)
      bins.set(k,(bins.get(k)||0)+1)
    }else assert(result.config==null&&result.gaps?.length,'阻断未解释或返回配置')
    tally[result.status]++
  }catch(e){tally.bad++;issue([a.id,v.id,c.id,e.message.slice(0,120)])}
}
if(tally.ready!==counts.fixed||tally.bad)issue('实际编排与可用掩码不符')
if(original!==digest(profiles))issue('编排污染档案')
if(digest(fingerprints())!==digest(begin))issue('运行期数据变化')
const report={synthetic:true,humanEvidence:false,sourceHashes:begin,profileHash:original,count:profiles.length,
  unique,archiveHash:frame.drawHash,counts,availability,tally,configs:bins.size,frequencies:Object.fromEntries(bins),issues,previous}
if(process.argv[2]==='--save'){
  assert.match(process.argv[3]||'',/^census-[a-z0-9-]+\.json$/)
  save(process.argv[3],report)
}
console.log(JSON.stringify({synthetic:true,unique,all:tally,configs:bins.size,issues,old:{won:Object.keys(traces).length,
  layouts:previous.maps.unique,behaviors:previous.interactions.unique,pairPercent:previous.interactions.pairPercent}}))
if(issues.length)process.exitCode=1
