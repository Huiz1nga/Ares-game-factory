// Only the current game’s function is embedded in the receiver.
// studio/orchard/counter21/explain.mjs
// 仅用同局首尾的公开账本。不要把末尾的订单报价或最后一个动作当作整段收入。
function workshop(c,before,after) {
  const a=before, b=after
  if (c?.engine!=='workshop' || !['pulse','switch','sweep'].includes(c.pattern) ||
      a?.status!=='playing' || !['playing','won','lost'].includes(b?.status)) return null
  const shop=c.pattern==='switch', mill=c.pattern==='sweep'
  const [raw,unit,item,piece,upgrade]=shop ? ['面粉','袋','蛋糕','份','添炉']
    : mill ? ['木料','份','木板','块','扩建'] : ['苹果','个','果汁','瓶','精酿']
  const nat=n=>Number.isSafeInteger(n) && n>=0
  const totals=['serial','score','shipped','produced','picked','revenue','spent','level','rejected','penalty']
  for (const s of [a,b]) {
    if (!['pattern','world','feel','difficulty','target','seed'].every(k=>c[k]!=null && s[k]===c[k]) ||
        !Number.isFinite(s.time) || s.time<0 || !nat(s.upgrade?.invested) ||
        !nat(s.upgrade.wood) || s.upgrade.invested!==s.upgrade.price*s.level ||
        ![...totals,'goods','raw','coins','recipe'].every(k=>nat(s[k])) || s.score>s.target ||
        s.produced-s.shipped!==s.goods || s.shipped<s.score || s.shipped>s.score*(shop?1:2) ||
        s.picked-s.produced*s.recipe-s.level*s.upgrade.wood!==s.raw ||
        s.profit!==s.revenue-s.spent-s.upgrade.invested) return null
  }
  if (b.time<=a.time || b.serial<=a.serial || totals.some(k=>b[k]<a[k])) return null

  const orders=b.score-a.score, sent=b.shipped-a.shipped, sales=b.revenue-a.revenue
  const bought=b.spent-a.spent, invested=b.upgrade.invested-a.upgrade.invested
  const made=b.produced-a.produced, stocked=b.picked-a.picked, cash=b.coins-a.coins
  const refused=b.rejected-a.rejected, penalty=b.penalty-a.penalty
  if (cash!==sales-bought-invested || invested<0 || (invested>0)!==(b.level>a.level) ||
      sent<orders || sent>orders*(shop?1:2) || (sales>0)!==(orders>0) ||
      (refused>0)!==(penalty>0) || (shop ? (bought>0)!==(stocked>0) : bought || refused)) return null

  // 最多两句。单量、收入和支出都是区间差，钱袋与存货为终点余额。
  const money=cash===0?'钱袋没变':'钱袋'+(cash>0?'多了':'少了')+Math.abs(cash)+'币'
  const inventory=b.goods?'还剩'+b.goods+piece+item:item+'已售完'
  const costs=[]
  if (bought) costs.push('进货花'+bought+'币')
  if (invested) {
    const wood=(b.level-a.level)*b.upgrade.wood
    costs.push(upgrade+'花'+invested+'币'+(wood?'和'+wood+'份木料':''))
  }
  if (refused) costs.push(refused+'次报价被拒，扣了'+penalty+'秒')
  if (orders) {
    const income='交'+orders+'单收'+sales+'币'
    return {headline:inventory+'，现有'+b.coins+'币',
      detail:[income,...costs].join('，')+'。'+money+'。'}
  }
  if (costs.length) {
    const stock=stocked&&!made?raw+'现有'+b.raw+unit:item+'现有'+b.goods+piece
    return {headline:money+'，'+stock,detail:costs.join('，')+'。'}
  }
  if (made || stocked) {
    const headline=made?'新做了'+made+piece+item:'新收了'+stocked+unit+raw
    return {headline,detail:raw+'现有'+b.raw+unit+'，'+item+'现有'+b.goods+piece+'。'}
  }
  return null
}

// checks/phase6/turn21/explain.mjs
// Keep this function self-contained for the offline player. Only compare snapshots
// from the same uninterrupted run. The caller owns the recipe and replay identity.
function traverse(c,before,after){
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

// checks/phase6/veer21/explain.mjs
// Same-attempt endpoints, sampled after simulation steps. This function is
// serialized alone by the host. Keep helpers and constants inside it.
function survive(c,before,after){
  const a=before,b=after
  if(c?.engine!=='survive'||a?.status!=='playing'||!b)return null
  const counters=['wind','gold','hits','blocks','dashes','dodges']
  function valid(s){
    if(!['score','target','maxHp','hp','shield',...counters]
      .every(k=>Number.isSafeInteger(s[k])&&s[k]>=0))return false
    if(s.target!==c.target||s.score>s.target||s.maxHp<1||s.hp+s.hits!==s.maxHp||
       s.score!==s.wind+s.gold||s.shield>1||s.blocks+s.shield>s.gold||
       (s.dodges>0&&s.dashes===0)||!Number.isFinite(s.time)||s.time<0)return false
    if(s.hp===0)return s.status==='lost'&&s.score<s.target
    return s.status===(s.score===s.target?'won':'playing')
  }
  if(!valid(a)||!valid(b)||a.maxHp!==b.maxHp||b.time<=a.time||
     counters.some(k=>b[k]<a[k]))return null

  const wind=b.wind-a.wind,gold=b.gold-a.gold,hit=b.hits-a.hits,
    block=b.blocks-a.blocks,dodge=b.dodges-a.dodges
  // Gold pickups can refresh an existing shield. They do not stack.
  if(block+b.shield>a.shield+gold||
     (!block&&b.shield!==Number(Boolean(a.shield||gold)))||
     (!gold&&b.shield!==a.shield-block))return null
  // A dash, motion, a hint or cooldown change alone shows no resolved outcome.
  if(!(wind||gold||hit||block||dodge))return null

  const gained=wind&&wind===gold?'提速和护盾各'+wind+'枚':
    [wind&&wind+'枚提速',gold&&gold+'枚护盾'].filter(Boolean).join('、')
  const lost=hit?'掉了'+hit+'颗心':'没掉心'
  const blocked=block?'护盾挡了'+block+'次':''
  const avoided=dodge?'躲过'+dodge+'次碰撞':''
  let headline
  if(b.status==='won')headline='集齐'+b.target+'枚光团'
  else if(b.status==='lost')headline='心数归零，本局结束'
  else if(block)headline=blocked+'，'+lost
  else if(dodge)headline=avoided+'，'+lost
  else if(hit)headline=lost
  else headline='捡到'+gained

  const final=b.status!=='playing',facts=[]
  if(gained&&(final||block||dodge||hit))facts.push('捡到'+gained)
  if(block&&final)facts.push(blocked)
  if(dodge&&(final||block))facts.push(avoided)
  if(hit&&final)facts.push(lost)
  const end=['进度'+b.score+'/'+b.target]
  if(b.hp)end.push((hit?'剩':'')+b.hp+'颗心')
  if(b.shield)end.push('当前有盾')
  else if(block)end.push('护盾已用完')
  return {headline,detail:(facts.length?facts.join('，')+'。':'')+end.join('，')+'。'}
}

export const explainers={workshop,traverse,survive}
