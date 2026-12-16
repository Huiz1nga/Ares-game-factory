// No access to scene internals. Use one directional key at a time so the
// same trace can also be played via a single touch.
export function makeDriver(config){
  if(config.engine!=='aim')throw new TypeError('需要 aim 配置')
  return (s,tick)=>{
    if(s.status!=='playing'||s.stageTick<12)return {}
    if(s.ready)return {action:true}
    const damping=.062
    const dx=s.subject.x-s.x-s.vx*damping,dy=s.subject.y-s.y-s.vy*damping
    if(Math.max(Math.abs(dx),Math.abs(dy))<s.radius*.24)return {}
    if(Math.abs(dx)>=Math.abs(dy))return dx>0?{right:true}:{left:true}
    return dy>0?{down:true}:{up:true}
  }
}
