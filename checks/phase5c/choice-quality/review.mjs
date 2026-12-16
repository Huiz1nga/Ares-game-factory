// Recheck only the measurements produced by this QA package. No fixture IDs or copied questions.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {clockRate} from '../../../studio/forge/runtime.mjs'
import {path,save,versions,same} from './catalog.mjs'

const [catalog,matrix,phone,desktop,edges]=['catalog','matrix','phone','desktop','edges'].map(key=>JSON.parse(readFileSync(path(key+'.json'))))
const runs=[matrix,phone,desktop,edges]
const result={versions:versions(),changed:{},failures:[],issues:[]}
for(const run of [catalog,...runs]){
  const diff=Object.keys(run.versions).filter(k=>run.versions[k]!==result.versions[k])
  if(diff.length)result.changed[run.suite||'catalog']=diff
  if(run.errors.length||run.pageErrors?.length||run.consistentBuild===false)
    result.failures.push([run.suite||'catalog',run.errors,run.pageErrors])
}
const sum=k=>Object.values(catalog.sum).reduce((z,x)=>z+x[k],0)
const downloads=runs.flatMap(r=>r.downloads)
const offline=downloads.filter(d=>d.offline)
const m=matrix.samples
result.coverage={rows:catalog.size,categoryMemberships:sum('listed'),secondary:sum('secondary'),roundtrip:sum('roundtrip'),
  controls:m.length,firstPageItems:m.reduce((s,x)=>s+x.visible,0),secondaryTaps:m.filter(x=>x.key!==x.primary).length,
  json:downloads.length,htmlStarted:offline.filter(d=>d.offline.hashEqual&&d.offline.configEqual&&d.offline.game?.nonblank).length}
const a=phone.observations,d=desktop.observations,e=edges.observations
const note=(severity,issue,evidence)=>result.issues.push({severity,issue,evidence})
const clipped=a.layout.filter(x=>x.textVisible<x.textHeight-1)
if(clipped.length)note('P1','分类文字被裁切',clipped.map(x=>[x.width,x.height,x.filters,x.textVisible,x.textHeight]))
const all=edges.downloads.find(d=>d.name==='search-only'),category=edges.downloads.find(d=>d.name==='search-filtered')
if(d.search.others&&all.got[0]!==category.got[0])note('P1','搜索同名玩法仍写入首选',{query:d.search.query,
  firstMismatch:d.search.others,search:all.got[0],category:category.got[0],also:sum('queryOtherFeature')})
if(sum('queryLost'))note('P2','用分类名搜索会漏掉可选画面',{lost:sum('queryLost'),ink:d.ink})
const marked=a.answeredTraits.filter(x=>!x.marked)
if(marked.length||d.weak.choices.every(x=>x[1]==='false'))note('P1','作者回答未出现在二次编辑中',{
  empty:marked.map(x=>x.answer),editMissing:d.weak.after.filter(x=>!x.edit).length,available:d.weak.choices})
if(e.roundtrip.sameTitles&&!same(e.roundtrip.before,e.roundtrip.again))note('P1','两次互换恢复名称却丢次选',e.roundtrip)
if(e.prior.result[0]!==category.got[0])note('P2','退回后重选同名作品不恢复已选特征',e.prior)
const tempo=phone.downloads.find(d=>d.name==='three-secondary').applied
const rate=clockRate(tempo,false,0)
if(tempo.engine==='pulse'&&tempo.tempo==='think'&&rate===1&&/放慢/.test(a.candidate.card))
  note('P1','固定拍速与挑选时的减速说明冲突',{rate,before:a.candidate.card,after:a.afterTempo[2]})
if(e.duplicateLink.actualArt&&/尚无对应档案/.test(e.duplicateLink.reason))note('P2','重复作品误报为缺档案',e.duplicateLink)
if(d.semantic)note('复读','动作证据不足以说明能开车，建议核对',d.semantic)
save('review',result)
console.log(result.coverage,'changed',result.changed,'failures',result.failures.length,'open',result.issues.map(x=>x.issue))
assert.equal(result.failures.length,0)
assert.equal(result.coverage.roundtrip,result.coverage.categoryMemberships)
assert.equal(result.coverage.controls,catalog.tabs.length+3)
assert.equal(result.coverage.htmlStarted,offline.length)
if(process.argv.includes('--strict')&&result.issues.some(x=>x.severity==='P1'))process.exitCode=1
