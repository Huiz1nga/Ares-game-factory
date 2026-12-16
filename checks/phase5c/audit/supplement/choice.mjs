// Independent story risk control. A fixed metronome never reads the visible choice or clue.
import {mounted,clockTrace,verifyReplay} from '../bridge/clock.mjs'
import {loadOne,sha,root,must} from '../bridge/plan.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
export function fixedChoice(api,f,c,paired=false){
  must(c.engine==='story'&&typeof api.clockRate==='function','unavailable story clock')
  function control(key){
    let g
    const tape=Array.from({length:320},(_,i)=>i%32===0?16:i%64===56?key:0)
    if(key)tape.unshift(key,0,0,0)
    const raw=mounted(api,x=>(g=f(x)),c,tape,{cap:tape.length})
    const s=g.snapshot()
    return {trace:clockTrace(raw),repeat:verifyReplay(api,f,c,raw),history:s.history.map(x=>x.actor),
      stock:s.committed,clues:s.clues}
  }
  const automatic=control(0),other=control(2)
  const left=paired?control(1):undefined
  const directionEffect=left?JSON.stringify([left.stock,left.clues])!==JSON.stringify([other.stock,other.clues]):null
  return {automatic,other,...(left?{left,directionEffect}:{}),confirmationOnly:automatic.trace.status==='won',
    consequence:JSON.stringify([automatic.stock,automatic.clues])!==JSON.stringify([other.stock,other.clues])}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  must(process.argv.length===2||process.argv.length===3&&process.argv[2]==='--record','usage')
  const {shell}=await import('./run.mjs')
  const api=await shell(),{api:m,hash,rel}=await loadOne('production/forge/story/index.mjs')
  const sources=api.files.concat({rel,hash}),rows=[]
  for(const pattern of ['sweep','switch','pulse'])for(const feel of ['flow','snap','weight'])
  for(const tempo of ['steady','think','watch','strike','quick','relaxed']){
    const config={engine:'story',world:'alpine',pattern,feel,tempo,seed:42,difficulty:'normal',target:5}
    rows.push({config,...fixedChoice(api,m.createScene,config)})
  }
  const stat=['sweep','switch','pulse'].map(pattern=>{
    const a=rows.filter(r=>r.config.pattern===pattern)
    return {pattern,items:a.length,automatic:a.filter(r=>r.confirmationOnly).length,other:a.filter(r=>r.other.trace.status==='won').length,
      consequence:a.filter(r=>r.consequence).length,missing:a.filter(r=>!r.automatic.repeat||!r.other.repeat||
        r.automatic.trace.drift.length||r.other.trace.drift.length).length}
  })
  console.log(stat)
  if(process.argv[2]){
    must(sources.every(x=>sha(readFileSync(new URL(x.rel,root)))===x.hash),'source drift')
    writeFileSync(new URL('choice-d.json',import.meta.url),JSON.stringify({synthetic:true,at:new Date().toISOString(),sources,stat,rows})+'\n',{flag:'wx'})
  }
}
