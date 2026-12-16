// 单向读取已经显示的画面对应字段。逻辑坐标来自公开快照，不解析随机源、冷却秒数、速度或无敌倒计时。
export function view(s){
  const position=({x,y})=>({x,y})
  return {...position(s),score:s.score,hp:s.hp,shield:!!s.shield,ready:s.cooldown===0,
    lights:s.cores.map(o=>({...position(o),gold:o.kind==='gold'})),
    moving:s.foes.filter(e=>e.state!=='arrive'&&e.state!=='stun')
      .map(e=>({...position(e),rush:e.state==='rush'}))}
}

// 目标在拿到光时才切换。护盾或红心刚少一格时，利用受击保护先走，再留闪避穿过追兵。
export function makeDriver(){
  let preferGold=true,previous=-1,life=null,hurtAt=-Infinity
  let buttons={}
  return (s,tick)=>{
    if(s.status!=='playing')return {}
    if(tick%6===0){
      const v=view(s),remaining=v.hp+Number(v.shield)
      if(life!==null&&remaining<life)hurtAt=tick
      life=remaining
      const distance=o=>Math.hypot(o.x-v.x,o.y-v.y)
      const gold=v.lights.find(o=>o.gold),wind=v.lights.find(o=>!o.gold)
      if(v.score!==previous){
        preferGold=!(v.shield&&distance(wind)<.68*distance(gold))
        previous=v.score
      }
      const target=preferGold?gold:wind
      const dx=target.x-v.x,dy=target.y-v.y
      const margin=Math.max(11,.30*Math.max(Math.abs(dx),Math.abs(dy)))
      const near=v.moving.some(e=>distance(e)<(e.rush?70:50))
      buttons={left:dx< -margin,right:dx>margin,up:dy< -margin,down:dy>margin,
        action:near&&v.ready&&tick-hurtAt>=60}
    }
    return {...buttons}
  }
}
