// Both endpoints must come from one recipe, one shared prefix and the same tick.
// Standalone: the player may embed compare.toString() without this file.
export function compare(c,original,trial){
  if(c?.engine!=='traverse')return null
  const a=original,b=trial
  const count=v=>Number.isSafeInteger(v)&&v>=0
  const valid=s=>{
    if(!s||!count(s.tick)||!count(s.score)||![3,5,7].includes(s.target)||
       (c.target!=null&&s.target!==c.target)||s.score>s.target||!count(s.visited)||!count(s.dashes)||
       ![s.x,s.z,s.fuel,s.capacity,s.spent,s.travel,s.capture,s.chargeRadius].every(Number.isFinite)||
       s.capacity<=0||s.fuel<0||s.fuel>s.capacity||s.travel<0||s.spent<s.travel-1e-6||
       s.capture<=0||s.chargeRadius<=0||s.fuel+s.spent<s.capacity-1e-6)return false
    if(!Array.isArray(s.springs)||s.springs.length!==s.target||
       !s.springs.every((v,i)=>typeof v==='boolean'&&(!v||i<=s.score))||
       s.springs.filter(Boolean).length!==s.visited||
       !Array.isArray(s.branches)||s.branches.length!==s.target||
       !s.branches.every((v,i)=>v===''||(i<=s.score&&(v==='near'||v==='spring'))))return false
    if(s.score===s.target)return s.status==='won'&&s.next===null
    return s.status===(s.fuel===0?'lost':'playing')&&
      ['goal','spring','rock'].every(k=>Number.isFinite(s.next?.[k]?.x)&&Number.isFinite(s.next?.[k]?.z))
  }
  if(!valid(a)||!valid(b)||a.tick!==b.tick||a.target!==b.target||a.capacity!==b.capacity||
     a.capture!==b.capture||a.chargeRadius!==b.chargeRadius)return null
  const lights=b.score-a.score,visits=b.visited-a.visited,boosts=b.dashes-a.dashes
  if(a.next&&b.next){
    if(lights&&Math.sign(b.next.goal.z-a.next.goal.z)!==Math.sign(lights))return null
    if(!lights&&['goal','spring','rock'].some(k=>a.next[k].x!==b.next[k].x||a.next[k].z!==b.next[k].z))return null
  }
  const gap=s=>Math.hypot(s.x-s.next.goal.x,s.z-s.next.goal.z)
  const sameLamp=!lights&&!!a.next&&!!b.next
  const distance=sameLamp?gap(b)-gap(a):0
  const cost=b.spent-a.spent,travel=b.travel-a.travel
  const delta=n=>n>0?'多':'少'
  const diff=(n,unit)=>delta(n)+' '+Math.abs(n)+unit
  const approx=n=>delta(n)+'约 '+Math.abs(n).toFixed(1)
  const fuelA=Math.ceil(a.fuel),fuelB=Math.ceil(b.fuel)
  const fuel=fuelA===fuelB?'余油均显示 '+fuelB:'余油 '+fuelB+'（原片 '+fuelA+'）'
  const spent=Math.abs(cost)>=.5?'累计耗油'+approx(cost):''
  const range=Math.abs(distance)>=.5?'离下一盏灯'+(distance>0?'远':'近')+'了约 '+Math.abs(distance).toFixed(1)+' 米':''
  const dash=boosts?'冲刺'+diff(boosts,' 次'):''
  const spring=visits?'蓝泉补给'+diff(visits,' 次'):''
  const say=(headline,...parts)=>({headline,detail:parts.filter(Boolean).join('，')+'。'})

  if((a.status==='lost')!==(b.status==='lost')){
    return say(b.status==='lost'?'这次灯油耗尽':'原片灯油耗尽','点亮 '+b.score+' 盏（原片 '+a.score+' 盏）',fuel)
  }
  if(lights)return say('比原片'+delta(lights)+'点亮 '+Math.abs(lights)+' 盏灯',spring||dash,spent,fuel)
  if(visits)return say('蓝泉补给比原片'+diff(visits,' 次'),Math.abs(cost)<1e-6?'耗油相同':spent,fuel,range)
  const side=sameLamp&&b.branches[b.score]
  if(side&&a.branches[a.score]&&a.branches[a.score]!==side){
    const dry=!a.springs[a.score]&&!b.springs[b.score]
    return say('这次经过'+(side==='near'?'近路':'蓝泉')+'一侧',dry?'两边都没在这里补油':'补给次数相同',fuel,range)
  }
  if(sameLamp&&(gap(a)<=a.capture)!==(gap(b)<=b.capture))
    return say(gap(b)<=b.capture?'这次在灯圈内，原片在圈外':'这次在灯圈外，原片在圈内','同为 '+b.score+'/'+b.target,fuel)
  if(boosts)return say('冲刺比原片'+diff(boosts,' 次'),range,spent,fuel)
  if(range)return say(range,'同为 '+b.score+'/'+b.target,spent,fuel)
  if(Math.abs(travel)>=1)return say('行程比原片'+approx(travel)+' 米',spent,fuel)
  if(spent)return say('累计耗油比原片'+approx(cost),'同为 '+b.score+'/'+b.target,fuel)
  return null
}
