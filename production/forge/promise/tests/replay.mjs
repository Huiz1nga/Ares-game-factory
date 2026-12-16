// 只读公开快照。L/R 为轻点左右，A 为确认。每键后一帧松开。
import {createScene} from '../index.mjs'
export const config={engine:'promise',pattern:'sweep',world:'dusk',feel:'flow',difficulty:'normal',target:5,seed:42}
export const inputs={L:{left:true},R:{right:true},A:{action:true}}
export function makeDriver(_config,{pace=12,lose=false}={}){
  return (s,tick)=>{
    if(s.status!=='playing'||s.held||tick%pace!==0)return {}
    if(lose)return inputs.A
    const desired=s.phase==='pledge'?(s.weather==='fog'?'keep':'give'):
      s.options.some(v=>v.id===s.route&&v.available)?s.route:'walk'
    const side=s.options.findIndex(v=>v.id===desired)
    if(side<0)throw Error('行动缺失')
    return side===s.selected?inputs.A:side===0?inputs.L:inputs.R
  }
}
export function apply(game,tape){
  for(const k of tape){
    if(!Object.hasOwn(inputs,k))throw Error('不支持的按键')
    game.step(1/60,inputs[k])
    game.step(1/60,{})
  }
  return game.snapshot()
}
export function replay(c,tape){return apply(createScene(c),tape)}
export function run(c=config,options={}){
  const g=createScene(c),driver=makeDriver(c,options)
  let keys='',s=g.snapshot()
  for(let t=0;t<1600&&s.status==='playing';t++){
    const input=driver(s,t)
    if(input.left)keys+='L'
    if(input.right)keys+='R'
    if(input.action)keys+='A'
    g.step(1/60,input)
    s=g.snapshot()
  }
  return {keys,s}
}
