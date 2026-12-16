import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {available,example,feels,patterns,run} from './player.mjs'
import {makeDemo} from '../index.mjs'

const tempos=[null,'steady','think','watch','strike','quick','relaxed']
const worlds=['ink','neon','dusk','alpine'],difficulties=['easy','normal','hard']
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const digest=path=>hash(readFileSync(new URL(path,import.meta.url)))
const pairs=[[0,1],[0,2],[1,2]]
// Don't count a published timing allowance as a different judgement.
// Count completed puzzle moves separately from the attempted steps.
function outcome(engine,text){
  if(engine==='pulse')return text.split(' · 可早 ')[0]
  if(engine==='logic')return text.split(' · ').slice(1).join(' · ')
  return text
}
function stats(){return {groups:0,sameEnd:0,twoEnds:0,threeEnds:0,threeTraces:0,staticPairs:0,
  sameAttemptOnlyPairs:0,ended:0,scoreChanged:0}}
function compare(cfg,statsList){
  const demo=makeDemo(cfg)
  const tape=Array.from({length:demo.frames},(_,t)=>demo.keys(t))
  const rows=feels.map(feel=>{
    const config={...cfg,feel},variant=makeDemo(config)
    assert.equal(demo.frames,variant.frames)
    for(let tick=0;tick<demo.frames;tick++){
      const input=variant.keys(tick),common=tape[tick]
      for(const key of ['left','right','up','down','action'])assert.equal(input[key],common[key])
    }
    // All three consume one pre-recorded tape created before any scene exists.
    return run(config,{...demo,keys:t=>tape[t]})
  })
  const traces=rows.map(r=>r.trace.map(v=>outcome(cfg.engine,v)))
  const firstDifference=pairs.map(([i,j])=>traces[i].findIndex((v,k)=>v!==traces[j][k]))
  const rawDifferent=pairs.map(([i,j])=>rows[i].trace.some((v,k)=>v!==rows[j].trace[k]))
  const ends=new Set(traces.map(t=>t.at(-1))).size
  for(const s of statsList){
    s.groups++
    s[['','sameEnd','twoEnds','threeEnds'][ends]]++
    if(!firstDifference.includes(-1))s.threeTraces++
    s.staticPairs+=firstDifference.filter(i=>i<0).length
    if(cfg.engine==='logic')s.sameAttemptOnlyPairs+=firstDifference.filter((t,i)=>t<0&&rawDifferent[i]).length
    s.ended+=rows.filter(r=>r.end.status!=='playing').length
    s.scoreChanged+=rows.filter(r=>r.end.score!==r.start.score).length
  }
  return {config:cfg,firstDifference,metrics:rows.map(r=>r.metric),steps:rows.map(r=>r.steps),
    status:rows.map(r=>r.end.status),score:rows.map(r=>r.end.score)}
}

const defaults=[],byEngine={},byClock={},overall=stats(),standard=stats(),collisions=[],finished=[]
for(const t of tempos)byClock[t??'omitted']=stats()
for(const e of available){
  const cfg=example(e),demo=makeDemo(cfg)
  const original=compare(cfg,[standard])
  const presses=[]
  for(let t=0;t<demo.frames;t++){
    const before=demo.keys(t-1),now=demo.keys(t)
    if(JSON.stringify(before)!==JSON.stringify(now))presses.push([t,Object.keys(now)])
  }
  defaults.push({...original,name:demo.name,guide:demo.guide,frames:demo.frames,presses})
  const row=byEngine[e]=stats()
  for(const [pi,pattern] of patterns.entries())for(const [ti,tempo] of tempos.entries())
    for(const [di,difficulty] of difficulties.entries())for(const [wi,world] of worlds.entries()){
      const n=overall.groups
      const target=[3,5,7][(wi+di+pi+ti)%3]
      const seed=(wi===0&&di===0)?1:(wi===3&&di===2)?9999:1+(n*173+37)%9999
      const item={...cfg,seed,pattern,difficulty,world,target,tempo:tempo??undefined}
      const result=compare(item,[overall,row,byClock[tempo??'omitted']])
      if(result.status.some(v=>v!=='playing')&&finished.length<6)finished.push(result)
      if(result.firstDifference.includes(-1)&&!collisions.some(v=>v.config.engine===e))
        collisions.push(result)
    }
}
assert.equal(overall.groups,available.length*3*7*3*4)
const files=['../index.mjs','../../finish.mjs','../../runtime.mjs',...available.map(e=>'../../../../production/forge/'+e+'/index.mjs')]
const source=Object.fromEntries(files.map(p=>[p,digest(p)]))
const report={feels,pairs,standard,overall,byClock,byEngine,collisions,finished,defaults,source}
console.table(byEngine)
console.log({standard,overall})
if(process.argv.includes('--save'))writeFileSync(new URL('../evidence/results.json',import.meta.url),
  JSON.stringify(report,null,2)+'\n',{flag:'wx'})
