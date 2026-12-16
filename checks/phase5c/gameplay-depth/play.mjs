// 只从公开的五键和 snapshot 录制与复验。未导入题集、录像或生产内状态。
import {games} from '../../../fusion/weave/components.mjs'
import {wrapGoal,goalsFor} from '../../../production/goals/index.mjs'
import {makeDriver as planGoal} from '../../../production/goals/tests/replay.mjs'

export const engines=Object.keys(games)
export const patterns=['sweep','switch','pulse']
export const settings={world:'ink',feel:'flow',target:5,difficulty:'normal'}
export const seeds=Array.from({length:5},(_,i)=>1+Math.floor((i+.5)*9999/5))
export const dt=1/60,limit=6000
const keys=['left','right','up','down','action']
export const pad=Array.from({length:32},(_,v)=>Object.freeze(Object.fromEntries(keys.map((k,i)=>[k,!!(v&1<<i)]))))
export const encode=k=>keys.reduce((v,key,i)=>v|((k[key]?1:0)<<i),0)
export function packed(track){
  const out=[]
  for(const v of track){
    if(out.at(-1)?.[0]===v)out.at(-1)[1]++
    else out.push([v,1])
  }
  return out
}
export async function setup(engine){
  if(!engines.includes(engine))throw Error('未注册的玩法')
  const path='../../../production/forge/'+engine+'/'
  const {createScene}=await import(path+'index.mjs')
  const driver=await import(path+'tests/'+(engine==='drive'?'driver':'replay')+'.mjs')
  function controller(c,advanced=false){
    if(advanced)return planGoal(c)
    if(driver.makeDriver)return driver.makeDriver(c)
    if(engine==='jump')return driver.controls
    if(engine==='fly')return s=>driver.steer(s,c.feel)
    if(engine==='traverse')return s=>driver.route(s)
    if(engine==='survive')return driver.steer(c)
    throw Error('缺少逐帧控制器 '+engine)
  }
  const create=c=>goalsFor(c)?wrapGoal(createScene)({...c,challenge:'decision'}):createScene(c)
  return {create,createScene,controller,driver}
}
export const base=s=>s.goal?.baseStatus||s.status
export const outcome=s=>(base(s)==='won'?'W':base(s)==='lost'?'L':'P')+s.score+(s.goal?.baseStatus?(s.status==='won'?'+':'-'):'')
export function follow(m,c,options={}){
  const g=m.create(c)
  const tape=[...(options.prefix||[])]
  for(const v of tape)g.step(dt,pad[v])
  let s=g.snapshot()
  if(c.engine==='drive'){
    if(base(s)==='playing'){
      const result=m.driver.run(g,c,options.driveMode||'win')
      for(const {dir,boost,frames} of result.runs){
        const v=encode(m.driver.buttons(dir,boost))
        for(let i=0;i<frames;i++)tape.push(v)
      }
    }
    return {s:g.snapshot(),tape}
  }
  const fn=options.use||m.controller(c,options.advanced)
  while(tape.length<limit&&base(s)==='playing'){
    const v=encode(fn(s,tape.length+1))
    tape.push(v)
    g.step(dt,pad[v])
    s=g.snapshot()
  }
  return {s,tape}
}
export function replay(g,tape,{remove=0,tail=0}={}){
  for(let i=0;i<tape.length+tail;i++)g.step(dt,pad[(tape[i]||0)&~remove])
  return g.snapshot()
}
export const fixed={
  still:()=>0,right:()=>2,tap:t=>t%30?0:16,march:t=>t%30?2:18,
  tap32:t=>t%32?0:16,march32:t=>t%32?2:18,
  march24:t=>t%24?2:18,march40:t=>t%40?2:18,
  alternate:t=>(Math.floor(t/60)%2?1:2)|(t%30?0:16)
}
export const blind=Object.fromEntries(Object.entries(fixed).map(([k,f])=>[k,Uint8Array.from({length:limit},(_,t)=>f(t))]))
export const drops={x:3,y:12,a:16,onlyA:15}
