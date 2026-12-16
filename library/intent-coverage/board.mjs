// Display-only join. Titles are added here, after all classifications.
import {records} from '../live-catalog.mjs'
import {read,json,publish} from './input.mjs'
import assert from 'node:assert/strict'
const tab=name=>read(name+'.tsv').trimEnd().split('\n').slice(1).map(x=>x.split('\t'))
const titles=new Map(records.map(r=>[r.id,r.title]))
const readouts=new Map(tab('review').filter(r=>r[0][0]==='S').map(x=>[x[1],x]))
const pilot=new Map(tab('dispatch').filter(x=>x[11]==='true').map(x=>[x[1],x[0]]))
const bottleneck=new Map(tab('priority').map(x=>[x[0],x[2]]))
const opportunities=tab('direct')
const labels={crew:'小队调度',growth:'局内叠加',field:'野外补给',deduce:'证据推理',network:'生产运输'}
const why={loop:'类型与行动都在',competing:'有其他主线线索','missing-detail':'只有类型证据',prompt:'系统要求确认',fragment:'只有局部线索',unsupported:'证据未对上',variant:'玩法变体不符','not-leading':'可能是支线','no-offer':'无候选'}
const offered={pass:'通过',confirm:'需确认','':'缺失'}
const variants=json('stamp.json').current
const out=[['作品','记录','系统状态','原首项做什么','首项复核结论','规则依据','复读说明','缺失决策分类','先看已有备选','应提示无法完整沿用','可试验方向 P','仍需澄清 Q','调度补充票号','主审票号','资料页','商店补充页']]
for(const [id,head,gate,,,reason,,conclusion,warnings,alt,,,tickets,url,steam] of tab('works')){
 const [engine,pattern]=head.split('.')
 const review=readouts.get(id)
 const list=k=>opportunities.filter(x=>x[1]===id&&x[3]===k).map(x=>labels[x[2]]+' '+x[0]).join('、')
 assert.ok(titles.get(id)&&why[reason]&&offered[gate])
 out.push([titles.get(id),id,offered[gate],head?variants[engine].variants[pattern]:'',conclusion,why[reason],review?.[5],bottleneck.get(review?.[0]),alt,warnings,list('P'),list('Q'),pilot.get(id),tickets,url,steam])
}
assert.equal(out.length,3342)
assert.equal(out.slice(1).filter(x=>x[10]).length,67)
assert.equal(out.slice(1).filter(x=>x[12]).length,21)
// Excel-safe cells. Leave the UTF-8 text as plain values.
const cell=x=>String(x??'').replace(/[\t\r\n]/g,' ').replace(/^(?=\s*[+\-=@])/,"'")
publish('board.tsv',out.map(row=>row.map(cell).join('\t')).join('\n'),process.argv[2]==='--lock')
console.log('board rows',out.length-1)
