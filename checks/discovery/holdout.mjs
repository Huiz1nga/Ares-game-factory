import fs from 'node:fs'
import {search,games} from '../../library/explore.mjs'
import {createHash} from 'node:crypto'
const bank=fs.readFileSync(new URL('./holdout.json',import.meta.url),'utf8')
const rows=JSON.parse(bank.replace(/^\uFEFF/,'')).map(q=>{
 const out=search(q.query),top=out.slice(0,5)
 const resolved=q.id||({'仙剑奇侠传三':'classic-pal3','愤怒的小鸟':'classic-angrybirds'})[q.answer]
 const hit=out.findIndex(g=>g.id===resolved)
 return {...q,resolved,available:!!resolved&&games.some(g=>g.id===resolved),rank:hit===-1?null:hit+1,top:top.map(g=>g.title)}
})
const report={sha256:createHash('sha256').update(bank).digest('hex'),total:rows.length,available:rows.filter(g=>g.available).length,first:rows.filter(g=>g.rank===1).length,top5:rows.filter(g=>g.rank&&g.rank<=5).length,rows}
const data=JSON.stringify(report,null,2)+'\n'
const file=new URL(process.argv.includes('--freeze')?'./holdout-initial.json':'./holdout-current.json',import.meta.url)
fs.writeFileSync(file,data,{flag:process.argv.includes('--freeze')?'wx':'w'})
console.log([report.total,report.available,report.first,report.top5])
for(const item of rows)if(item.rank!==1)console.log(item.query,item.answer,item.id,item.rank,item.top.slice(0,2))
