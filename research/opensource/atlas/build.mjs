import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {deepStrictEqual as equal,ok} from 'node:assert'
import {study,topics} from '../../../production/forge/study.mjs'
import {axes} from '../modulators/model.mjs'
import {items,groups} from '../workbench/catalog.mjs'
import {experiments} from '../prototypes/cards.mjs'
import {specs} from '../routes/model.mjs'
import {fragments} from '../choice-systems/fragments.mjs'
import {platform,label,facets,licenseGroup} from './labels.mjs'
const url=p=>new URL(p,import.meta.url)
const text=p=>readFileSync(url(p),'utf8').replace(/^\uFEFF/,'')
const json=p=>JSON.parse(text('../'+p))
const all=['base','engine-notes','growth','scale','regimes','transfer','playbook','authoring','loops','horizons','modulators','constraints','prototypes','routes','choice-systems']
const custom={'engine-notes':'notes.json',transfer:'catalog.json',authoring:'mechanisms.json'}
const pathFor=b=>(b==='base'?'':b+'/')+(custom[b]||'records.json')
const archives=Object.fromEntries(all.map(b=>[b,json(pathFor(b))]))
const recipes=json('recipes.json'),synthetic=json('synthetic-results.json'),comparisons=json('playbook/contrasts.json'),measured=json('playbook/measurements.json').examples
const adopted=new Map(topics.flatMap(study).filter(c=>c.path).map(c=>[c.id,c]))
const loopIds=['dispatch','freight','bounce','calendar','drift','perform']
const horizon=text('../horizons/build.mjs').match(/^const refs=(.+)$/m)[1]
ok(/^\[[\[\]',a-z]+\]$/.test(horizon))
const horizonRefs=JSON.parse(horizon.replaceAll("'",'"'))
const demos=[]
function addDemo(group,id,refs,href,heading,step){
 const found=items.find(e=>groups[e.g][0]===group&&e.id===id)
 const name=heading||(groups[found.g][1]+' · '+found.tab)
 ok(refs.length>0&&refs.every(key=>archives[group].candidates.some(a=>a.id===key)),group+id)
 demos.push({group,id,refs,name,href:'../'+group+'/'+(href||'lab.html'),step:step||found.step})
}
for(const [i,k] of loopIds.entries())addDemo('loops',items.filter(x=>groups[x.g][0]==='loops')[i].id,archives.loops.candidates.filter(x=>x.loop===k).map(x=>x.id))
horizonRefs.forEach((refs,i)=>addDemo('horizons',items.filter(x=>groups[x.g][0]==='horizons')[i].id,refs))
for(const x of axes)addDemo('modulators',x.id,x.links,'play/'+x.id+'.html')
for(const x of json('constraints/recipes.json'))addDemo('constraints',x.id,x.dependsOn)
for(const x of experiments())addDemo('prototypes',x.key,x.refs)
for(const batch of ['routes','choice-systems']){
 for(const m of json(batch+'/manifest.suggestion.json').entries){
  const file=m.singleFile.split('/').at(-1),id=file.split('.')[0]
  const refs=batch==='routes'?specs.find(x=>x.id===id).keys:fragments().filter(x=>x.demo===file).flatMap(x=>x.sources)
  addDemo(batch,id,refs,file,m.name,m.step)
 }
}
equal(demos.length,33)
function evidence(b,a,c,demo){
 if(demo.length)return ['独立实验有对照记录', '../'+b+'/RESULT.md']
 const id=c.id
 if(b==='base'&&Object.hasOwn(synthetic.checks,id))return ['本地规则算例','../synthetic-results.json']
 if(b==='engine-notes'&&a.synthetic?.result)return ['本地参数算例','../engine-notes/notes.json']
 if(b==='growth'){
  const s=archives.growth.simulation[id]
  equal(s.actual,s.expected)
  return [s.test,'../growth/records.json']
 }
 if(b==='scale'&&text('../scale/probes.test.mjs').includes("probe('"+id+"'"))return ['单条规则合成测试','../scale/probes.test.mjs']
 if(b==='regimes'){
  const test=archives.regimes.adapters.find(x=>x.refs.includes(id))
  if(test)return ['组合算法对照 · '+test.name,'../regimes/'+test.test]
 }
 if(b==='playbook'){
  const q=comparisons.find(x=>x.refs.includes(id)&&Object.hasOwn(measured,x.id))
  if(q)return [q.question+' · '+q.accept,'../playbook/measurements.json']
 }
 return null
}
const map=new Map(),extras=[]
let total=0
for(const b of all){
 const d=archives[b]
 const raw=Array.isArray(d)?[...d,...d.filter(x=>x.comparison?.source).map(x=>x.comparison)]:d.candidates||d.newEvidence||d.evidence
 for(const a of raw){
  const name=a.source,key=name.toLowerCase()
  if(!/^[\w.-]+\/[\w.-]+$/.test(key)){extras.push([a.title,a.url]);continue}
  const commit=a.commit||a.version
  ok(/^[a-f0-9]{40}$/.test(commit),name)
  const files=a.files||a.evidence
  const isCode=f=>f&&f.http===200&&/^[0-9a-f]{64}$/.test(f.sha256)&&!/(?:^|\/)(?:LICENSE[^/]*|README[^/]*|COPYING[^/]*)$|\.(?:md|txt|rst)$/i.test(f.path)
  const codeFiles=files.filter(isCode)
  const code=codeFiles.find(f=>f.links?.length||f.anchors?.length)||codeFiles[0]
  const ref=code||files[0]
  const direct=ref&&(ref.links?.[0]||ref.url+(ref.anchors?.[0]||''))
  const record=map.get(key)||{name,entries:[]}
  map.set(key,record)
  total++
  const cards=b==='authoring'?d.mechanisms.filter(x=>x.source===name):
   a.recipes?.length?a.recipes.map(id=>(b==='base'?recipes:d.recipes).find(x=>x.id===id)):[a]
  ok(cards.length&&cards.every(Boolean),name)
  for(const c of cards){
   const {topic,title}=label(b,a,c)
   const demo=demos.flatMap((x,i)=>x.group===b&&x.refs.includes(a.id)?[i]:[])
   const upstream=c.url?.includes('/blob/')&&(!code||codeFiles.some(f=>c.url.split('#')[0]===f.url))?c.url:direct||'https://github.com/'+name+'/tree/'+commit
   const sourceFile=files.find(f=>f.url===upstream.split('#')[0])
   const kind=sourceFile&&isCode(sourceFile)?'有源码出处':'文档或线索'
   ok(upstream.toLowerCase().startsWith('https://github.com/'+key+'/')&&upstream.includes(commit),name+' '+upstream)
   const license=a.license.code,licenseUrl=a.license.evidence?.url||null
   const observation=c.observed||a.focus
   const check=c.check||a.check||(a.trial&&a.trial.hold+'。调整'+a.trial.parameter+'至 '+a.trial.values.join(' / ')+' '+a.trial.unit+'，预期'+a.trial.predictions.join(' / ')+'。')||a.decision||a.hypothesis||c.proposal||''
   const boundary=c.condition||a.limit||a.license.scope||a.license.assets||'仅静读固定文本，需在目标玩法中复测。'
   for(const v of [title,observation,check,boundary])ok(typeof v==='string',name+' '+String(v))
   const local=b==='base'?adopted.get(c.id):null
   const adoption=local?[local.state==='logic-only'?'仅逻辑':local.state==='player'?'播放器':'组件机制',local.local,'../../../'+local.path]:null
   const archive='../'+pathFor(b),report=archive.slice(0,archive.lastIndexOf('/')+1)+'RESULT.md'
   const tested=evidence(b,a,c,demo)
   record.entries.push({id:c.id||'comparison',group:b,topic,title,tags:facets(topic,title,observation),engine:platform(b,a),
    environment:a.engine||a.upstreamEngine||a.system||'',license,family:licenseGroup(license),licenseUrl,
    scope:a.license.assets||a.license.scope||'',kind,upstream,archive,report,observation,check,boundary,tested,demo,adoption})
  }
 }
}
const rows=[...map.values()]
const count=pred=>rows.filter(r=>r.entries.some(pred)).length
const summary={repositories:rows.length,records:total,entries:rows.reduce((n,r)=>n+r.entries.length,0),code:count(e=>e.kind==='有源码出处'),tested:count(e=>e.tested),play:count(e=>e.demo.length),adopted:count(e=>e.adoption),mechanics:adopted.size,unconfirmed:count(e=>e.license==='未确认'),experiments:demos.length}
equal(summary.repositories,archives['choice-systems'].dedup.total)
equal(extras.length,2)
const allLinks=new Set(['../workbench/index.html','../growth/RESULT.md','../../../production/forge/study.mjs','./RESULT.md',...demos.map(d=>d.href)])
for(const row of rows)for(const e of row.entries){
 for(const link of [e.report,e.archive,e.tested?.[1],e.adoption?.[2]].filter(Boolean))allLinks.add(link)
 if(e.licenseUrl)ok(e.licenseUrl.startsWith('https://github.com/'),e.licenseUrl)
 ok(e.kind!=='有源码出处'||e.upstream.includes('/blob/'))
}
for(const link of allLinks)ok(statSync(url(link)).isFile(),link)
const data={summary,rows,demos,extras}
const packed=JSON.stringify(data).replaceAll('<','\\u003c')
const html=text('./page.html.in').replace('/*ATLAS*/',()=>packed).replace('/*UI*/',()=>text('./ui.js'))
if(process.argv.includes('--check'))equal(html===text('./index.html'),true,'索引与来源不同步')
else writeFileSync(url('./index.html'),html)
console.log(JSON.stringify({...summary,relativeFiles:allLinks.size,size:Buffer.byteLength(html)}))

