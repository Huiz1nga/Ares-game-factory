// Diagnostic adjunct only. Both preselected tapes always run, neither can rescue the first outcome.
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {mounted,clockTrace} from '../bridge/clock.mjs'
import {must,loadOne,sha,root} from '../bridge/plan.mjs'
export function spacing(api,f,c){
  must(typeof api.clockRate==='function','missing clockRate')
  const story=c.engine==='story'
  must(story||(c.engine==='idle'&&c.pattern==='pulse'),'no paired spacing diagnostic')
  function observe(line){
    const tape=line.concat(Array((story?32:65)-line.length).fill(0))
    let g
    const raw=mounted(api,x=>(g=f(x)),c,tape,{cap:tape.length})
    const end=g.snapshot()
    const received=raw.actual.filter((m,i)=>m&16&&!(raw.actual[i-1]&16)).length
    const events=story?{window:end.confirmWindow,phase:end.phase,cancelled:end.cancelled,
      actor:end.actor,history:end.history.length,selected:end.selected}:{taps:end.taps,bursts:end.bursts,charge:end.charge,heat:end.heat}
    return {tape:clockTrace(raw),received,events}
  }
  const tight=observe(story?[16,2]:[16,0,0,16,0,0,18])
  const spaced=observe(story?[16,0,0,2]:[16,0,0,0,16,0,0,0,18])
  return {tight,spaced,merged:story?tight.tape.actual[0][0]===18:tight.received<3,
    split:story?spaced.tape.actual[0][0]===16:spaced.received===3,
    diff:story?tight.events.phase!==spaced.events.phase:tight.events.bursts!==spaced.events.bursts}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  must(process.argv.length===2||process.argv.length===3&&process.argv[2]==='--record','usage')
  const {shell}=await import('./run.mjs')
  const api=await shell(),sources=api.files.slice(),rows=[]
  for(const engine of ['story','idle']){
    const {api:m,hash,rel}=await loadOne('production/forge/'+engine+'/index.mjs')
    sources.push({rel,hash})
    for(const pattern of engine==='story'?['sweep','switch','pulse']:['pulse'])
    for(const feel of ['flow','snap','weight'])for(const tempo of ['steady','think','watch','strike','quick','relaxed']){
      const config={engine,pattern,feel,tempo,world:'alpine',difficulty:'normal',seed:42,target:5}
      rows.push({config,...spacing(api,m.createScene,config)})
    }
  }
  const changed=sources.filter(x=>!x.hash||sha(readFileSync(new URL(x.rel,root)))!==x.hash)
  const stat={total:rows.length,merged:rows.filter(r=>r.merged).length,split:rows.filter(r=>r.split).length,
    diff:rows.filter(r=>r.diff).length,drift:rows.filter(r=>r.tight.tape.drift.length||r.spaced.tape.drift.length).length}
  console.log(stat)
  for(const {config:c,tight:a,spaced:b,merged} of rows)if(merged)
    console.log(c.engine,c.pattern,c.feel,c.tempo,a.tape.actual.slice(0,4),a.events,b.events)
  if(process.argv[2]){
    must(!changed.length,'source drift')
    const record={synthetic:true,at:new Date().toISOString(),sources,stat,rows}
    writeFileSync(new URL('spacing-d.json',import.meta.url),JSON.stringify(record)+'\n',{flag:'wx'})
  }
}
