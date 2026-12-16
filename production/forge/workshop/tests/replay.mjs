// 一位只看台面和账本的经营者。给动作留出可见的停顿，绝不改写快照。
export function makeDriver(config) {
  const {pattern}=config
  return (s,tick)=>{
    const keys={left:false,right:false,up:false,down:false,action:false}
    if(s.status!=='playing'||s.pending||s.move||tick<12||s.age<.32)return keys
    const base=pattern==='sweep',shop=pattern==='switch'
    let destination
    const expand=base&&s.level<s.maxLevel&&s.coins>=s.upgrade.price&&
      (s.order.blocked||s.score>=1+s.level*2)
    if(expand)destination=s.raw>=s.upgrade.wood?3:0
    else if(!base&&s.upgrade.available&&s.target-s.score>=3)destination=3
    else if(s.goods)destination=2
    else if(s.raw>=s.recipe)destination=1
    else destination=0
    if(destination!==s.selected){
      const d=(destination-s.selected+4)%4
      keys[d===3?'left':'right']=true
      return keys
    }
    if(destination===0&&s.regrow>0)return keys
    if(destination===2){
      const special=shop?s.order.budget>=s.order.high:s.goods>=2&&s.score%2===0
      if(special!==s.order.premium){keys[special?'up':'down']=true;return keys}
    }
    keys.action=true
    return keys
  }
}
