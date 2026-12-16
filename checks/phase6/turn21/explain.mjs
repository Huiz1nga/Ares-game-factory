// Keep this function self-contained for the offline player. Only compare snapshots
// from the same uninterrupted run. The caller owns the recipe and replay identity.
export function explain(c,before,after){
  if(c?.engine!=='traverse')return null
  const a=before,b=after,finite=Number.isFinite
  const count=n=>Number.isSafeInteger(n)&&n>=0
  const valid=s=>s&&count(s.tick)&&count(s.score)&&count(s.target)&&s.target>0&&
    (c.target==null||s.target===c.target)&&s.score<=s.target&&count(s.dashes)&&count(s.visited)&&
    [s.fuel,s.capacity,s.capture,s.travel,s.spent,s.x,s.z].every(finite)&&
    s.capacity>0&&s.capture>0&&s.fuel>=0&&s.fuel<=s.capacity&&s.travel>=0&&s.spent>=0&&
    Array.isArray(s.springs)&&s.springs.length===s.target&&s.springs.every(v=>typeof v==='boolean')&&
    s.springs.filter(Boolean).length===s.visited&&
    Array.isArray(s.branches)&&s.branches.length===s.target&&s.branches.every(v=>['','near','spring'].includes(v))&&
    (s.score===s.target?s.status==='won':
      s.status===(s.fuel>0?'playing':'lost')&&finite(s.next?.goal?.x)&&finite(s.next?.goal?.z))
  if(!valid(a)||!valid(b)||a.status!=='playing'||b.tick<=a.tick||
      a.target!==b.target||a.capacity!==b.capacity||a.capture!==b.capture||b.score<a.score||b.dashes<a.dashes||
      a.travel>b.travel||a.spent>b.spent||a.springs.some((v,i)=>v&&!b.springs[i])||
      a.branches.some((v,i)=>v&&b.branches[i]!==v))return null

  const lit=b.score-a.score,refills=b.visited-a.visited,dash=b.dashes-a.dashes
  if(!lit&&(a.next.goal.x!==b.next.goal.x||a.next.goal.z!==b.next.goal.z))return null
  // No unexplained fuel gain. Display endpoints using the game's meter, never
  // equate their difference with the cost of a dash or the amount refilled.
  const moved=b.travel-a.travel,spent=b.spent-a.spent
  if(Math.hypot(b.x-a.x,b.z-a.z)>moved+1e-6||moved>spent+1e-6||
      (!lit&&!refills&&Math.abs(Math.max(0,a.fuel-spent)-b.fuel)>1e-6))return null
  const first=Math.ceil(a.fuel),last=Math.ceil(b.fuel)
  const fuel='灯油 '+(first===last?last:first+' → '+last)
  const progress=b.score+'/'+b.target
  const side=!a.branches[a.score]&&b.branches[a.score]
  const fork=side==='near'?'经过近路一侧':side==='spring'?'经过蓝泉一侧':''
  const sprint=dash?'冲刺 '+dash+' 次':''
  const spring=refills?'蓝泉补给 '+refills+' 次':''
  const join=(...parts)=>parts.filter(Boolean).join('，')
  const facts=(...parts)=>join(...parts)+'。'
  if(b.status==='lost')return {headline:'灯油用尽，巡灯结束',detail:facts('进度 '+progress,fuel)}
  if(lit){
    const headline=b.status==='won'?'全部 '+b.target+' 盏灯都亮了':
      lit===1?'点亮第 '+b.score+' 盏灯':'新点亮 '+lit+' 盏灯'
    return {headline,detail:facts(spring||(lit===1&&fork),sprint,fuel)}
  }
  const distance=s=>Math.hypot(s.next.goal.x-s.x,s.next.goal.z-s.z)
  const from=distance(a),to=distance(b),lamp='第 '+(a.score+1)+' 盏灯'
  const where=to<=b.capture?'已在灯圈内':'距下一盏灯约 '+to.toFixed(1)+' 米'
  if(refills)return {headline:spring,detail:facts(fuel,'进度仍是 '+progress,where)}
  if(fork||dash)return {headline:join(fork,sprint),
    detail:facts(side==='spring'&&!a.springs[a.score]?'这段没补到油':'进度仍是 '+progress,fuel)}
  if((from<=a.capture)!==(to<=b.capture))return {
    headline:(to<=b.capture?'进入':'离开')+lamp+'的金圈',detail:facts('进度仍是 '+progress,fuel)}
  if(Math.abs(to-from)<2||first===last)return null
  return {headline:'离'+lamp+(to<from?'更近了':'更远了'),
    detail:facts('直线距离 '+from.toFixed(1)+' → '+to.toFixed(1)+' 米',fuel)}
}
