// 合成玩家只消费上一帧的公开快照。数字掩码从低位到高位为左、右、上、下、动作。
const L=1,R=2,U=4,D=8,A=16
export function pilot(config,option=0){
  const k=option%4, pace=Math.floor(option/4)
  if(config.engine==='workshop'){
    let wait=0
    return (s,t)=>{
      if(wait){wait--;return 0}
      if(s.move||s.pending)return 0
      const shop=s.pattern==='switch'
      const invest=s.level<s.maxLevel&&s.score>=(k===1?1:k===3?2:99)&&s.upgrade.available
      const large=shop?s.order.budget>=7&&k!==0:k===2||k===3&&s.score%2===1
      const goal=large&&!shop?2:1
      let dest
      if(s.order.blocked)dest=s.available[3]?3:0
      else if(invest&&(!shop||s.raw||s.goods))dest=3
      else if(s.goods>=goal)dest=2
      else if(s.raw>=s.recipe)dest=1
      else dest=0
      if(!s.available[dest]&&dest===0&&s.regrow>0)return 0
      if(!s.available[dest]&&dest!==2)return 0
      wait=1+pace
      if(dest!==s.selected){
        const diff=(dest-s.selected+4)%4
        return diff===3||diff===2&&pace%2?L:R
      }
      return A|(dest===2?(large?U:D):0)
    }
  }
  if(config.engine==='traverse'){
    let segment=-1,passed=false
    return s=>{
      if(segment!==s.score){segment=s.score;passed=false}
      const leg=s.next, spring=k===0||k===1&&s.score%2===1||k===2&&s.fuel<s.capacity*.66
      const mid=spring?leg.spring:leg.near
      if((spring&&s.springs[s.score])||Math.hypot(mid.x-s.x,mid.z-s.z)<.48||s.z>mid.z+.42)passed=true
      const to=passed?leg.goal:mid
      const x=to.x-s.x,z=to.z-s.z
      const dist=Math.hypot(x,z)
      if(passed&&dist<s.capture*[.74,.60,.85,.48][pace%4])return 0
      const tolerance=.13+.07*(pace%3)
      const px=x-s.vx*.045,pz=z-s.vz*.045
      const h=Math.abs(px)<tolerance?0:px>0?R:L
      const v=Math.abs(pz)<tolerance?0:pz>0?U:D
      return h|v|(pace>=2&&dist>6.8&&s.cooldown<=0?A:0)
    }
  }
  return s=>{
    const target=k===0?'gold':k===1?'wind':(s.score+k)%2?'gold':'wind'
    const light=s.cores.find(c=>c.kind===target)
    if(!light)return 0
    const dx=light.x-s.x,dy=light.y-s.y
    const lead=[.06,.11,.03,.16][pace%4]
    const x=dx-s.vx*lead,y=dy-s.vy*lead
    const nearest=Math.min(...s.foes.map(f=>Math.hypot(f.x-s.x,f.y-s.y)))
    const trigger=pace===0?false:pace===1?nearest<76:Math.hypot(dx,dy)>154||nearest<54
    const margin=Math.max(4,Math.hypot(x,y)*.29)
    return (Math.abs(x)<margin?0:x>0?R:L)|(Math.abs(y)<margin?0:y>0?D:U)|(trigger&&s.cooldown<=0?A:0)
  }
}
