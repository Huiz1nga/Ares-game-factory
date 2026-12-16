import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import {cardsFor,searchAtlas,stagesOf,stageNames} from './api.mjs'
import {plan,replay,compareMap,sampleTrace} from './model.mjs'
const path=f=>new URL(f,import.meta.url)
const read=f=>readFileSync(path(f),'utf8')
const json=f=>JSON.parse(read(f))
const a=json('atlas.json'),news=json('records.json'),report=json('report.json')
const eq=assert.deepEqual
const links=new Set(),external=new Set(),seen=new Set()
const checkLink=(s)=>{
  if(!s)return
  if(/^https:\/\/github\.com\//.test(s)){assert(/\/[\da-f]{40}(?:\/|#|$)/.test(s),s);external.add(s);return}
  assert(/^(?:[\w.-]+\/)*[\w.-]+(?:#[a-z]+)?$/i.test(s),s)
  assert(!/(?:\.vault|\.private|\.scratch|[Bb]enchmark|[Aa]udit)/.test(s))
  const file=s.split('#')[0]
  const url=path(file)
  assert(url.href.startsWith(path('../../').href)||url.href.startsWith(path('../../../../production/forge/').href),s)
  links.add(file)
}
assert(!report.mismatches.length&&report.files===104&&report.online)
eq(a.rows.length,442);eq(news.candidates.length,27)
eq(JSON.parse(read('index.html').match(/<script id="data" type="application\/json">([\s\S]+?)<\/script>/)[1]),a)
for(const r of a.rows){
 const key=r.name.toLowerCase()
 assert(!seen.has(key)&&r.entries.length)
 seen.add(key)
 for(const e of r.entries){
  assert(e.upstream.toLowerCase().startsWith('https://github.com/'+key+'/'),key)
  if(e.kind==='有源码出处')assert(/\/blob\/.+#L\d+/.test(e.upstream),key)
  if(e.license==='未确认')assert(!e.licenseUrl)
  if(['tool','component','模拟','模拟工具','引擎','插件','算法库','引擎包','库','搭建沙盘','组件或引擎'].includes(e.projectKind))assert(e.role!=='游戏记录')
  if(!e.projectKind)eq(e.role,'用途未标明')
  for(const s of [e.archive,e.report,e.upstream,e.licenseUrl,e.tested?.[1],e.adoption?.[2]])checkLink(s)
  for(const i of e.demo){const d=a.demos[i];eq(e.group,d.group);assert(d.refs.includes(e.id));checkLink(d.href)}
 }
}
eq(a.demos.length,35)
for(const m of a.demos){assert(m.step&&m.name);checkLink(m.href)}
const all=a.rows.flatMap(r=>r.entries)
eq(all.length,485)
for(const [k,n] of Object.entries(a.summary.stages))eq(searchAtlas(a,{stage:k}).length,n)
for(const k of ['topic','role','family','engine','group','license','tag']){
 const opts=new Set(all.flatMap(e=>k==='tag'?e.tags:e[k]))
 for(const v of opts){
  const selected=searchAtlas(a,{[k]:v})
  assert(selected.length>0)
  for(const r of selected)for(const e of r.entries)assert(k==='tag'?e.tags.includes(v):e[k]===v)
 }
}
eq(searchAtlas(a,{family:'未确认'}).length,2)
eq(searchAtlas(a,{group:'ab',engine:'Web',topic:'创作工具',stage:'tested'}).length,2)
eq(searchAtlas(a,{group:'ab',stage:'implemented'}).length,0)
eq(searchAtlas(a,{q:'lUmEn 编辑',group:'ab'}).length,1)
eq(searchAtlas(a,{q:'no-such-activity'}).length,0)
const entries=all.slice(0,2)
eq(searchAtlas({rows:[{name:'test',entries:[{...entries[0],topic:'甲',family:'丙'},{...entries[1],topic:'乙',family:'丁'}]}]},{topic:'甲',family:'丁'}),[])
const cards=cardsFor(a,{limit:99})
eq(cards.length,8)
for(const c of cards){
 assert(c.sources.length&&c.step&&c.principle&&c.unverified&&c.verified)
 checkLink(c.href)
 for(const r of c.sources){
   checkLink(r.href);checkLink(r.licenseUrl)
   assert(a.rows.find(v=>v.name===r.name).entries.some(e=>e.id===r.id&&e.upstream===r.href&&e.demo.some(i=>a.demos[i].href===c.href)))
 }
}
eq(cardsFor(a,{engine:'unknown'}),[])
eq(cardsFor(a,{engine:'harvest',operation:'steady'})[0].id,'steady')
eq(cardsFor(a,{engine:'jump',operation:'steady'}),[])
eq(cardsFor(a,{limit:0}),[])
for(const s of ['index.html','trials.html']){
  const html=read(s)
  assert(html.includes("default-src 'none'"))
  assert(!/<(?:script|img|iframe|audio|video)\b[^>]*\bsrc\s*=|\bfetch\(|\bXMLHttpRequest\(/i.test(html))
  for(const m of html.matchAll(/<a href="([\w./-]+)"/g))checkLink(m[1])
}
const trace=(n,limit)=>sampleTrace([100,n,100,100,n,100],limit)
const results=[110,111,115,120,121].map(speed=>({speed,units:[trace(speed,110).total,trace(speed,120).total]}))
eq(results.map(r=>r.units),[[2,2],[0,2],[0,2],[0,2],[0,0]])
eq(sampleTrace(Array(6).fill(115)).total,0)
eq(sampleTrace([100,121]).power,4)
let sequences=0
for(let v=0;v<4096;v++){
 const speeds=Array.from({length:6},(_,i)=>[100,110,120,121][(v>>i*2)&3])
 for(const limit of [110,120]){
  const r=sampleTrace(speeds,limit)
  assert(r.power>=0&&r.power<=6&&r.total<=2)
  eq(r.frames.filter(f=>f.note==='入库').length,r.total)
  assert(r.power+3*r.total<=6)
  sequences++
 }
}
const maps=[]
for(let fee=0;fee<=2;fee++)for(let n=1;n<=8;n++){
 const {full,naive,old}=compareMap(fee,n)
 eq(old.valid,fee===0)
 if(full.status==='solved'){assert(replay(full.path,fee).valid);eq(full.steps,3+fee)}
 if(fee<2)eq(full.status,n<6?'limit':'solved')
 else eq(full.status,n<4?'limit':'empty')
 if(fee===1&&n>=3)eq(naive.status,'empty')
 maps.push({fee,budget:n,full:full.status,naive:naive.status,old:old.valid,steps:full.steps})
}
assert(!replay([0,4],0).valid)
assert.throws(()=>plan(0,0))
assert.throws(()=>sampleTrace([-1]))
const verification={summary:a.summary,scenarios:results,sequences,maps,links:links.size,sourceLinks:external.size,
 fingerprints:Object.fromEntries(['atlas.json','index.html','trials.html','api.mjs','model.mjs'].map(f=>[f,createHash('sha256').update(read(f)).digest('hex')]))}
writeFileSync(path('verification.json'),JSON.stringify(verification,null,2)+'\n')
for(const f of links)assert(statSync(path(f)).isFile(),f)
console.log(JSON.stringify({sources:seen.size,entries:all.length,cards:cards.length,links:links.size,sourceLinks:external.size,sequences,maps:maps.length}))
