import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {stagesOf} from './api.mjs'
const local=file=>new URL(file,import.meta.url)
const read=file=>readFileSync(local(file),'utf8').replace(/^\ufeff/,'')
const json=file=>JSON.parse(read(file))
const out=(file,s)=>{if(process.argv.includes('--check'))assert(read(file)===s,file+' 已变化');else writeFileSync(local(file),s)}
const raw=read('../index.html').match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]
const prior=JSON.parse(raw)
const ab=json('records.json')
assert.equal(prior.rows.length,415)
const list=['records.json','engine-notes/notes.json','growth/records.json','scale/records.json','regimes/records.json','transfer/catalog.json','playbook/records.json','authoring/mechanisms.json','loops/records.json','horizons/records.json','modulators/records.json','constraints/records.json','prototypes/records.json','routes/records.json','choice-systems/records.json']
const archive=new Map(),names=new Set()
for(const file of list){
  const source=json('../../'+file)
  const entries=Array.isArray(source)?source.concat(source.flatMap(e=>e.comparison?[e.comparison]:[])):source.candidates||source.newEvidence||source.evidence
  archive.set('../'+file,entries)
  for(const e of entries)if(/^[\w.-]+\/[\w.-]+$/.test(e.source))names.add(e.source.toLowerCase())
}
assert.deepEqual(names,new Set(prior.rows.map(r=>r.name.toLowerCase())))
const roleFor=k=>{
  if(['game','游戏','游戏与编辑','游戏与求解器','游戏集'].includes(k))return '游戏记录'
  if(['tool','component','引擎','插件','库','引擎包','算法库','组件或引擎','叙事引擎','引擎插件'].includes(k))return '工具与组件'
  if(['模拟','模拟工具','搭建沙盘'].includes(k))return '模拟与沙盘'
  if(['sample','demo','prototype','游戏示例','原型','交互或生成示例','示例','交互教学','互动场景','交互景观','互动实验','互动叙事'].includes(k))return '示例与原型'
  if(['reimplementation','mixed'].includes(k))return '混合或再实现'
  return '用途未标明'
}
const relocate=s=>'../'+s
const old=prior.rows.map(r=>({name:r.name,entries:r.entries.map(e=>{
  const candidates=archive.get(e.archive).filter(a=>a.source.toLowerCase()===r.name.toLowerCase())
  assert(candidates.length,r.name)
  const a=candidates.find(x=>x.id===e.id||x.recipes?.includes(e.id))||candidates[0]
  const kind=a.kind||null
  const licenseUrl=e.licenseUrl||null
  return {...e,projectKind:kind,role:roleFor(kind),licenseUrl,
    archive:relocate(e.archive),report:relocate(e.report),tested:e.tested?[e.tested[0],relocate(e.tested[1])]:null,
    adoption:e.adoption?[e.adoption[0],e.adoption[1],e.adoption[2].startsWith('../../../production/forge/')?relocate(e.adoption[2]):'../index.html']:null}
})}))
const demos=prior.demos.map(d=>({...d,href:relocate(d.href)}))
demos.push({group:'ab',id:'steady',refs:['drill'],name:'颠簸采样',href:'trials.html#steady',step:'把抖动调至 1.15，再换成全程匀速，比较两次入库数。'},
  {group:'ab',id:'editor',refs:['search','witness'],name:'改图找路',href:'trials.html#editor',step:'渡费设成 1 票，把搜索预算由 5 改到 6。再试 2 票。'})
const current=ab.candidates.map(a=>{
  const demo=demos.flatMap((d,i)=>d.group==='ab'&&d.refs.includes(a.id)?[i]:[])
  return {name:a.source,entries:[{id:a.id,group:'ab',title:a.title,topic:a.topic,tags:[a.tag],engine:a.engine,environment:a.engine,license:a.license.code,
    family:'MIT 系列',scope:a.license.assets,licenseUrl:a.license.evidence.url,role:roleFor(a.kind),projectKind:a.kind,kind:'有源码出处',
    upstream:a.files[0].links[0],archive:'records.json',report:'SOURCES.md',observation:a.observed,check:a.check,boundary:a.limit,
    tested:demo.length?['本地原创对照','verification.json']:null,demo,adoption:null}]}
})
const rows=current.concat(old)
assert.equal(new Set(rows.map(r=>r.name.toLowerCase())).size,ab.dedup.total)
const cards=read('cards.txt').trim().split('\n').map(line=>{
  const [id,title,eng,key,refs,principle,verified,unverified]=line.split('|')
  const demo=demos.findIndex(d=>d.group+':'+d.id===key)
  assert(demo>=0,key)
  const sources=refs.split(' ').map(ref=>{
    const links=rows.flatMap(r=>r.entries.filter(e=>e.id===ref&&e.demo.includes(demo)).map(e=>({name:r.name,id:e.id,href:e.upstream,license:e.license,licenseUrl:e.licenseUrl})))
    assert.equal(links.length,1,ref)
    return links[0]
  })
  return {id,title,engines:eng.split(' '),demo,refs:sources,principle,verified,unverified}
})
const entries=rows.flatMap(r=>r.entries)
const counts=values=>Object.fromEntries([...new Set(values)].map(k=>[k,values.filter(x=>x===k).length]))
const roles=counts(rows.map(r=>{const unique=new Set(r.entries.map(e=>e.role));return unique.size===1?[...unique][0]:'多批标注不一'}))
const stages=Object.fromEntries(['source','tested','playable','implemented','pending','lead'].map(k=>[k,rows.filter(r=>r.entries.some(e=>stagesOf(e).includes(k))).length]))
const summary={...ab.dedup,priorDigest:createHash('sha256').update(raw).digest('hex'),entries:entries.length,roles,stages,
  unknownLicense:rows.filter(r=>r.entries.some(e=>e.license==='未确认')).length,playables:prior.demos.length,interactiveTests:demos.length-prior.demos.length,cards:cards.length}
const atlas={schema:1,summary,rows,cards,demos,extras:prior.extras}
out('atlas.json',JSON.stringify(atlas)+'\n')
const inline=name=>read(name).replace(/\bexport (?=function|const)/g,'')
const page=(file,script)=>read(file).replace('/*CSS*/',()=>read('theme.css')).replace('/*CODE*/',()=>script)
out('index.html',page('index.in',inline('api.mjs')+'\n'+read('ui.js')).replace('/*DATA*/',()=>JSON.stringify(atlas).replaceAll('<','\\u003c')))
out('trials.html',page('trials.in',inline('model.mjs')+'\n'+read('trials.js')))
console.log(JSON.stringify(summary))
