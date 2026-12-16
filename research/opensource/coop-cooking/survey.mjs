import {initial,send,buttons,last} from './model.mjs'
const warm=['pear','pear','mix','serve']
const cold=['pear','slice','honey','mix','serve']
const quick=['pear','honey','mix','serve']
export const routes={early:warm.concat(cold),late:cold.concat(quick),cheap:warm.concat(quick,'pass')}
const key=s=>JSON.stringify([s.used,s.player,s.phase,s.status,s.tray,s.dish,s.done,s.score])
export function replay(config,path){
  let s=initial(config)
  const history=[]
  for(const action of path){
    if(s.status!=='playing')break
    s=send(s,'ready').state
    const next=send(s,action)
    s=next.state
    history.push({action,ok:next.ok,step:s.used,score:s.score,feedback:next.message})
    if(!next.ok)break
  }
  return {steps:s.used,score:s.score,status:s.status,done:s.done,history}
}
// 每步只展开可接受的操作。接手不扣步，非法输入不改变状态。
// 盘中顺序影响退料，因此不可将其排序后当成同一状态。
export function survey(config){
  const start=initial(config)
  const seen=new Map([[key(start),{s:start,ways:1,path:[]}]])
  let current=[seen.get(key(start))]
  let wins=0,losses=0,terminal=0,edges=0
  const samples={}
  for(let t=1;t<=last;t++){
    const layer=[]
    for(const {s,ways,path} of current){
      const a=send(s,'ready').state
      for(const cmd of Object.keys(buttons)){
        const {state:n,ok}=send(a,cmd)
        if(!ok)continue
        edges++
        const id=key(n)
        if(seen.has(id))seen.get(id).ways+=ways
        else{
          const row={s:n,ways,path:path.concat(cmd)}
          seen.set(id,row);layer.push(row)
        }
      }
    }
    current=[]
    for(const row of layer){
      if(row.s.status==='playing')current.push(row)
      else{
        terminal++
        if(row.s.status==='won'){
          wins+=row.ways
          const sign=row.s.done.join(' > ')
          samples[sign]??={route:row.path,score:row.s.score,count:0}
          samples[sign].count+=row.ways
        }else losses+=row.ways
      }
    }
  }
  if(current.length)throw new Error('枚举尚未覆盖所有结局')
  return {states:seen.size,terminal,edges,wins,losses,samples}
}
// 仅按需给下一步方向。用与玩家一致的合法操作探索，不代为落子。
export function coach(state){
  const memo=new Map()
  function win(s){
    if(s.status!=='playing')return s.status==='won'
    const x=key(s)
    if(memo.has(x))return memo.get(x)
    const active=s.phase==='invite'?send(s,'ready').state:s
    for(const action of Object.keys(buttons)){
      const r=send(active,action)
      if(r.ok&&win(r.state)){memo.set(x,true);return true}
    }
    memo.set(x,false)
    return false
  }
  if(state.status!=='playing')return []
  const active=state.phase==='invite'?send(state,'ready').state:state
  return Object.keys(buttons).filter(action=>{
    const r=send(active,action)
    return r.ok&&win(r.state)
  })
}
