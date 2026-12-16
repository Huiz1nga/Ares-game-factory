// Optional project integration check. Only this diagnostic imports the read-only catalogue.
import {scopeIntent} from './index.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {parseIdea,plan} from '../../studio/forge/all.mjs'
const file=s=>new URL(s,import.meta.url)
const read=s=>readFileSync(file(s),'utf8')
const hash=s=>createHash('sha256').update(read(s)).digest('hex')
const cases=JSON.parse(read('examples.json'))
const extra=JSON.parse(read('explore.json'))
const first=JSON.parse(read('first-pass.json'))
function valid(c,p){
  return p.kind===c.ask&&c.yes.every(t=>p.keep.some(x=>x.includes(t)))&&
    c.no.every(t=>p.avoid.some(x=>x.includes(t)))&&p.avoid.every(x=>c.no.some(t=>x.includes(t)))
}
function lookup(text){
  if(!text)return null
  const s=parseIdea(text)
  if(!s.matched)return {state:'stopped',reason:s.problem||'方向待选'}
  const p=plan(s.ids,{picks:s.picks,difficulty:s.difficulty})
  return {state:p.status,play:p.selections[0]?.key||null,keys:p.selections.map(x=>x?.key||null)}
}
const summarize=p=>({kind:p.kind,keep:p.keep,avoid:p.avoid,uncertain:p.uncertain,candidateText:p.candidateText,question:p.question,choices:p.choices.map(c=>c.text)})
const locked=cases.map((c,i)=>{
  const p=scopeIntent(c.text)
  return {text:c.text,...summarize(p),first:valid(c,first.locked[i]),pass:valid(c,p),before:lookup(c.text),candidate:lookup(p.candidateText)}
})
// A separate contrast. Baseline keys come from the running catalogue, never from fixtures or title heuristics.
const verbs=['旋转光路','过弯驾驶','经营餐厅','交叉推理','经营小摊','搭建基地','建城','推箱子','采果','打节拍','牌组构筑','走格拦截','潜行','放置经营','组队','节奏游戏','时间线推理','驾驶滑翔翼','平台跳跃','调度','追踪拍照','战棋','滑翔','当小侦探','做排除法','沿街搭帐篷']
const restrictions=['不要联机','不用抽卡','不需要开车','别用经营玩法']
const contrast=[]
for(const verb of verbs){
  const baseline='我想'+verb
  for(const clause of restrictions){
    for(const text of [baseline+'，'+clause,clause+'。'+baseline]){
      const p=scopeIntent(text)
      const base=lookup(baseline),raw=lookup(text),candidate=lookup(p.candidateText)
      contrast.push({text,base,raw,candidate,kind:p.kind,avoid:p.avoid,review:p.needsReview,identicalQuery:p.candidateText===baseline})
    }
  }
}
const same=(a,b)=>!!(a?.state==='ready'&&b?.state==='ready'&&a.play===b.play&&a.play)
const count=(rows,p)=>rows.filter(p).length
const summary={
  locked:locked.length,firstPass:count(locked,x=>x.first),finalPass:count(locked,x=>x.pass),
  initialFailures:locked.filter(x=>!x.first).map(x=>x.text),
  held:count(locked,x=>!x.candidateText),
  keptForReview:count(locked,x=>x.candidateText&&x.avoid.length),
  beforeReady:count(locked,x=>x.before?.state==='ready'),
  beforeReadyAmongProposed:count(locked,x=>x.candidateText&&x.before?.state==='ready'),
  candidatesReady:count(locked,x=>x.candidate?.state==='ready'),
  candidatesStopped:count(locked,x=>x.candidate?.state==='stopped'),
  separateContrast:contrast.length,
  baselineReady:count(contrast,x=>x.base.state==='ready'),
  identicalQuery:count(contrast,x=>x.identicalQuery),
  heldContrast:count(contrast,x=>!x.candidate),
  originalSamePlay:count(contrast,x=>same(x.base,x.raw)),
  heldFromReady:count(contrast,x=>x.base.state==='ready'&&!x.candidate),
  recoveredSamePlay:count(contrast,x=>!same(x.base,x.raw)&&same(x.base,x.candidate)),
  candidateSamePlay:count(contrast,x=>same(x.base,x.candidate)),
  needsReview:count(contrast,x=>x.review),
  residual:count(contrast,x=>x.base.state!=='ready')
}
const files=['index.mjs','examples.json','criteria.md','../../studio/forge/all.mjs','../../studio/forge/language.mjs','../../fusion/weave/catalog.mjs']
const report={summary,sources:Object.fromEntries(files.map(f=>[f,hash(f)])),locked,contrast,
  exploratory:extra.map(text=>({text,...summarize(scopeIntent(text))}))}
console.log(JSON.stringify(summary,null,2))
if (process.argv.includes('--save'))writeFileSync(file('final-evidence.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
else{
  const stored=JSON.parse(read('final-evidence.json'))
  console.log('Source changes',files.filter(k=>report.sources[k]!==stored.sources[k]))
  console.log('Snapshot still identical',JSON.stringify(stored)===JSON.stringify(report))
}
