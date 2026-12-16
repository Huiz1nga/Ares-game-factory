// Summarize the unmodified UI's DOM, canvas samples, scripts and screenshots.
// Uses only the local directories created by this QA run. Never overwrite existing artifacts.
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {args,local,defaults} from './samples.mjs'

const prefix=args('prefix')||''
assert.match(prefix,/^[a-z0-9-]*$/)
const read=(folder,file)=>readFile(path.join(local,prefix+folder,file))
const value=async (folder,file)=>JSON.parse(await read(folder,file+'.json'))
const [live,repeat,slower,samples,measurement,timing,layouts,flows]=await Promise.all([
  value('live','result'),value('repeat','result'),value('slower','result'),value('live','recipes'),
  value('measure','measure'),value('timings','timing'),value('layouts','layouts'),value('flows','flows')
])
const seed=live.seed
for(const r of [live,repeat,slower,samples,measurement,timing,layouts,flows])assert.equal(seed,r.seed)
for(const r of [live,repeat,slower,measurement,flows])assert.deepEqual(live.sources,r.sources)
for(const r of [live,repeat,slower])assert.deepEqual(live.sources,r.ending)
for(const r of [live,repeat,slower,layouts,...flows.trials]){
  assert.deepEqual(r.errors,[]);assert.deepEqual(r.outside,[])
}
const report={version:live.version,seed,sources:live.sources,referencePool:defaults.length,rows:[],images:{}}
const unique=a=>[...new Set(a)]
const count=(a,key)=>a.filter(x=>x[key]).length
function stats(rows){
  return {pairs:rows.length,readout:count(rows,'firstMetric'),action:count(rows,'firstResult'),
    finalReadout:count(rows,'finalReadoutDiff'),end:count(rows,'differentEnd'),scored:count(rows,'award'),
    preInput:rows.filter(q=>q.firstMetric&&q.firstMetric<q.firstInput).length}
}
report.totals={
 real:stats(measurement.real),
 primary:stats(measurement.real.filter(r=>r.chosen&&!r.round)),
 isolated:Object.fromEntries(unique(measurement.isolated.map(r=>r.key)).map(k=>[k,stats(measurement.isolated.filter(r=>r.key===k&&!r.excluded))])),
 seeds:measurement.ids,
 repeatedUI:repeat.rows.length,extraUI:slower.rows.length,
 handChoices:unique(live.rows.flatMap(r=>r.rows[0].choices)),
 artChoices:unique(live.rows.flatMap(r=>r.rows[1].choices)),
 allB:unique(measurement.real.map(x=>x.B))
}
for(const r of live.rows){
  const c=samples.cases[r.i],m=measurement.real.find(x=>!x.round&&x.i===r.i&&x.chosen),a=measurement.art[r.i]
  const [hand,art]=r.rows
  assert.deepEqual(r.before,r.after)
  assert.deepEqual(hand.last,m.final)
  assert.deepEqual(art.last,a.final)
  for(const trial of [hand,art]){
    assert.equal(trial.clip,0)
    assert.deepEqual(trial.size,[[960,540],[960,540]])
    assert.equal(trial.visible.at(-1)[1],trial.last[0])
    assert.equal(trial.visible.at(-1)[2],trial.last[1])
  }
  const copy=repeat.rows.find(x=>x.i===r.i)
  if(copy)for(const j of [0,1])for(const k of ['titles','labels','last','text','descriptions']){
    assert.deepEqual(r.rows[j][k],copy.rows[j][k])
  }
  const short=b=>({titles:b.titles,labels:b.labels,initial:b.initial,final:b.last,peakPct:b.peak,endPct:b.endPixels,
    guide:b.guide,observation:b.text,start:b.start,wallMs:b.ms,frames:b.frames,observations:b.visible.length})
  const firstBoardChange=r.rows[0].visible.find(([t,x,y])=>x!==y)?.[0]??null
  report.rows.push({id:r.i,engine:r.engine,pattern:r.pattern,source:r.source,recipe:c.recipe,names:c.titles,config:c.config,
    repeated:!!copy,hand:{...short(hand),limits:hand.limits,descriptions:hand.descriptions,recipeB:c.options[0][hand.index].recipe,
      firstBoardChange,metricFrames:m.metricFrames,firstInput:m.firstInput,firstMetric:m.firstMetric,firstResult:m.firstResult,
      resultFrames:m.resultFrames,endpoints:m.outcome,differentEnd:m.differentEnd,trace:m.trace},
    art:{...short(art),recipeB:c.options[1][art.index].recipe,worldB:c.options[1][art.index].config.world,
      everChangedControl:!!a.firstResult,everChangedReadout:!!a.firstMetric}})
}
const jumps=timing.rows.filter(r=>['quest','jump','duel'].includes(r.engine)&&r.extra)
report.jumpDelays=jumps.map(({transitions,...rest})=>rest)
report.slowViews=slower.rows.map(r=>({i:r.i,engine:r.engine,pattern:r.pattern,A:r.rows[0].titles[0],guide:r.rows[0].guide,final:r.rows[0].last}))
report.shortTaps=timing.rows.filter(r=>r.tap).map(({i,engine,pattern,feel,tap})=>({i,engine,pattern,feel,tap}))
report.actionLocks=timing.rows.filter(r=>['duel','story'].includes(r.engine)&&r.tempo==='base')
report.layouts=layouts.layouts
report.flows=flows.trials.map(t=>({name:t.name,states:t.states}))
report.fields=measurement.fields
const output=process.argv.includes('--record')?fileURLToPath(new URL('evidence/',import.meta.url)):path.join(local,prefix+'summary')
await mkdir(output)
const store=async (name,data)=>writeFile(path.join(output,name),data,{flag:'wx'})
for(const [folder,name,expected] of [
  ...repeat.rows.filter(r=>['pulse','logic','duel'].includes(r.engine)&&r.pattern==='pulse').map(r=>['repeat',r.rows[0].shot,r.rows[0].sha256]),
  ...slower.rows.filter(r=>r.engine==='jump'&&r.pattern==='sweep').map(r=>['slower',r.rows[0].shot,r.rows[0].sha256]),
  ...live.rows.filter(r=>r.engine==='drive'&&r.pattern==='switch').map(r=>['live',r.rows[1].shot,r.rows[1].sha256]),
  ...layouts.layouts.filter(x=>x.viewport[0]===390).map(x=>['layouts',x.image,x.sha256]),
  ...Object.entries(flows.trials.find(x=>x.name==='mobile').shots).filter(([file])=>['mobile-clock.png','mobile-done.png','mobile-art.png'].includes(file)).map(([file,sha])=>['flows',file,sha])
]){
  const bytes=await read(folder,name)
  const hash=createHash('sha256').update(bytes).digest('hex')
  assert.equal(hash,expected)
  report.images[name]=hash
  await store(name,bytes)
}
await store('review.json',JSON.stringify(report,null,2)+'\n')
console.log(output,report.totals)
