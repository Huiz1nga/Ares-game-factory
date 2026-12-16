// Observational summary. Never gate moving UI on fixed copy, title or a sampled item.
import {readFileSync,writeFileSync} from 'node:fs'
import {isDeepStrictEqual as same} from 'node:util'
import {specs,population,tier,sha} from './roles.mjs'
import {profiles} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
const read=n=>readFileSync(new URL(n,import.meta.url))
const load=n=>JSON.parse(read('./'+n+'.json'))
const pop=load('population'),live=population()
const ratio=(value,total)=>Number((100*value/total).toFixed(3))
const scope={}
for(const r of profiles){
  if(tier(r,0)!=='pass')continue
  const key=decisionScope(r,r.available[0][0]).kind
  scope[key]=(scope[key]||0)+1
}
const multi=pop.strata.filter(x=>x.items.includes('missing')&&x.items.includes('confirm')).reduce((a,b)=>a+b.freq,0)
const summary={generated:new Date().toISOString(),count:pop.n,trios:pop.total,
  percent:Object.fromEntries(Object.entries(pop.split).map(([k,v])=>[k,ratio(v,pop.total)])),
  newPanelMixed:{count:multi,percent:ratio(multi,pop.total)},sameRoster:pop.checksum===live.checksum,
  publicPlayPass:{scope,contextHash:sha(read('../../../studio/forge/intent.mjs'))},observations:{}}
for(const name of Object.keys(specs)){
  const d=load(name),s=d.states,r=d.receipts
  const x={start:d.started,end:d.ended,build:d.observed['studio/forge/app.mjs']?.map(v=>v.slice(0,12)),
    changedDuring:d.editedDuring,differentResponse:Object.keys(d.observed).filter(f=>d.observed[f].some(v=>v!==d.versions[f])),
    sameInputs:d.catalog===pop.checksum&&same(d.example,pop.examples[name]),
    browserErrors:d.errors,automationLimits:d.limits}
  summary.observations[name]=x
  if(!s.arrival)continue
  const answer=s.committed||s.replied0||s.arrival
  const {height,rows}=d.example
  const idx=d.actions.findIndex(a=>a.action==='trial.start')
  const path=d.actions.slice(0,idx<0?undefined:idx+1)
  x.toStart={activations:path.length,offscreenOrCovered:path.filter(a=>a.before&&!a.before.clear).map(a=>a.action),
    blockedByDock:path.filter(a=>a.before?.covered==='dock').map(a=>a.action),upperThird:path.filter(a=>a.at?.y<height/3).map(a=>a.action),
    visibleTrayNames:s.assembled.dockNames.map(n=>!n.cut),buttonsClippedAtDetail:rows.map(({slot})=>s['detail'+slot].clippedNotes.length),
    visibleRoles:answer.roles.filter(v=>v.full).length,firstRoleTop:answer.roles[0]?.top,startTop:answer.start?.top,
    summary:answer.scope?.text,feedback:answer.notice?.text,feedbackFull:answer.notice?.full,
    immediateAnswers:s.arrival.answer.filter(v=>v.full).length,expandedChoices:s.question?.answer.map(v=>[v.top,v.bottom]),
    startAt:s.arrival.start?.top,commitAfterPicking:s.replied1?.commit}
  if(!r.initial)continue
  const original=r.initial.config
  x.keepNames=same(rows.map(a=>a.id),r.initial.ids)
  x.assigned=r.initial.source
  x.changedFields=r.changed?[...new Set([...Object.keys(original),...Object.keys(r.changed.config)])].filter(k=>!same(original[k],r.changed.config[k])):[]
  x.reverts=same(r.initial,r.undone)
  x.play={online:d.play?.state,offline:d.offline?.state,hashMatch:!!d.offline?.hash&&d.offline.hash===r.initial.hash,configMatch:same(original,d.offline?.config)}
  if(s.reentered)x.revisit={sameIdsLink:s.revisited.entry===s.assembled.entry,hadRestorableEdit:same(r.changed,r.beforeReturnRedo),prior:s.undone.saved,
    returned:s.reentered.saved,asksAgain:!!s.reentered.missing,canExport:s.reentered.exportEnabled,undoTop:s.reentered.undo?.top,
    recoveredAnswer:same(r.recovered,r.initial),redoReturnedToGap:!!s.redoProbe?.missing,redoRestoresArt:same(r.changed,r.redoProbe)}
}
writeFileSync(new URL('./summary.json',import.meta.url),JSON.stringify(summary,null,2)+'\n')
for(const [name,item] of Object.entries(summary.observations)){
  console.log(name,item.build?.join(','),item.toStart?.activations,item.changedFields,item.reverts,item.play,item.revisit||'',...item.automationLimits)
}
console.log(summary.percent,summary.publicPlayPass.scope,summary.newPanelMixed)

