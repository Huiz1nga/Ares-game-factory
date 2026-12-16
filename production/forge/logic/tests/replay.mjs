// 只读公开快照。路径搜索与场景分离，不读取生成器、种子或内部解。
const keys=['left','right','up','down']
export function route(s,reverse=false){
  const {cols,rows,walls,gates,goals,lit,pattern}=s
  const steps=[-1,1,-cols,cols]
  const dirs=reverse?[3,2,1,0]:[0,1,2,3]
  const walk=(p,d)=>{
    const k=p+steps[d]
    return k<0||k>=cols*rows||Math.abs(k%cols-p%cols)>1?-1:k
  }
  function paths(start,solid,slide){
    const result=[],queue=[start]
    result[start]=[]
    for(let i=0;i<queue.length;i++){
      const p=queue[i]
      for(const d of dirs){
        let q=p,k=walk(p,d)
        while(k>=0&&!solid.has(k)){
          q=k
          if(!slide)break
          k=walk(q,d)
        }
        if(result[q])continue
        result[q]=[...result[p],keys[d]]
        queue.push(q)
      }
    }
    return result
  }
  if(pattern!=='sweep'){
    const plan=[]
    let at=s.player
    for(let i=s.score;i<goals.length;i++){
      const solid=new Set(walls)
      if(gates.length){
        solid.add(gates[i%2])
        for(const j of goals.slice(i+1))solid.add(j)
      }
      const path=paths(at,solid,pattern==='pulse')[goals[i]]
      if(!path)return null
      plan.push(...path);at=goals[i]
    }
    return plan
  }
  // 在所有可走站位上枚举能直达任一未点亮底座的推法，余箱不可穿越。
  const seen=new Map()
  function send(at,boxes,pads,left){
    if(!boxes.length)return []
    const id=at+'|'+boxes.join('.')+'|'+pads.join('.')
    if(left<boxes.length||(seen.get(id)??-1)>=left)return null
    seen.set(id,left)
    const solid=new Set([...walls,...boxes]),reach=paths(at,solid,false),choices=[]
    for(const box of boxes)for(const d of dirs){
      const behind=walk(box,d^1)
      if(!reach[behind])continue
      let cursor=box,k=0
      while(true){
        const j=walk(cursor,d)
        if(j<0||solid.has(j))break
        k++
        if(pads.includes(j)){
          const move=reach[behind].concat(Array(k).fill(keys[d]))
          choices.push({move,at:cursor,box,pad:j})
          break
        }
        cursor=j
      }
    }
    choices.sort((a,b)=>reverse?b.move.length-a.move.length:a.move.length-b.move.length)
    for(const item of choices){
      const {move,at,box,pad}=item
      if(move.length>left)continue
      const tail=send(at,boxes.filter(k=>k!==box),pads.filter(k=>k!==pad),left-move.length)
      if(tail)return move.concat(tail)
    }
    return null
  }
  return send(s.player,s.boxes,goals.filter(i=>!lit.includes(i)),s.remaining)
}
export function makeDriver(config){
  let plan,index=0,next=0,previous=-1
  const spacing={flow:13,snap:10,weight:17}[config.feel]
  return (s,tick)=>{
    if(s.status!=='playing')return {}
    const now=Number.isFinite(tick)?tick:s.tick
    if(s.tick<=previous||!plan||s.turn!==index){
      plan=route(s);index=s.turn;next=now
    }
    previous=s.tick
    if(now<next||s.motionFrames>0)return {}
    next=now+spacing
    const key=plan?.shift()
    if(!key)return s.canUndo?{action:true}:{}
    index++
    return {[key]:true}
  }
}
