// Recheck only the measurements produced by this QA package. No fixture IDs or copied questions.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {clockRate} from '../../../../studio/forge/runtime.mjs'
import {path,save,versions,same} from './catalog.mjs'

const [catalog,matrix,phone,desktop,edges]=['catalog','matrix','phone','desktop','edges'].map(key=>JSON.parse(readFileSync(path(key+'.json'))))
const [mobile,integration,kit]=['mobile','integration','local-kit'].map(key=>JSON.parse(readFileSync(path(key+'.json'))))
const runs=[matrix,phone,desktop,edges,mobile,integration]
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
if(d.semantic&&!d.semantic.card.includes('改编'))note('复读','动作证据不足以说明能开车，建议核对',d.semantic)
if(sum('queryOtherFeature')||d.search.others||d.search.classified.other)note('P1','仍有搜索未选中匹配项',d.search)
if(!e.roundtrip.sameTitles||!e.swap2.includes('画面')||!e.swap1.includes('玩法'))note('P1','互换预告或分工异常',e)
if(!same(e.prior.result,e.roundtrip.before))note('P1','回到第一步后丢失次选',e.prior)
if(!same(mobile.observations.scroll.before,mobile.observations.scroll.after))note('P1','滚动或搜索未恢复',mobile.observations.scroll)
if(!a.swapText.includes('玩法')||!a.swapText.includes('画面')||!e.swapWithMissing.warning.includes('自定'))note('P1','双侧换位说明不完整',a.swapText)
if(!a.candidate.card.includes('固定拍速')||!a.candidate.card.includes('不生效'))note('P1','固定拍速未讲明',a.candidate.card)
if(kit.errors.length||kit.blocked.length||kit.applied?.engine!=='traverse')note('P1','离线宿主模拟未通过',kit)
if(integration.observations.returnedSample?.panel!==false||!integration.observations.offlineEditor)note('P1','主稿或分享版改动未验证',integration.observations)
if(!same(kit.versions,result.versions))result.changed.kit=Object.keys(kit.versions).filter(k=>kit.versions[k]!==result.versions[k])
result.exercises={scroll:mobile.observations.scroll,sample:integration.observations,host:kit.storageKeys}
save('review',result)
console.log(result.coverage,'changed',result.changed,'failures',result.failures.length,'open',result.issues.map(x=>x.issue))
assert.equal(result.failures.length,0)
assert.equal(result.coverage.roundtrip,result.coverage.categoryMemberships)
assert.equal(result.coverage.controls,catalog.tabs.length+3)
assert.equal(result.coverage.htmlStarted,offline.length)
if(process.argv.includes('--strict')&&(result.issues.length||Object.values(result.changed).some(keys=>keys.some(k=>k!=='forge.css'))))process.exitCode=1
