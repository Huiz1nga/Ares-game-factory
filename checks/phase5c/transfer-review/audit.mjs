// Independent public-snapshot review. No listeners, page edits, private state or replay writer.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {available,plan,presets,profiles,describe} from '../../../studio/forge/all.mjs'
import {decorate} from '../../../studio/forge/finish.mjs'
import {advanceClock,clockRate,edgeBuffer} from '../../../studio/forge/runtime.mjs'
import {makeDemo} from '../../../studio/forge/lens/index.mjs'
import {games,describeResponse} from '../../../fusion/weave/components.mjs'
import {responseFor} from '../../../fusion/weave/evidence.mjs'
import {explainFeel} from './guidance.mjs'

export const names=available.slice()
export const feels=['snap','flow','weight'],patterns=['sweep','switch','pulse']
export const rates=['steady','watch','think','quick','relaxed','strike']
const entries=names.map(e=>'../../../production/forge/'+e+'/index.mjs')
const scenes=await Promise.all(entries.map(async path=>decorate((await import(path)).createScene)))
export const scene=c=>scenes[names.indexOf(c.engine)](c)
export function recipe(e,feel,tempo){
  const ids=presets[e].slice(0,2)
  const ref=profiles.find(row=>!ids.includes(row.id)&&row.available[2][0]?.feel===feel&&
    row.available[2][0]?.tempo===tempo)
  if(!ref)return null
  return plan([...ids,ref.id])
}
const buttons=['left','right','up','down','action']
export function play(c,demo=makeDemo(c)){
  const g=scene(c),edges=edgeBuffer()
  let debt=0,award=0,steps=0,awards=0,slow=0
  const initial=g.snapshot(),trace=[]
  let s=initial
  for(let t=0;t<demo.frames;t++){
    const input=demo.keys(t),bits=buttons.reduce((v,k,i)=>input[k]?v|1<<i:v,0)
    edges.push(bits)
    const rate=clockRate(c,!!bits,award)
    if(rate===.44)slow++
    award=Math.max(0,award-1000/60)
    debt=advanceClock(debt,rate/60,dt=>{
      const mask=edges.take()
      g.step(dt,{left:!!(mask&1),right:!!(mask&2),up:!!(mask&4),down:!!(mask&8),action:!!(mask&16)})
      steps++
    })
    const now=g.snapshot()
    if(now.score>s.score){award=124;awards++}
    s=now
    trace.push(demo.metric(s))
  }
  return {initial,s,trace,steps,awards,slow}
}

// Standard-speed right for 1/6 s and release for 0.2 s. Hold jump in the
// platform scene to isolate air movement; leave the quest camp before moving.
export function coast(c){
  const g=scene({...c,tempo:undefined})
  const step=(input={})=>g.step(1/60,input)
  const speed=s=>c.engine==='drive'?s.steering:c.engine==='sport'?s.velocity:s.vx
  const position=s=>c.engine==='drive'?s.offset:c.engine==='sport'?(c.pattern==='switch'?s.player:s.aim):s.x
  if(c.engine==='quest'){step({action:true});step()}
  const action=c.engine==='jump'
  for(let i=0;i<10;i++)step({right:true,action})
  const a=g.snapshot()
  for(let i=0;i<12;i++)step({action})
  const b=g.snapshot()
  const round=n=>+n.toFixed(3)
  return {release:round(speed(a)),after:round(speed(b)),remainingPct:round(100*speed(b)/speed(a)),
    extra:round(position(b)-position(a))}
}
export const movement=['drive','jump','fly','survive','traverse','quest','sport','aim']
function digest(path){return createHash('sha256').update(readFileSync(new URL(path,import.meta.url))).digest('hex')}
function summary(v){
  return {steps:v.steps,awards:v.awards,slowed:v.slow,metric:v.trace.at(-1),status:v.s.status}
}
export function review(){
  const buckets={}
  for(const row of profiles){
    const v=row.available[2][0]
    const key=!v?'unavailable':v.feel+' / '+(v.tempo||'base')
    buckets[key]=(buckets[key]||0)+1
  }
  const rows=[]
  for(const engine of names){
    const records=[]
    for(const feel of feels){
      const p=recipe(engine,feel),c=p.config,d=makeDemo(c),base=play(c,d)
      const comparisons={}
      // Only replace the third selection. Do not manufacture a tempo offer
      // that does not exist for this feel in the public catalog.
      for(const rate of rates){
        const v=recipe(engine,feel,rate)
        if(!v)continue
        const x=play(v.config,d)
        comparisons[rate]={ids:v.ids,clockCopy:describe(v.selections[2],2),combinedCopy:responseFor(v.config),
          steps:x.steps,awardSlowSteps:x.slow,firstDifferent:x.trace.findIndex((t,i)=>t!==base.trace[i]),
          sameEnd:x.trace.at(-1)===base.trace.at(-1)}
      }
      records.push({ids:p.ids,config:c,detail:describeResponse(c),combined:responseFor(c),
        contribution:p.contributions[2],clipSeconds:+(d.frames/60).toFixed(2),opening:summary(base),
        guidance:explainFeel(c),release:movement.includes(engine)?coast(c):undefined,comparisons})
    }
    rows.push({engine,game:games[engine].label,discrete:games[engine].discrete,records})
  }
  const sample=recipe('logic','snap','strike').config,demo=makeDemo(sample)
  const awardProbe=Array.from({length:24},(_,i)=>{
    const c={...sample,seed:i+1}
    return {seed:c.seed,normal:summary(play({...c,tempo:undefined},demo)),strike:summary(play(c,demo))}
  })
  const paths=['./guidance.mjs','./audit.mjs','./audit.test.mjs','../../../studio/forge/app.mjs','../../../studio/forge/all.mjs',
    '../../../studio/forge/runtime.mjs','../../../studio/forge/finish.mjs','../../../studio/forge/lens/index.mjs',
    '../../../fusion/weave/catalog.mjs','../../../fusion/weave/components.mjs','../../../fusion/weave/evidence.mjs',...entries]
  const files=Object.fromEntries(paths.map(v=>[v,digest(v)]))
  return {humanParticipants:0,profiles:profiles.length,buckets,rows,awardProbe,files}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const data=review()
  const comparisons=data.rows.flatMap(r=>r.records.flatMap(v=>Object.entries(v.comparisons)))
  console.table(rates.map(tempo=>{
    const list=comparisons.filter(([k])=>k===tempo).map(([,v])=>v)
    return {tempo,cases:list.length,sameEnd:list.filter(v=>v.sameEnd).length,
      sameTrace:list.filter(v=>v.firstDifferent===-1).length,slowed:list.filter(v=>v.awardSlowSteps>0).length}
  }))
  console.log({engines:names.length,profiles:data.profiles,buckets:data.buckets,
    scoreEffects:data.awardProbe.filter(r=>r.strike.slowed>0).map(r=>r.seed)})
  if(process.argv.includes('--save'))writeFileSync(new URL('./review.json',import.meta.url),
    JSON.stringify(data,null,2)+'\n',{flag:'wx'})
}
