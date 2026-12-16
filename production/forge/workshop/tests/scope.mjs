// 只做全库标签计数，标签共现不给任何条目自动分配 engine。
import {records} from '../../../../library/live-catalog.mjs'
import {writeFileSync} from 'node:fs'
const routes={
  pulse:{tags:['农场模拟','种植灵作','农场管理','采集制作'],related:['制作','农业','管理','生活模拟','挂机游戏']},
  switch:{tags:['商店管理','生产订单','订单与手作服务','工坊订单'],related:['制作','库存管理','时间管理','经济','生活模拟']},
  sweep:{tags:['基地建设','资源生产','基地扩建','基地建造','工厂与自动化'],related:['制作','资源管理','自动化','城市营造','即时战略','塔防']}
}
const count=(list,tags)=>Object.fromEntries(tags.map(t=>[t,list.filter(r=>r.play.includes(t)).length]))
const union=new Set()
const totals={records:records.length,automaticAssignments:0}
for(const [name,{tags,related}] of Object.entries(routes)){
  const rows=records.filter(r=>tags.some(t=>r.play.includes(t)))
  for(const r of rows)union.add(r)
  totals[name]={any:rows.length,tags:count(rows,tags),also:count(rows,related)}
}
totals.unique=union.size
console.log(totals)
if(process.argv.includes('--record'))writeFileSync(new URL('../evidence/scope.json',import.meta.url),JSON.stringify(totals,null,2)+'\n')
