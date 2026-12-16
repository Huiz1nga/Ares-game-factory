import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'

export const sample={engine:'collect',world:'alpine',pattern:'sweep',difficulty:'normal',feel:'flow',seed:29,target:5}
export const dt=1/60
export const worlds=['alpine','ink','dusk','neon']
export const patterns=['sweep','pulse','switch']
export function run(config,wrong=false){
  const g=createScene(config),drive=makeDriver(config,wrong)
  const keys=[],turns=[]
  let s=g.snapshot()
  for(let i=0;i<7200&&s.status==='playing';i++){
    const k=drive(s,i),key=Object.keys(k).find(x=>k[x])
    if(key)keys.push([i+1,key])
    g.step(dt,k)
    const n=g.snapshot()
    if(s.turn!==n.turn)turns.push({frame:i+1,cell:n.cursor,event:n.event,hp:n.hp,score:n.score})
    s=n
  }
  return {config,keys,turns,status:s.status,hp:s.hp,score:s.score,tick:s.tick}
}
export function idle(config,frames=3600){
  const g=createScene(config)
  for(let i=0;i<frames;i++)g.step(dt,{})
  const {status,score,turn,hp}=g.snapshot()
  return {status,score,turn,hp}
}
export function matrix(){
  const totals={configurations:0,won:0,lostOnPurpose:0,unchangedIdle:0,unresolved:[],five:{}}
  for(const pattern of patterns){
    const times=[],actions=[]
    for(const world of worlds)for(const feel of ['flow','snap','weight'])for(const difficulty of ['easy','normal','hard'])
      for(const target of [3,5,7])for(const seed of [1,29,9999]){
        const cfg={engine:'collect',world,feel,pattern,difficulty,target,seed}
        const a=run(cfg),b=run(cfg,true),c=idle(cfg)
        totals.configurations++
        if(a.status==='won'&&a.score===target)totals.won++
        else totals.unresolved.push({config:cfg,why:a.status})
        if(b.status==='lost'&&b.score===0&&b.hp===0)totals.lostOnPurpose++
        if(c.score===0&&c.turn===0&&c.status==='playing'&&a.hp===c.hp)totals.unchangedIdle++
        if(target===5){times.push(a.tick);actions.push(a.keys.length)}
      }
    times.sort((a,b)=>a-b)
    totals.five[pattern]={n:times.length,fastest:times[0],median:times[Math.floor(times.length/2)],
      slowest:times.at(-1),maxTaps:Math.max(...actions),under60:times.filter(v=>v<=3600).length}
  }
  return totals
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url&&process.argv.includes('--record')){
  const source=createHash('sha256').update(await readFile(new URL('../index.mjs',import.meta.url))).digest('hex')
  const report={synthetic:true,source,fps:60,matrix:matrix(),examples:patterns.map(pattern=>{
    const config={...sample,pattern}
    return {win:run(config),fail:run(config,true),idle:idle(config)}
  })}
  await writeFile(new URL('../evidence/replay.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
  console.log(report.matrix)
  for(const {win,fail} of report.examples)console.log(win.config.pattern,win.tick,win.turns.map(t=>t.cell).join(' '),fail.status)
}
