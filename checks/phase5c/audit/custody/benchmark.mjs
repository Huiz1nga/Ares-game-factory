// No real catalogue selection. Exercise the actual restricted loader and one synthetic non-member per slot.
import {openRestricted,graph} from '../commons/isolate.mjs'
import {digest,must} from '../bridge/plan.mjs'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
export async function benchmark(){
  const f=graph(true)
  const result=[]
  for(const width of [1,2,3,4]){
    const t=performance.now(),times=[]
    for(let j=0;j<2;j++)await Promise.all(Array.from({length:width},async(_,i)=>{
      const start=performance.now(),child=openRestricted(f,{live:true})
      try{
        await child.ready()
        const ready=performance.now()
        const row=await child.runOnce([0,1,2].map(n=>'@custody-fictitious-'+[width,j,i,n].join('-')))
        must(!row.D?.bound&&!row.plan?.eligible,'unexpected mock binding')
        times.push({boot:Math.round(ready-start),total:Math.round(performance.now()-start)})
      }finally{await child.close()}
    }))
    const ms=Math.round(performance.now()-t)
    result.push({width,count:times.length,ms,perRow:Math.round(ms/times.length),slowest:Math.max(...times.map(x=>x.total)),times})
  }
  return {mode:'synthetic-nonmembers',at:new Date().toISOString(),node:process.version,files:Object.keys(f).length,
    source:digest(f),drift:digest(f)!==digest(graph(true)),result}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  try{
    const b=await benchmark()
    console.log(b)
    if(process.argv[2]==='--record')writeFileSync(new URL('startup.json',import.meta.url),JSON.stringify(b,null,2)+'\n',{flag:'wx'})
  }catch{console.error('受限进程启动检查未完成。');process.exitCode=1}
}
