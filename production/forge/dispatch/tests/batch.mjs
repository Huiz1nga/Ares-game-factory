// 对照策略只看本单、人员、原料、进度。只在每 18 帧有资格发一个公开按键。
export function makeBatchDriver({mistake=false}={}){
  let jammedAt=null,fixed=false
  return s=>{
    if(s.status!=='playing'||s.tick%18||s.held||s.pending||s.move||s.express||s.crew.some(p=>p.mode==='return'))return {}
    const go=id=>s.selected===id?s.available?{action:true}:{down:true}:
      (id+3-s.selected)%3===1?{right:true}:{left:true}
    const pack=s.lanes[2]
    if(pack.stage==='crowded'){
      if(pack.workers!==2)return {}
      jammedAt??=s.tick
      if(s.tick-jammedAt<36)return {}
      fixed=true
      const refill=s.nextOrder?.findIndex((n,i)=>s.stock[i]-s.order[i]<n)??-1
      return go(refill<0?0:refill)
    }
    const need=s.lanes.slice(0,2).filter(l=>l.stock<l.need)
    if(need.length){
      const first=need.find(l=>!l.assigned)
      if(first)return go(first.id)
      const spare=s.lanes.slice(0,2).find(l=>!l.assigned&&l.stock<s.capacity)
      return s.available&&spare?go(spare.id):{}
    }
    const seats=mistake&&!fixed?2:s.packSlots
    if(pack.assigned<seats)return go(2)
    // 留下的艇先补下单最缺的原料。
    const missing=s.nextOrder?.findIndex((n,i)=>s.stock[i]-s.order[i]<n&&!s.lanes[i].assigned)
    return s.available&&missing>=0?go(missing):{}
  }
}
