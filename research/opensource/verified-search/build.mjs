import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {ac,selection} from './principles.mjs'
import {createIndex,deviceHints} from './api.mjs'

const file=f=>new URL(f,import.meta.url)
const read=f=>readFileSync(file(f),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n')
const inputs={}
function data(name){
  const text=read(name)
  inputs[name]=createHash('sha256').update(text).digest('hex')
  return JSON.parse(text)
}
const atlas=data('../atlas/ab/atlas.json')
const portable=data('../control-portability/records.json')
const cache=new Map()
function supplementary(group){
  if(!cache.has(group)){
    const source=group==='ab'?'atlas/ab/records.json':group==='base'?'recipes.json':
      ({'engine-notes':'engine-notes/notes.json',authoring:'authoring/mechanisms.json',transfer:'transfer/catalog.json'})[group]||group+'/records.json'
    assert.match(source,/^[a-z][a-z\d/-]*\.json$/)
    const doc=data('../'+source)
    const list=Array.isArray(doc)?[...doc]:Object.values(doc).filter(Array.isArray).flat()
    if(group==='base'){
      const base=data('../records.json')
      list.push(...(Array.isArray(base)?base:base.candidates))
    }
    if(group==='engine-notes'){
      for(const note of doc)if(note.comparison)list.push({...note.comparison,id:'comparison'})
      for(const note of list)note.files=note.evidence
    }
    cache.set(group,list)
  }
  return cache.get(group)
}
const rank=Object.keys(selection)
function card(e){
  const focus=selection[e.id]
  if(focus){
    const [mode,input,principle,parameter,risk]=focus
    e.tracks=[mode]
    e.devices=input.split(' ')
    e.principle=principle
    e.parameter=parameter
    e.risk=risk+' '+e.risk
  }
  if(!e.devices.length)e.devices=['unknown']
  assert.ok(e.source.startsWith('https://github.com/'))
  assert.match(e.commit,/^[\da-f]{40}$/)
  if(e.status==='fixed'){
    assert.ok(e.source.toLowerCase().startsWith('https://github.com/'+e.repo.toLowerCase()+'/blob/'+e.commit+'/'))
    assert.match(e.source,/#L\d+(?:-L\d+)?$/)
    assert.ok(e.refs.every(x=>x.toLowerCase().startsWith('https://github.com/'+e.repo.toLowerCase()+'/blob/'+e.commit+'/')))
  }
  if(e.licenseUrl)assert.ok(e.licenseUrl.toLowerCase().startsWith('https://github.com/'+e.repo.toLowerCase()+'/blob/'+e.commit+'/'))
  return e
}
function fromAB(repo,e){
  const id=e.group+'/'+e.id,commit=e.upstream.split('/')[6]
  const fixed=e.kind==='有源码出处'
  const related=supplementary(e.group).filter(r=>r&&r.source===repo&&(r.version===commit||r.commit===commit||r.url===e.upstream))
  const r=related.find(r=>r.id===e.id&&(r.url===e.upstream||r.observed===e.observation))
  const links=related.flatMap(a=>Array.isArray(a.files)?a.files:[]).filter(f=>f.url===e.upstream.split('#')[0])
  const refs=new Set([e.upstream])
  if(fixed){
    for(const f of links)for(const u of f.links||f.anchors?.map(a=>f.url+a)||[])if(/#L\d+(?:-L\d+)?$/.test(u))refs.add(u)
    if(selection[id]){
      for(const s of related){
        for(const f of s.files||[]){
          if(!/\.(ts|tsx|js|cs|c|cpp|gd|html)$/i.test(f.path)||/audio-director|FarmWater|brains\.ts|scoring\.ts/.test(f.path))continue
          for(const u of f.links||[])if(/#L\d+(?:-L\d+)?$/.test(u))refs.add(u)
        }
      }
    }
  }
  if(fixed){
    const [lo,hi]=e.upstream.split('#L')[1].split('-L').map(Number)
    assert.ok(links.some(f=>f.http===200&&/^[a-f0-9]{64}$/.test(f.sha256)&&lo>0&&lo<=(hi||lo)&&(hi||lo)<=f.lines),'缺摘要或行数不符 '+id)
  }
  const permission=!e.licenseUrl||e.family==='未确认'?'pending':
    /仅|另|未定|范围待定|Companion|Noncommercial|可选|汇编|文件标注|多项|项目声明|或 MIT/.test(e.license)?'review':'proof'
  const proposal=[r?.proposal,r?.decision,r?.trial].find(t=>typeof t==='string'&&t.length)
  const method=fixed?(proposal||e.check||'原记录未给出新值。只选一个已列条件做前后对照。'):'先核对固定实现文件与许可，暂不据此调参。'
  const symbol=typeof r?.symbol==='string'?r.symbol:''
  return card({id,repo,commit,engine:e.engine,status:fixed?'fixed':'lead',role:e.role,topic:e.topic,tags:e.tags,
    tracks:[],devices:fixed?deviceHints((e.title+' '+e.observation).toLowerCase()):[],title:e.title,
    principle:fixed?(e.title.length<4&&e.observation.split(/[。，]/)[0].length<=40?e.title+' · '+e.observation.split(/[。，]/)[0]:e.title):'线索待查 · '+e.title,observation:e.observation,parameter:method,symbol,
    risk:e.boundary,check:e.check||'',source:e.upstream,refs:[...refs],digest:links.at(0)?.sha256||'',
    license:e.license,licenseStatus:permission,licenseUrl:e.licenseUrl,scope:e.scope||'只记录代码许可。素材、依赖、字体、商标及引擎另核。'})
}
function fromAC(r){
  const [title,tag,principle]=ac[r.id]
  const links=r.files.flatMap(f=>f.links).filter(h=>!(/\.md#/.test(h)))
  return card({id:'control-portability/'+r.id,repo:r.source,commit:r.version,engine:r.engine,status:'fixed',
    role:r.kind==='游戏'?'游戏记录':'工具与组件',topic:'改版复验',tags:[tag],tracks:['replay'],devices:['logic'],title,
    principle,observation:r.observed,parameter:r.check,symbol:'',risk:r.limit,check:r.check,source:links[0],refs:links,
    digest:r.files[0].sha256,license:r.license.code,licenseUrl:r.license.evidence.url,licenseStatus:'proof',scope:r.license.assets})
}
const entries=[...atlas.rows.flatMap(r=>r.entries.map(e=>fromAB(r.name,e))),...portable.candidates.map(fromAC)]
assert.equal(new Set(entries.map(e=>e.id)).size,entries.length)
assert.ok(rank.every(id=>entries.some(e=>e.id===id&&e.status==='fixed')))
const sort=e=>rank.includes(e.id)?rank.indexOf(e.id):e.status==='lead'?300:e.tracks.length?100:200
entries.sort((a,b)=>sort(a)-sort(b))
const catalog={version:1,entries}
const {summary}=createIndex(catalog)
assert.equal(summary.repos,atlas.summary.total+portable.candidates.length)
const check=process.argv.includes('--check')
const emit=(fileName,contents)=>{
  if(check)assert.ok(read(fileName)===contents,'需复查 '+fileName)
  else writeFileSync(file(fileName),contents)
}
const packed=JSON.stringify(catalog)
emit('catalog.json',packed+'\n')
emit('inventory.json',JSON.stringify({summary,inputs,curated:rank.length},null,2)+'\n')
const safe=packed.replaceAll('<','\\u003c')
const code=['api.mjs','probes.mjs','view.js'].map(n=>read(n).replace(/^export /gm,'')).join('\n')
const page=read('page.html.in').replace('/*DATA*/',()=>safe).replace('/*APP*/',()=>code)
emit('index.html',page)
console.log(summary,check?'已核对':'已生成')
