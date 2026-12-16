// Deterministic, one direction at a time. No seed, world or hidden map needed.
function nextShadow(s,direction){
  const unmarked=s.pads.filter(p=>!p.marked).sort((a,b)=>(a.x-b.x)*direction)
  const need=unmarked[0]||s.mail
  const seen=new Set(),queue=[{x:s.x,y:s.y,key:''}]
  for(let i=0;i<queue.length;i++){
    const a=queue[i]
    if(a.x===need.x&&a.y===need.y)return a.key?{[a.key]:true}:{}
    for(const [key,dx,dy] of [['up',0,-1],['down',0,1],['right',1,0],['left',-1,0]]){
      const x=a.x+dx,y=a.y+dy,id=x+y*s.cols
      if(x<0||x>=s.cols||y<0||y>=s.rows||seen.has(id))continue
      if(s.cells[id]==='lit'||s.cells[id]==='wall')continue
      seen.add(id)
      queue.push({x,y,key:a.key||key})
    }
  }
  throw Error('没有连通的阴影小路')
}
export function makeDriver(config){
  if(config.engine!=='stealth')throw new TypeError('需要 stealth 配置')
  return (s,tick)=>{
    if(s.status!=='playing'||s.moving||s.wait||s.stunned||s.tick<6)return {}
    if((s.event==='mail'||s.event==='stamp')&&s.tick-s.eventTick<12)return {}
    if(s.canPost)return {action:true}
    const dir=s.mail.x?1:-1
    if(s.pattern==='switch')return nextShadow(s,dir)
    const advance=dir>0?{right:true}:{left:true}
    const vertical=y=>y>s.y?{down:true}:{up:true}
    if(s.x===s.mail.x)return vertical(s.mail.y)
    const mid=(s.cols-1)/2
    const lamp=s.lamps[s.x<mid||s.x===mid&&dir<0?0:1]
    const sweep=s.pattern==='sweep'
    const row=sweep?(lamp.side>0?0:s.rows-1):(s.rows-1)/2
    if(s.y!==row)return vertical(row)
    const crossing=sweep?2:4
    if((lamp.column-s.x)*dir===crossing/2&&lamp.openFor<crossing*(s.stepFrames+s.repeatPause)+2)return {}
    return advance
  }
}
