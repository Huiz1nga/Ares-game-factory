// A first answer is never issued twice. Painting is serialized; missing auxiliary traces cannot abort a batch.
import {launch} from './lane.mjs'
import {digest,must,verify} from './paths.mjs'
import {render,fail} from './screen.mjs'
import {classify,summarize} from './summary.mjs'
import {engines} from './bundle.mjs'
import {mac} from './privacy.mjs'
const err=actionError=>({issues:[],I:{actionError}})
const group=(array,width)=>Array.from({length:Math.ceil(array.length/width)},(_,i)=>array.slice(i*width,(i+1)*width))
async function parallel(work,fn){
  let at=0
  await Promise.all(Array.from({length:4},async()=>{
    for(;;){const n=at++;if(n>=work.length)return;await fn(work[n])}
  }))
}
export async function evaluate({cases,H,next,bad,log,scope,key,synthetic=false,guard=()=>{},progress=()=>{}}){
  must(synthetic?cases.length>=1:cases.length===1000,'case count')
  const names=[...new Set([...engines(H.files),...engines(next.files)])].sort()
  const pairs=[],checks=()=>{guard();verify(H.dir,H.files);verify(next.dir,next.files)}
  checks()
  const results=[]
  for(const pack of group(cases,20)){
    const perPair=pack.map(v=>({token:v.token})),tasks=[]
    const directions=['before','after']
    // Alternate order independently of either outcome. Process each side in isolated single-use workers.
    for(const [i,c] of pack.entries()){
      for(const side of (i%2?directions.toReversed():directions)){
        const bundle=side==='before'?H:next
        const token=mac(key,['case',scope,c.token,side])
        const binding=mac(key,['motion',token,c.request])
        tasks.push({i,c,side,bundle,token,binding})
      }
    }
    await parallel(tasks,async t=>{
      const {c,token,binding,bundle}=t
      must(c.request.op===(synthetic?'invented':'default'),'request type')
      const item=log.start(token,'motion',binding)
      if(item.state==='done'){t.raw=item.value;return}
      let value
      if(item.state==='interrupted')value=err('motion_interrupted')
      else{
        const response=await launch(bundle,c.request)
        value=response.ok?response.row:err(response.error)
      }
      t.raw=log.finish(token,'motion',binding,value)
    })
    for(const side of directions)for(const chunk of group(tasks.filter(t=>t.side===side),5)){
      const work=[]
      for(const t of chunk){
        t.artBinding=digest({source:digest(t.raw),motion:t.binding})
        const exists=log.start(t.token,'paint',t.artBinding)
        if(exists.state==='done')t.result=exists.value
        else if(exists.state==='interrupted'){
          fail(t.raw,'paint_interrupted')
          t.result=log.finish(t.token,'paint',t.artBinding,t.raw)
        }else work.push(t)
      }
      if(work.length){
        try{render(work[0].bundle.dir,work.map(t=>t.raw))}
        catch{for(const t of work)fail(t.raw,'render_cleanup_or_setup')}
        for(const t of work)t.result=log.finish(t.token,'paint',t.artBinding,t.raw)
      }
      for(const t of chunk){
        const affected=side==='after'&&!synthetic?t.c.request.ids.map(k=>bad.has(k)):[false,false,false]
        perPair[t.i][side]=classify(t.result,affected,names)
        results.push([t.token,digest(t.result)])
      }
    }
    pairs.push(...perPair)
    if(pairs.length%100===0)checks()
    if(pairs.length%100===0||pairs.length===cases.length)progress(pairs.length)
  }
  checks()
  must(results.length===cases.length*2&&new Set(results.map(x=>x[0])).size===results.length,'response count')
  const report=summarize(pairs,names,synthetic?cases.length:1000)
  const receipt=mac(key,['terminal',scope]),status=log.start(receipt,'receipt',scope)
  const result={proof:mac(key,results),aggregate:digest(report)}
  if(status.state==='done')must(digest(status.value)===digest(result),'summary drift')
  else log.finish(receipt,'receipt',scope,result)
  return report
}
