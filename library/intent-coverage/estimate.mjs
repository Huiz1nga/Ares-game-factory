import assert from 'node:assert/strict'
import {read,json,digest,protocol,publish} from './input.mjs'
import {cases} from './blind.mjs'
const f=json('matrix.json'),stamp=json('stamp.json')
assert.equal(digest(f),stamp.sha256)
const rows=new Map(f.map(r=>[r.id,r]))
const labels=new Map()
for(const file of ['strong.txt','families.txt']){
  for(const line of read(file).trim().split('\n')){
    const [ticket,mark,...notes]=line.split(' ')
    assert.ok(!labels.has(ticket)&&notes.length&&mark.length===1)
    labels.set(ticket,{mark,note:notes.join(' ')})
  }
}
assert.equal(labels.size,cases.length)
const reviewed=cases.map(x=>{
  const {mark,note}=labels.get(x.ticket)
  assert.ok((x.direction==='current'?'CSUX':'YNU').includes(mark))
  return {...x,mark,note}
})
const strong=reviewed.filter(x=>x.direction==='current')
const index=new Map(strong.map(x=>[x.id,x]))
const histogram=(xs,fn)=>xs.reduce((o,x)=>{const k=fn(x);o[k]=(o[k]||0)+1;return o},{})
const unique=xs=>[...new Set(xs.map(x=>x.id))].map(id=>rows.get(id))
const boundary=['multi','realtime','physics','world']
const warn=(xs)=>Object.fromEntries(boundary.map(k=>[k,xs.filter(x=>x.warn[k]).length]))
const families=protocol.directions
const incoming=reviewed.filter(x=>x.stratum==='positive')
const supported=incoming.filter(x=>x.mark==='Y')
const qualified=supported.filter(x=>!rows.get(x.id).altCore.length&&!['C','U'].includes(index.get(x.id)?.mark))
const filtered=(xs,d)=>xs.filter(x=>x.direction===d)
const intersect=(xs,ys)=>xs.filter(x=>ys.some(y=>y.id===x.id))
function totals(tickets){
  const xs=unique(tickets)
  return {tickets:tickets.length,distinct:xs.length,byFirst:histogram(xs,x=>x.grade),byEngine:histogram(xs,x=>x.first?.engine||'none'),
    gate:histogram(xs,x=>x.first?.decision||'none'),warnings:warn(xs),
    noWarning:xs.filter(x=>!Object.keys(x.warn).length).length,
    noMultiOrRealTime:xs.filter(x=>!x.warn.multi&&!x.warn.realtime).length,
    strongSecondary:xs.filter(x=>index.get(x.id)?.mark==='S').length}
}
const screened=f.filter(x=>x.grade!=='core')
const groups=Object.fromEntries(families.map(d=>{
  const all=f.filter(x=>x.families[d]?.reason==='candidate')
  const neg=reviewed.filter(x=>x.direction===d&&x.stratum==='negative')
  const pos=filtered(incoming,d)
  return [d,{all:all.length,alreadyCore:all.filter(x=>x.grade==='core').length,
    upper:totals(pos),blind:histogram(pos.filter(x=>x.initial),x=>x.mark),audited:histogram(pos,x=>x.mark),
    controls:histogram(neg,x=>x.mark),supported:totals(filtered(supported,d)),net:totals(filtered(qualified,d))}]
}))
const pairwise=[]
for(const [i,d] of families.entries())for(const e of families.slice(i+1)){
  const shared=xs=>intersect(filtered(xs,d),filtered(xs,e)).map(x=>x.ticket)
  pairwise.push({pair:[d,e],upper:shared(incoming),net:shared(qualified)})
}
const risks=x=>Object.keys(x.warn)
const strongClass={C:'复核核心',S:'复核局部',U:'复核未定',X:'复核错向'}
const autoClass={core:'核心待复核',part:'局部或证据未足',analogy:'联想或需确认',empty:'无候选'}
const classify=x=>strongClass[index.get(x.id)?.mark]||autoClass[x.grade]
const combine=dirs=>{
  const chosen=qualified.filter(x=>dirs.includes(x.direction)),upper=incoming.filter(x=>dirs.includes(x.direction))
  return {directions:dirs,reviewedNet:totals(chosen),upper:totals(upper)}
}
const tsv=table=>table.map(row=>row.map(value=>String(value??'').replace(/[\t\r\n]/g,' ')).join('\t')).join('\n')
const str=(r)=>r.first?r.first.engine+'.'+r.first.pattern:''
const riskLabels={multi:'多人协作或对抗',physics:'物理或体感',world:'开放世界',realtime:'实时调度或战斗'}
const marks=(r)=>risks(r).map(k=>riskLabels[k]).join('、')
const trajectory=[['票号','记录','初抽或扩展','审查类别','判读','判断理由','生产首项','旧首项描述','应说明','进入净底数','证据位置']]
for(const x of reviewed){
  const r=rows.get(x.id),s=r.first
  const path=r.families[x.direction]
  trajectory.push([x.ticket,x.id,x.initial?'初抽':'扩展',x.stratum,x.mark,x.note,str(r),s&&stamp.current[s.engine].variants[s.pattern],marks(r),
    qualified.includes(x)?'是':'',JSON.stringify(path?[path.domain,...path.chain]:r.evidence)])
}
const map=[['记录','生产首项','判定','生产置信度','规则分层','规则原因','强证据复核','综合结论','参考边界','其他核心候选','新方向初筛','可补局部净底数','复核票号','关联资料页','核验英文商店页']]
for(const r of f){
  const links=reviewed.filter(x=>x.id===r.id)
  map.push([r.id,str(r),r.first?.decision,r.first?.confidence,r.grade,r.why,index.get(r.id)?.mark,classify(r),marks(r),
    r.altCore.join(','),incoming.filter(x=>x.id===r.id).map(x=>x.direction).join(','),
    qualified.filter(x=>x.id===r.id).map(x=>x.direction).join(','),links.map(x=>x.ticket).join(','),r.source,r.app?'https://store.steampowered.com/app/'+r.app+'/':''])
}
const summary={input:stamp.sha256,labelHash:digest([...labels]),count:f.length,english:f.filter(x=>x.article).length,
 existing:histogram(f,x=>x.grade),confidence:histogram(f,x=>[x.first?.confidence,x.first?.decision,x.grade].join('/')),
 reasons:histogram(f,x=>x.why),adjudication:histogram(f,classify),warnings:warn(f),warningUnion:f.filter(x=>risks(x).length).length,
 possibleRerank:screened.filter(x=>x.altCore.length).length,
 strong:{population:strong.length,marks:histogram(strong,x=>x.mark),byEngine:Object.fromEntries(
 [...new Set(strong.map(x=>str(rows.get(x.id)).split('.')[0]))].map(k=>[k,histogram(strong.filter(x=>rows.get(x.id).first.engine===k),x=>x.mark)])),
 comparison:histogram(strong,x=>x.stratum+'/'+x.mark),initial:histogram(strong.filter(x=>x.initial),x=>x.stratum+'/'+x.mark)},
 groups,pairwise,upper:totals(incoming),supported:totals(supported),net:totals(qualified),
 controls:histogram(reviewed.filter(x=>x.stratum==='negative'),x=>x.mark),reviewCount:reviewed.length,distinctReviewed:unique(reviewed).length}
const save=process.argv[2]==='--lock'
publish('summary.json',summary,save)
publish('works.tsv',tsv(map),save)
publish('review.tsv',tsv(trajectory),save)
const custom=process.argv.slice(2).filter(s=>!s.startsWith('--'))
if(custom.length){
  assert.ok(custom.every(d=>families.includes(d)))
  console.log(combine([...new Set(custom)]))
}else{
  console.log('Scope',summary.count,summary.existing,summary.adjudication,'Strong pass',summary.strong.marks)
  console.table(families.map(d=>{
    const x=groups[d],n=x.net
    return {direction:d,upper:x.upper.distinct,supported:x.supported.distinct,net:n.distinct,
      empty:n.byFirst.empty||0,pass:n.gate.pass||0,confirm:n.gate.confirm||0,noWarning:n.noWarning,withoutMultiRealTime:n.noMultiOrRealTime}
  }))
  console.log('Distinct',summary.upper.distinct,summary.supported.distinct,summary.net)
}
