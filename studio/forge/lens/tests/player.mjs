import {available,presets,plan} from '../../all.mjs'
import {decorate} from '../../finish.mjs'
import {clockRate,advanceClock,edgeBuffer} from '../../runtime.mjs'
import {makeDemo} from '../index.mjs'

export {available}
export const actions=['left','right','up','down','action']
export const patterns=['sweep','switch','pulse'],feels=['snap','flow','weight']
export const engines=Object.fromEntries(await Promise.all(available.map(async engine=>[
  engine,decorate((await import('../../../../production/forge/'+engine+'/index.mjs')).createScene)
])))
export function example(engine,options={}){
  const p=plan(presets[engine])
  if(p.config?.engine!==engine)throw Error('Preset missing for '+engine)
  return {...p.config,...options}
}

// This is the public workbench clock sampled once per 1/60 s of screen time.
// One queue and debt per side. No lookahead or feedback from snapshots into keys.
export function player(config,demo=makeDemo(config)){
  const scene=engines[config.engine](config)
  const edges=edgeBuffer()
  let debt=0,awardMs=0,last=scene.snapshot(),steps=0
  function screen(input){
    const mask=actions.reduce((m,k,j)=>m|(input[k]?1<<j:0),0)
    edges.push(mask)
    const rate=clockRate(config,!!mask,awardMs)
    awardMs=Math.max(0,awardMs-1000/60)
    debt=advanceClock(debt,rate/60,dt=>{
      const m=edges.take()
      scene.step(dt,{left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
      steps++
    })
    const s=scene.snapshot()
    if(s.score>last.score)awardMs=124
    last=s
    return s
  }
  return {screen,scene,demo,get steps(){return steps}}
}
export function run(config,demo=makeDemo(config)){
  const p=player(config,demo)
  const start=p.scene.snapshot(),trace=[]
  let end=start
  for(let t=0;t<demo.frames;t++){
    end=p.screen(demo.keys(t))
    trace.push(demo.metric(end))
  }
  return {start,end,trace,steps:p.steps,metric:trace.at(-1)}
}
