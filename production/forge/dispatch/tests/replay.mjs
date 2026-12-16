// 只读公开快照。不按标题、种子或局号选动作，每次只给出一个键。
const none={left:false,right:false,up:false,down:false,action:false}
export function makeDriver(config){
  if(config.engine!=='dispatch')throw Error('需要分线调度配置')
  let last=-1,next=0
  return (s,tick)=>{
    if(s.tick<=last)next=26
    last=s.tick
    if(s.status!=='playing'||s.tick<next||s.move||s.pending||s.held)return {...none}
    const act=(line,key='action')=>{
      if(s.selected!==line)key=(line+3-s.selected)%3===1?'right':'left'
      next=s.tick+15
      return {...none,[key]:true}
    }
    const go=id=>act(id,s.available?'action':'down')
    const lanes=s.lanes
    if(s.pattern==='sweep'){
      const queue=lanes.filter(v=>v.ready).sort((a,b)=>a.remaining-b.remaining)
      const urgent=queue.find(v=>v.assigned<v.need&&v.remaining>v.workSeconds+(s.available?s.flight:s.transferFlight)/60)
      if(urgent&&s.available)return go(urgent.id)
      if(urgent?.need===2&&urgent.assigned<2&&s.crew.every(p=>p.line>=0))return go(urgent.id)
    }else if(s.pattern==='switch'){
      const need=lanes.filter(l=>l.id!==2&&l.stock<l.need)
      const tasks=need.length?need:[lanes[2]]
      const fresh=tasks.find(l=>!l.assigned)
      if(fresh)return go(fresh.id)
      const extra=lanes.find(l=>l.id!==2&&!l.assigned&&l.stock<s.capacity)
      if(s.available&&extra)return go(extra.id)
    }else{
      const now=lanes[s.window.id],later=lanes[s.upcoming.id]
      if(now.assigned<now.need)return go(now.id)
      if(now.assigned>now.need)return act(now.id,'up')
      if(now.need===1&&!later.assigned&&s.available)return go(later.id)
    }
    return {...none}
  }
}
