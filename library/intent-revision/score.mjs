import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {reviseIntent} from './index.mjs'
export const file=f=>new URL(f,import.meta.url)
export const read=f=>readFileSync(file(f),'utf8')
export const sha=s=>createHash('sha256').update(s).digest('hex')
export const cases=JSON.parse(read('cases.json'))
export function misses(row,r){
 const reasons=[]
 const {raw,group,need,old,avoid,scoped}=row
 if(group==='hold'){
    if(r.text!==raw||!r.unresolved.length)reasons.push('应先问')
    return reasons
 }
 if(group==='neutral'){
    if(r.text!==raw||r.unresolved.length||r.discarded.length||r.avoid.length)reasons.push('误改')
    return reasons
 }
 if(r.unresolved.length)reasons.push('多问')
 for(const k of need)if(!r.text.includes(k))reasons.push('丢失 '+k)
 for(const k of old)if(!r.discarded.some(x=>x.includes(k))||r.text.includes(k))reasons.push('错留 '+k)
 if(JSON.stringify(avoid)!==JSON.stringify(r.avoid))reasons.push('全局排除不符')
 for(const k of avoid)if(r.text.includes(k))reasons.push('禁项进入正向 '+k)
 const tags=r.roles.map(f=>(f.slot??'*')+'.'+f.kind+'='+f.text+(f.to?'>'+f.to:''))
 for(const k of scoped)if(!tags.includes(k))reasons.push('遗漏 '+k)
 return reasons
}
export function evaluate(rows){
 const stats={},errors=[]
 for(const row of rows){
   const r=reviseIntent(row.raw)
   const why=misses(row,r)
   const m=stats[row.group]??={pass:0,total:0}
   m.total++
   if(!why.length)m.pass++
   else errors.push({raw:row.raw,why,...r})
 }
 return {stats,errors}
}
export function report(){
 const result=evaluate(cases)
 console.log(result.stats)
 for(const r of result.errors)console.log(r.raw,'→',r.text,'/',r.avoid.join('|'),r.discarded.join('|'),r.why.join('|'))
 if(process.argv.includes('--first'))writeFileSync(file('first.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
}
if(import.meta.main)report()
