// Read-only by default. The one-time --capture uses exclusive create.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {byId,plan} from '../../studio/forge/all.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {panel,digest} from './panel.mjs'
import {start,probe} from './probes.mjs'

const local=name=>new URL(name,import.meta.url)
const read=name=>JSON.parse(readFileSync(local(name),'utf8'))
const frame=panel(records)
const a=read('actions.json'), b=read('findings.json')
assert.equal(a.frame,frame.full,'公开简介/标签或顺序变动，保持本批结果不变，另立新样本。')
assert.equal(b.frame,a.frame)
assert.deepEqual(a.cells,frame.cells)
assert.equal(a.rows.length,frame.rows.length)
assert.equal(b.rows.length,frame.rows.length)
const count=(xs,field)=>xs.reduce((c,x)=>{const k=x[field];c[k]=(c[k]||0)+1;return c},{})
const keyOf=({engine,pattern})=>engine+'.'+pattern
const total=records.length
const inventory=records.map(r=>byId.get(r.id).available[0].map(keyOf))
const summary=records.filter(r=>r.summary).length
const technical={total,summary,tagsOnly:total-summary,offered:inventory.filter(x=>x.length).length,
  registry:Object.keys(games),corpusHash:frame.full,offerHash:digest(inventory)}
const tails=frame.rows.slice().sort((x,y)=>x.key.localeCompare(y.key)).map(x=>byId.get(records[x.pos].id))
  .filter(x=>x.available[1].length&&x.available[2].length)
const samples=[]
for(const [i,row]of frame.rows.entries()){
  const cue=a.rows[i],review=b.rows[i],rec=records[row.pos],offers=inventory[row.pos]
  assert.equal(cue.key,row.key)
  assert.equal(cue.stratum,row.stratum)
  assert.equal(cue.layer,row.layer)
  const head=offers[0]??null
  assert.equal(head,review.first,'首项变化，保留旧判断，请在新批次复核。样本序 '+(i+1))
  if(row.layer==='简介'){
    assert.ok(cue.quote && row.summary.includes(cue.quote))
    assert.ok(row.summary.includes(cue.because))
    assert.ok(!cue.choice||cue.because)
    assert.ok(['H','P','V','T','G','U'].includes(review.kind))
    assert.ok(['H','N','R','I','U'].includes(review.gap))
    assert.equal(review.kind==='H',review.gap==='H')
    assert.equal(Boolean(head),!['G','U'].includes(review.kind))
  }else{
    assert.ok(!cue.tag||row.play.includes(cue.tag))
    assert.equal(!cue.tag,review.kind==='unresolved')
  }
  const ids=[rec.id,...tails.filter(x=>x.id!==rec.id).slice(0,2).map(x=>x.id)]
  const p=plan(ids)
  let run={status:p.status}
  if(head){
    assert.equal(p.status,'ready')
    assert.equal(keyOf(p.config),head)
    const sc=await start(p.config), initial=sc.snapshot()
    const type=games[p.config.engine]
    sc.step(1/60,{right:true})
    sc.step(1/60,{})
    sc.step(1/60,{action:true})
    const after=sc.snapshot()
    assert.ok(['won','playing','lost'].includes(after.status))
    sc.reset()
    assert.deepEqual(sc.snapshot(),initial)
    run={...run,variant:type.variants[p.config.pattern],hint:initial.hint,
      config:p.config,statusAfterInput:after.status}
  }else{
    assert.equal(p.status,'blocked')
    assert.ok(p.missing.includes(0))
  }
  let alternative
  if(review.alternative) {
    const [engine,pattern]=review.alternative.split('.')
    const connected=Boolean(games[engine])
    const exists=offers.includes(review.alternative)
    let config
    if(connected){
      const choice=plan(ids,{picks:[exists?review.alternative:'~'+review.alternative,null,null]})
      assert.equal(choice.status,'ready')
      assert.equal(keyOf(choice.config),review.alternative)
      config=choice.config
    }else{
      assert.equal(review.gap,'I')
      config={world:'ink',feel:'snap',difficulty:'normal',seed:73,target:5,engine,pattern}
    }
    const sc=await start(config)
    alternative={key:review.alternative,mode:exists?'listed':connected?'manual':'standalone',hint:sc.snapshot().hint}
  }
  samples.push({ordinal:i+1,ids,layer:row.layer,stratum:row.stratum,genre:row.genre,tags:row.play,
    source:row.summary||null,anchor:cue.quote??cue.tag,action:cue.action,consequence:cue.because,
    explicitTradeoff:cue.choice,family:cue.need,offers,run,kind:review.kind,gap:review.gap,note:review.note,alternative})
}
const rich=samples.filter(x=>x.layer==='简介'),thin=samples.filter(x=>x.layer==='标签')
const choice=rich.filter(x=>x.explicitTradeoff)
const changes=rich.filter(x=>x.alternative).map(x=>x.alternative)
const stats={technical,ready:samples.filter(x=>x.run.status==='ready').length,groups:{
  prose:count(rich,'kind'),tags:count(thin,'kind'),tradeoff:count(choice,'kind'),
  gaps:count(rich,'gap'),tradeoffGaps:count(choice,'gap'),alternative:count(changes,'mode')}}
const families=[...new Set(rich.map(x=>x.family))].map(family=>{
  const members=rich.filter(x=>x.family===family)
  return {family,n:members.length,strata:new Set(members.map(x=>x.stratum)).size,
    choices:members.filter(x=>x.explicitTradeoff).length,observations:members.map(x=>x.ordinal),
    gaps:count(members,'gap')}
})
const payload={version:1,date:'2026-12-15',stats,families,probes:await probe(),samples}
const file=local('cases.json')
if(process.argv.includes('--capture')){
  writeFileSync(file,JSON.stringify(payload,null,2)+'\n',{flag:'wx'})
}else{
  const old=read('cases.json')
  if(process.argv.includes('--heads')){
    // Baseline stays sealed. Report offer and registry deltas without reclassifying the sample.
    const first=({offers,alternative,...r})=>({...r,first:offers[0]??null,probeKey:alternative?.key})
    assert.equal(digest(payload.samples.map(first)),digest(old.samples.map(first)),'首项、来源、动作判断或运行状态有变化，须重新核对。')
    assert.equal(digest(old.probes),digest(payload.probes))
    assert.deepEqual(old.families,payload.families)
    const delta=samples.flatMap((row,i)=>{
      const before=old.samples[i]
      if(digest(before)===digest(row))return []
      return [{ordinal:row.ordinal,added:row.offers.filter(k=>!before.offers.includes(k)),
        removed:before.offers.filter(k=>!row.offers.includes(k)),old:before.alternative,now:row.alternative}]
    })
    console.log(JSON.stringify({frozenDigest:digest(old),newEngines:technical.registry.filter(k=>!old.stats.technical.registry.includes(k)),
      previousOffered:old.stats.technical.offered,currentOffered:technical.offered,delta},null,2))
  }else if(digest(old)!==digest(payload)){
    const mismatches=old.samples.flatMap((r,i)=>digest(r)===digest(payload.samples[i])?[]:[r.ordinal])
    throw new Error('当前公开组件或目录与快照有变化，保留旧文件。受影响样本序 '+JSON.stringify(mismatches))
  }
}
console.log(JSON.stringify(stats,null,2))
console.log('live.sha256',digest(payload))

