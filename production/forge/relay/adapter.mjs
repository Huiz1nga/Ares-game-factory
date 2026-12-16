// Verification-only navigation helpers do not travel with the authoring runtime.
export * from './player.mjs'
import {controlScheme} from './player.mjs'

// 仅供验证与回放。返回当前公开画面上的一个意图，触控测试也从这里取点。
export function nextMove(s,{mistake=false}={}){
  if(s.status!=='playing'||s.phase!=='play'||s.held||s.move||s.queued||s.transfer||s.pending)return null
  const a=s.leader,b=1-a,at=id=>s.actors[id].col
  if(s.pattern==='pulse'){
    const d=Math.abs(s.landing-s.center)
    return (mistake?d>s.window+.03:d<.023)?{key:'action'}:null
  }
  if(s.pattern==='sweep'){
    if(mistake)return {id:a,col:at(a)===s.start?s.start+s.direction:s.start}
    if(!s.latched[b]&&at(a)!==s.plates[a])return {id:a,col:s.plates[a]}
    if(!s.latched[a]&&at(b)!==s.plates[b])return {id:b,col:s.plates[b]}
    return {id:at(a)!==s.finish?a:b,col:s.finish}
  }
  if(s.handed)return {id:b,col:s.finish}
  const walk=(id,i,j)=>s.roads[id].slice(Math.min(i,j),Math.max(i,j)).reduce((x,y)=>x+y,0)
  const fare=i=>walk(a,mistake?s.start:at(a),i)+s.fares[i]+walk(b,mistake?s.finish:at(b),i)+walk(b,i,s.finish)
  const order=[1,2,3].sort((i,j)=>fare(i)-fare(j)||i-j)
  const col=mistake?order[2]:order[0]
  if(at(a)!==col)return {id:a,col}
  if(at(b)!==col)return {id:b,col}
  return {key:'action'}
}
export function makeDriver(c,{mistake=false}={}){
  if(!controlScheme(c))throw new TypeError('需要双桨灯会配置')
  return (s,tick)=>{
    const cmd=nextMove(s,{mistake})
    if(!cmd)return {}
    if(cmd.key)return {[cmd.key]:true}
    if(cmd.id!==s.active)return {[cmd.id?'down':'up']:true}
    return {[cmd.col>s.actors[cmd.id].col?'right':'left']:true}
  }
}
