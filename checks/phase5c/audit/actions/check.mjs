// Public calibration, no reference IDs. Only direct source modules, never app logs, tests or blind samples.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {hash} from '../draw.mjs'
import {current,pending,contracts,validate,rules,ensure} from './contracts.mjs'
import {presets,prototypes,decision,tapProbe} from './drivers.mjs'
import {probe} from './probe.mjs'
import {effects} from './reduce.mjs'
import {visual} from './visual.mjs'
import {change} from './events.mjs'
const mode=process.argv[2]??'check'
ensure(['check','logic','capture'].includes(mode)&&process.argv.length<=3,'unknown option')
const output={label:'open synthetic calibration only',reviewedSource:false,blindRun:false,protocol:rules.id,
  node:process.version,createdUTC:new Date().toISOString(),engines:{}}
const sources={},cases=[],results=new Map()
const listed=[...current,...pending]
const path=e=>new URL('../../../../production/forge/'+e+'/index.mjs',import.meta.url)
const issue=e=>String(e.message).replace(/[\r\n].*/,'').slice(0,100)
for(const engine of listed){
  const entry=output.engines[engine]={mode:contracts[engine].mode,scope:current.includes(engine)?'existing':'in-progress'}
  if(!existsSync(path(engine))){entry.error='not available';continue}
  try{
    const source=readFileSync(path(engine),'utf8')
    entry.source=hash(source)
    ensure(!/import\s*[\s({]|fetch\s*\(|XMLHttpRequest|WebSocket|<\/script|eval\s*\(/i.test(source),'nonlocal module')
    const {createScene}=await import(path(engine))
    const pattern=presets[engine]??prototypes[engine]??'sweep'
    const config={engine,pattern,world:'alpine',feel:'flow',difficulty:'normal',seed:42,target:5}
    entry.config=config
    const g=createScene(config)
    const initial=validate(engine,g.snapshot())
    let s=initial,n=0,prev=0
    const ctx={}
    for(const m of tapProbe.slice(0,120)){
      if(s.status!=='playing')break
      g.step(1/60,Object.fromEntries(['left','right','up','down','action'].map((k,i)=>[k,!!(m&1<<i)])))
      const after=validate(engine,g.snapshot())
      ctx.tick=++n;ctx.edge=!!(m&16)&&!(prev&16);ctx.action=!!(m&16)
      change(engine,s,after,ctx);prev=m;s=after
    }
    g.reset()
    ensure(JSON.stringify(g.snapshot())===JSON.stringify(initial),'opening mismatch')
    entry.contractTicks=n
    if(!presets[engine]&&!prototypes[engine])continue
    const r=probe(createScene,config,decision(engine))
    results.set(engine,r)
    const {signal,inputs,...publicProbe}=r
    entry.action={...publicProbe,inputRLE:inputs.reduce((list,m)=>{
      if(list.at(-1)?.[0]===m)list.at(-1)[1]++
      else list.push([m,1])
      return list
    },[])}
    if(mode!=='logic'){
      sources[engine]=source
      cases.push([r.config,r.controls.world])
    }
  }catch(e){entry.error=issue(e)}
}
if(cases.length){
  function inspect(batch){
    const subset=Object.fromEntries(batch.map(([c])=>[c.engine,sources[c.engine]]))
    try{
      for(const v of visual(batch,subset)){
        const e=output.engines[v.engine]
        e.visual=v
        e.controlsObserved=effects(results.get(v.engine),v)
      }
    }catch(e){for(const [c] of batch)output.engines[c.engine].visualError=issue(e)}
  }
  const group=cases.filter(([c])=>presets[c.engine])
  if(group.length)inspect(group)
  // In-progress modules can have missing painters. Keep their errors separate.
  for(const pair of cases.filter(([c])=>prototypes[c.engine]))inspect([pair])
}
for(const [engine,r] of Object.entries(output.engines)){
  if(r.source&&hash(readFileSync(path(engine),'utf8'))!==r.source)r.invalidated='changed during calibration'
  console.log(engine,JSON.stringify({ticks:r.contractTicks,actionFrames:r.action?.frameCount,controls:r.controlsObserved,
    issue:r.invalidated??r.error??r.visualError}))
}
if(mode==='capture')writeFileSync(new URL('observations.json',import.meta.url),JSON.stringify(output,null,2)+'\n',{flag:'wx'})
if(current.some(k=>{
  const v=output.engines[k]
  return v.error||v.invalidated||v.visualError||!v.contractTicks||presets[k]&&!v.action
}))process.exitCode=1
