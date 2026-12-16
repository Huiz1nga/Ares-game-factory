import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {combine,sha} from './merge.mjs'
const at=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(at(name),'utf8').replaceAll('\r\n','\n')
const check=process.argv.includes('--check')
function output(name,s){
  if(check)assert.ok(read(name)===s,name+' 需要复核')
  else writeFileSync(at(name),s)
}
const {catalog,report}=combine(read('../../play-controls/records.json'),read('../../play-controls/verified.json'))
const sources={
  input:['control-portability/input',0],
  beat:['ab/offset',1],
  vendor:['play-controls/vendor',0],
  preview:['regimes/reg-preview',2],
  keys:['playbook/pb-232',0],
  stick:['play-controls/stick',0],
  button:['playbook/pb-253',0],
  pickup:['play-controls/pickup',0],
  walk:['play-controls/walk',0],
  jump:['ab/rise',0],
  steer:['transfer/d-wheel',0],
  order:['scale/market-lot',1],
  queue:['play-controls/queue',0],
  repeat:['scale/repeat-turn',0],
  turn:['scale/turn-quota',1]
}
const refs=Object.fromEntries(Object.entries(sources).map(([k,[id,i]])=>{
  const e=catalog.entries.find(e=>e.id===id)
  assert.ok(e&&e.status==='fixed'&&e.licenseStatus==='proof'&&e.licenseUrl)
  const url=e.refs[i]
  assert.ok(url?.startsWith('https://github.com/'+e.repo+'/blob/'+e.commit+'/'))
  return [k,[id,url,e.license,e.licenseUrl,e.observation]]
}))
const source=read('advice.in').replace('/*REFS*/',()=>JSON.stringify(refs))
const packed=JSON.stringify(catalog)
report.hashes.base=sha(read('../catalog.json'))
report.hashes.combined=sha(packed+'\n')
report.hashes.advice=sha(source)
report.note={references:Object.keys(refs).length,bytes:Buffer.byteLength(source),gzip:gzipSync(source).length}
output('index.mjs',source)
output('catalog.json',packed+'\n')
const code=[read('../api.mjs'),read('../probes.mjs'),read('../view.js'),source,read('preview.js')].map(s=>s.replace(/^export /gm,'')).join('\n')
const page=read('../page.html.in')
  .replace('造场 · 玩法依据查询','造场 · 合并查询与制作单')
  .replace('离线查询　/　只读','合并索引　/　只读')
  .replace('</style>',read('preview.css')+'\n</style>')
  .replace('<button data-track="replay">改版后复验</button>','<button data-track="replay">改版后复验</button><button data-track="本批核验">本批核验 8 仓</button>')
  .replace('<div id="probe"',read('preview.in')+'\n<div id="probe"')
  .replace('/*DATA*/',()=>packed.replaceAll('<','\\u003c'))
  .replace('/*APP*/',()=>code)
output('index.html',page)
report.htmlBytes=Buffer.byteLength(page)
output('inventory.json',JSON.stringify(report,null,2)+'\n')
console.log(check?'已对齐':'已生成',report.after.repos,'仓',report.after.entries,'条',report.matched,report.note)
