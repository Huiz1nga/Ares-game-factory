// 仅拼接本目录的原创程序和中文观察摘要。每个输出文件均可单独移动。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { axes, bands, match } from './model.mjs'
import { probe } from './probes.mjs'
const file=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(file(name),'utf8').replaceAll('\r\n','\n')
const verify=process.argv.includes('--check')
function out(name,content){
  if(verify){
    if(read(name)!==content)throw Error(name+' 与源文件不一致')
  }else writeFileSync(file(name),content)
}
const data=JSON.parse(read('records.json'))
const rows=data.candidates
const summary=rows.map(r=>{
  const t=r.trial
  const fileLinks=(f,desc)=>f.links.map((url,i)=>'['+desc+' L'+f.ranges.split(',')[i]+']('+url+')').join(' · ')
  const links=r.files.map(f=>fileLinks(f,f.path)).join(' · ')
  const values=t.values.map((x,i)=>{
    if(probe(r.id,x)!==!i)throw Error(r.id)
    return x+' '+t.unit+' → '+t.predictions[i]
  }).join('，')
  return [
    '### '+r.id+' · '+r.title+'（'+r.axis+'）',
    '**'+({game:'游戏',demo:'演示',tool:'工具'})[r.kind]+' · '+r.engine+'**　'+r.source+' @ `'+r.version.slice(0,12)+'`',
    r.observed+'　`'+r.symbol+'`',
    links,
    '**独立推演**　'+t.hold+'。只改 '+t.parameter+'，'+values+'。'+t.basis,
    '**边界**　'+r.limit+'　'+fileLinks(r.overview,'项目说明')+' · '+fileLinks(r.license.evidence,r.license.code),
  ].join('\n\n')
})
out('SOURCES.md',['# 动作选择的 44 组对照',data.scope,
'版本以完整链接和 records.json 内的 40 位提交号为准。上游观察、局部推演与六个互动实验各自有独立条件。行号只定位到证据。文内游戏、工具和演示按公开用途归类，未运行原仓。',
...summary].join('\n\n').replaceAll('。。','。')+'\n')
if(!verify)mkdirSync(file('play/'),{recursive:true})
const source=read('template.html')
  .replace('/*MODEL*/',()=>read('model.mjs').replaceAll('export ',''))
  .replace('/*ART*/',()=>read('art.js'))
  .replace('/*EVENTS*/',()=>read('ui.js'))
for(const id of ['',...axes.map(s=>s.id)]){
  const refs=new Set(axes.filter(s=>!id||id===s.id).flatMap(s=>s.links))
  const notes=Object.fromEntries([...refs].map(k=>{
    const row=rows.find(r=>r.id===k)
    return [k,k+' · '+row.title+'　'+row.observed]
  }))
  const setup='const standalone='+JSON.stringify(id)+',references='+JSON.stringify(notes).replaceAll('<','\\u003c')
  out(id?'play/'+id+'.html':'lab.html',source.replace('/*SETUP*/',()=>setup))
}
out('examples.json',JSON.stringify(axes.map(s=>({
  id:s.id,measure:s.metric,parameter:s.label,unit:s.unit,actions:s.actions,
  reference:s.links,scope:s.boundary,groups:[match(s.id,s.a),match(s.id,s.b)],bands:bands(s.id)
})),null,2)+'\n')
console.log(verify?'产物一致':'已写入',rows.length,'条证据、',axes.length,'个单页和合集')
