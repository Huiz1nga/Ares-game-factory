// 独立验收驱动。只看台面公开的状态，手动决策均通过五键输入。
import {makeDriver as standardQuest} from '../../forge/quest/tests/replay.mjs'

const four=(s,i)=>i===s.selected?{action:true}:(i-s.selected+4)%4===3?{left:true}:{right:true}
function shop(s,p){
  if(s.pending||s.move||s.age<.24)return {}
  const wood=p==='sweep',bake=p==='switch'
  // 备料、开工、成交。水果尽早添置精酿，木料要先留够扩建份额。
  const gate=wood&&s.order.blocked
  const big=wood?s.shipped-s.score<Math.floor(s.target/2):s.score>0
  const qty=!bake&&big?2:1
  const destination=gate?(s.raw>=s.upgrade.wood?3:0):
    !wood&&!bake&&s.upgrade.available?3:s.goods>=qty?2:s.raw>=s.recipe?1:0
  if(!destination&&s.regrow>0)return {}
  if(destination===2&&s.selected===2){
    const high=bake?s.order.budget>=s.order.high:big
    if(s.order.premium!==high)return high?{up:true}:{down:true}
  }
  return four(s,destination)
}

function port(s,p){
  if(s.pending||s.move||s.age<(s.event==='charge'?.23:.4))return {}
  const need=Math.floor(s.target/2),room=s.capacity<s.buildCrystals
  if(p==='pulse'){
    if(room&&s.available[2])return four(s,2)
    if(s.available[3]&&(s.score+1<s.target||s.bursts>=need))return four(s,3)
    if(s.charge===s.chargeLimit&&s.available[1])return four(s,1)
    return s.available[0]?four(s,0):{}
  }
  if(p==='sweep'){
    if(!s.double)return s.available[2]?four(s,2):{}
    if((room||!s.quarry)&&s.available[0])return four(s,0)
    if(room&&s.available[1])return four(s,1)
    return s.available[3]?four(s,3):{}
  }
  if(s.available[3]&&(s.score+1<s.target||s.sold>=need))return four(s,3)
  if(!s.quarry&&s.available[0])return four(s,0)
  if(!s.furnace&&s.available[1])return four(s,1)
  if(room&&(s.available[0]||s.available[1]))return four(s,s.available[0]?0:1)
  const needCash=room||s.coins<s.buildCash||s.sold<need
  if(needCash&&s.available[2]&&s.price>=5&&s.nextPriceIn>(s.travel*2+3)/60)return four(s,2)
  return {}
}

const top=(cards,worth)=>{
  let best=-Infinity,index=-1
  for(const [i,c] of cards.entries()){
    const score=worth(c,i)
    if(score>best){best=score;index=i}
  }
  return index
}
function cards(s,p){
  if(s.pending||s.move||s.age<.32)return {}
  const combo=p==='pulse',cycle=p==='sweep',need=Math.floor(s.target/2)
  const playCombo=combo&&s.chains<need
  const save=cycle&&s.bursts<need+1
  let index,down=false
  if(s.phase==='draft'){
    down=p==='switch'&&s.additions<need
    index=top(s.offers,(v,i)=>{
      if(p==='switch'&&!down&&!v.replace)return -10
      if(playCombo){
        const missing=!s.hand.some(c=>c.suit===v.suit)
        const duplicate=s.hand.some((c,j)=>j!==i&&c.suit===s.hand[i].suit)
        return 4*Number(missing)+2*Number(duplicate)+Number(v.suit===0)
      }
      return v.suit===(s.energy<2?0:s.swaps%2?1:2)?5:0
    })
  }else if(playCombo){
    const next=s.chain
    const haveBlue=s.hand.some(c=>c.suit===1)
    const haveRed=s.hand.some(c=>c.suit===2)
    index=top(s.hand,c=>c.playable&&c.suit===next&&!c.preview.recycle?
      (next===0?c.gain:4-c.cost):-Infinity)
    if(index<0||(!next&&(!haveBlue||!haveRed||s.energy+s.hand[index].gain<3))){
      // 防止其他牌先把灯全点亮。用回收轮换多余花色，重新凑三色。
      down=true
      index=top(s.hand,c=>{
        if(!c.playable)return -Infinity
        const duplicate=s.hand.filter(v=>v.suit===c.suit).length>1
        return 5*Number(duplicate)+c.cost-Number(c.suit===0)
      })
    }
  }else if(save){
    const full=s.energy===s.cap
    index=top(s.hand,c=>{
      if(!c.playable)return -Infinity
      if(full)return c.cost?10-c.cost:-c.light
      return c.gain*4-c.light
    })
    down=!full&&!s.hand[index].gain
  }else{
    index=top(s.hand,c=>{
      if(!c.playable)return -Infinity
      const a=c.preview
      return a.light*2+a.gain+a.refund-a.cost*.3+(a.recycle?-6:0)
    })
  }
  if(index!==s.selected)return (index-s.selected+3)%3===1?{right:true}:{left:true}
  if((s.phase==='draft'?s.add:s.recycle)!==down)return down?{down:true}:{up:true}
  return {action:true}
}

// 除末幕外，任一选择要么耗一油，要么取一油并冷落另一位。
// 用两种可能的代价评估保底余量，不读取后文、种子或未来选项。
function canReserve(first,other,oil,left){
  if(Math.min(first,other)<1||oil<0)return false
  if(left===1)return first>=3&&oil>=1
  return (canReserve(first+1,other,oil-1,left-1)||canReserve(first-1,other+1,oil+1,left-1))&&
    (canReserve(first+1,other-1,oil+1,left-1)||canReserve(first,other+1,oil-1,left-1))
}
function letter(s){
  if(s.confirming||s.held&4||s.settling||s.age<.48)return {}
  let pick=1
  if(s.phase==='choice'){
    const first=s.history[0]?.actor,left=s.target-s.score-1
    pick=top(s.options,o=>{
      if(!left)return Number(first!==o.actor)
      const f=s.committed.fox+o.delta.fox,b=s.committed.owl+o.delta.owl
      const reserved=(first??o.actor)?[b,f]:[f,b]
      const oil=s.committed.oil+o.delta.oil
      return Number(canReserve(...reserved,oil,left))*100+Math.min(f,b)+oil
    })
  }
  if(s.selected!==pick)return pick?{right:true}:{left:true}
  return {action:true}
}

export function makeDriver(config){
  const {engine,pattern}=config
  const hike=engine==='quest'&&standardQuest(config)
  return (s,tick)=>{
    const input={left:false,right:false,up:false,down:false,action:false}
    if(s.status!=='playing')return input
    let keys
    if(engine==='workshop')keys=shop(s,pattern)
    else if(engine==='deck')keys=cards(s,pattern)
    else if(engine==='idle')keys=port(s,pattern)
    else if(engine==='story')keys=letter(s)
    else if(engine==='quest'){
      if(s.phase!=='pair')keys=hike(s,tick)
      else if(s.phaseTick>18&&!s.held){
        const i=top(s.options,o=>o.skills.bond)
        keys=i===s.selected?{action:true}:i>s.selected?{right:true}:{left:true}
      }
    }else throw new Error('当前进阶验收驱动不支持这个玩法')
    return {...input,...keys}
  }
}
