import {createScene} from '../../../production/forge/relay/index.mjs'
import {course,judge,race,tape} from './index.mjs'
export {createScene}
export const revision='568d46339889c762e65bbae47624e333a9588aae1eff86791d625a9e99b485bb'
export const base=Object.freeze({engine:'relay',pattern:'pulse',world:'alpine',feel:'flow',difficulty:'normal',seed:822,target:3})
export function spec({deadline=46,settle=4,order='quality',config=base}={}){
  return course(config,{deadline,settle,order,revision})
}
export function keys(c,indices){
  const frames=new Array(c.deadline).fill(0)
  for(const tick of indices)if(tick>=1&&tick<=c.deadline)frames[tick-1]=16
  return tape(c,frames)
}
export function record(c,times){return judge(createScene,c,keys(c,times))}
export function compare(c,times){return race(createScene,c,keys(c,[27,44]),keys(c,times))}
// 搜寻方法只观察当前公开落点预告。不会推断内部随机序列或写入得分。
export function reference(config){
  const g=createScene({...config})
  let previous=false
  const press=[]
  for(let i=1;i<=1200;i++){
    const s=g.snapshot()
    const action=!previous&&!s.pending&&Math.abs(s.landing-s.center)<=s.window*.30
    if(action)press.push(i)
    g.step(1/60,{action})
    previous=action
    const now=g.snapshot()
    if(now.score===1){
      if(now.perfect!==2||press.length!==2)throw Error('没有构成两次金心')
      return {press,finish:i,windup:s.windup}
    }
    if(now.status!=='playing')break
  }
  throw Error('本次预算没有构成示范')
}
