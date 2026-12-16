// 公共快照驱动，控制器只用本轮、下轮、当前名单与按键状态。
import {createScene} from '../index.mjs'
export const config={engine:'roster',pattern:'sweep',world:'alpine',feel:'flow',difficulty:'normal',target:5,seed:42}
export function makeDriver(_config,{lose=false,pace=18}={}){
  return (s,tick=0)=>{
    if(s.status!=='playing'||s.held||tick%pace)return {}
    const options=s.players.filter(p=>p.available)
    const winner=options.find(p=>p.matches&&!p.neededNext)||options.find(p=>p.matches)
    const bad=options.find(p=>p.matches&&p.neededNext)||options.find(p=>!p.matches)
    const choice=(lose?bad:winner)||options[0]
    if(s.selected===choice.id)return {action:true}
    return (choice.id-s.selected+3)%3===1?{right:true}:{left:true}
  }
}
export function run(c=config,options={}){
  const game=createScene(c),driver=makeDriver(c,options),keys=[]
  for(let tick=0;tick<1800;tick++){
    const s=game.snapshot()
    if(s.status!=='playing')break
    const input=driver(s,tick)
    const key=Object.keys(input)[0]
    if(key)keys.push({tick,key})
    game.step(1/60,input)
  }
  const {status,score,target,hearts,tick,history}=game.snapshot()
  return {status,score,target,hearts,tick,keys,history}
}
export function replay(c,keys,frames,remap=k=>k){
  const g=createScene(c)
  const script=new Map(keys.map(({tick,key})=>[tick,remap(key)]))
  for(let i=0;i<frames;i++){
    const k=script.get(i)
    g.step(1/60,k?{[k]:true}:{})
  }
  return g.snapshot()
}
export function tap(g,key){
  g.step(1/60,{[key]:true})
  g.step(1/60,{})
  return g.snapshot()
}
export function path(c,keys){
  const g=createScene(c)
  return keys.map(k=>{
    const {score,hearts,selected,resting,event,current,next,needRescue,status}=tap(g,k)
    return {k,selected,resting,current,next,event,needRescue,score,hearts,status}
  })
}
