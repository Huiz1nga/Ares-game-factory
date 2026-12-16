import {must,issue,clean,digest} from './plan.mjs'

// Host owns the private frame. Every claim is durable before candidate execution.
// No indices, vault references, judge messages or scores are passed to runOnce.
// Existing claims without output are quarantined on resume, never re-issued.
export async function dispatch({size=1000,concurrency=4,read,ledger,open,timeoutMs=30000}){
  must(Number.isInteger(size)&&size>=1&&size<=1000&&Number.isInteger(concurrency)&&concurrency>=1&&concurrency<=8,'batch bounds')
  const results=Array(size)
  let next=1
  async function lane(){
    let client
    try{
      while(true){
        const n=next++
        if(n>size)return
        const existing=await ledger.find(n)
        if(existing){
          if(existing.identity)must(existing.identity===digest(await read(n)),'different frozen question')
          results[n-1]=existing.result??{n,issues:[issue('batch','orphan_claim')]}
          must(results[n-1].n===n,'ledger index mismatch')
          continue
        }
        const ids=await read(n)
        await ledger.claim(n,ids)
        let timer,r
        try{
          if(!client)client=await open()
          r=await Promise.race([
            client.runOnce(structuredClone(ids)),
            new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('worker deadline')),timeoutMs)})
          ])
          must(r&&Array.isArray(r.issues),'worker format')
          r={...r,n}
        }catch(e){
          r={n,issues:[issue('worker',clean(e))]}
          await client?.close()
          client=null
        }finally{clearTimeout(timer)}
        await ledger.record(n,r)
        results[n-1]=r
      }
    }finally{await client?.close()}
  }
  await Promise.all(Array.from({length:Math.min(size,concurrency)},lane))
  must(results.length===size&&Array.from(results).every((r,i)=>r?.n===i+1),'batch incomplete')
  return results
}
export function scratchLedger(){
  const claims=new Map()
  return {
    find:n=>claims.get(n),
    claim:n=>{must(!claims.has(n),'duplicate claim');claims.set(n,{})},
    record:(n,result)=>{must(claims.has(n)&&!claims.get(n).result&&n===result.n,'unexpected result');claims.set(n,{result})}
  }
}

