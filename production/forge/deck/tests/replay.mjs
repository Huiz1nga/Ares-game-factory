// 观察可见的三张牌，按当前能量与连锁预估收益。无需猜测下一次抽牌。
export function makeDriver(config) {
  const {pattern}=config
  return (s,tick)=>{
    const keys={left:false,right:false,up:false,down:false,action:false}
    if(s.status!=='playing'||s.pending||s.move||tick<16||s.age<.55)return keys
    let index
    if(s.phase==='draft'){
      // 交替补足蓄能和点灯，尽量保留三种花色。
      const need=s.energy<2?0:s.swaps%2===0?2:1
      index=s.offers.findIndex(c=>c.suit===need)
    }else{
      let best=-Infinity
      s.hand.forEach((card,i)=>{
        if(!card.playable)return
        const p=card.preview,after=s.energy+p.gain+p.refund-p.cost
        const lit=s.light+p.light>=s.need
        let value=(lit?12:0)+p.light*1.6+after*.75+p.bonus
        if(p.recycle)value-=6
        if(s.energy<=1)value+=p.gain*1.8
        if(pattern==='pulse'&&p.chain)value+=p.chain===1&&!s.chain?3:p.chain>=2?5:0
        if(pattern==='sweep'&&p.gain&&after===s.cap)value+=3
        if(i===s.selected)value+=.05
        if(value>best){best=value;index=i}
      })
    }
    if(index===s.selected)keys.action=true
    else keys[(index-s.selected+3)%3===1?'right':'left']=true
    return keys
  }
}
