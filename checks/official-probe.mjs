import {records} from '../library/live-catalog.mjs'
import {writeFile,mkdir} from 'node:fs/promises'
const base='http://127.0.0.1:47361/covers/'
const map=await (await fetch(base+'index.json')).json()
const list=records.filter(g=>g.sequence||g.series==='极限竞速 地平线'||g.series==='地平线'||g.origin==='guide'||['lore-space-marine-ii','lore-no-mans-sky','west-cyberpunk-2077','fill-warcraft-3-frozen-throne','west-starcraft','west-warcraft-3'].includes(g.id))
const out=[]
let n=0
async function run(){
 while(n<list.length){
  const g=list[n++]
  if(!map[g.id]){out.push({id:g.id,status:'no-source'});continue}
  const r=await fetch(base+g.id+'.jpg',{method:'HEAD',signal:AbortSignal.timeout(30000)})
  out.push({id:g.id,status:r.status,mime:r.headers.get('content-type')})
  await new Promise(resolve=>setTimeout(resolve,180))
 }
}
await Promise.all(Array.from({length:4},run))
const ok=out.filter(x=>x.status===200&&x.mime?.startsWith('image/')).length
const report={entries:records.length,matched:records.filter(g=>map[g.id]).length,requested:list.length,ok,checks:out.sort((a,b)=>a.id.localeCompare(b.id))}
await mkdir('.local/covers',{recursive:true})
await writeFile('.local/covers/verified.json',JSON.stringify(report,null,2)+'\n')
console.log('requested',list.length,'ok',ok,'missing',out.filter(x=>x.status!==200).map(x=>x.id))
