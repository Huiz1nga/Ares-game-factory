// Same-time comparisons for original and local paths. Source copies are verified in branch22/cases.mjs.
// 两个同一游戏时刻的账本。方向始终是「这次」相对于「原片」。
function workshop(c, original, trial) {
  const a=original, b=trial
  if (c?.engine!=='workshop' || !['pulse','switch','sweep'].includes(c.pattern)) return null
  if (![3,5,7].includes(c.target) || !Number.isInteger(c.seed) || c.seed<1 || c.seed>9999) return null
  const shop=c.pattern==='switch', mill=c.pattern==='sweep'
  const [product,material]=shop ? ['份蛋糕','袋面粉'] : mill ? ['块木板','份木料'] : ['瓶果汁','个苹果']
  const nat=n=>Number.isSafeInteger(n) && n>=0
  const same=(x,y)=>Number.isFinite(x) && Number.isFinite(y) && Math.abs(x-y)<1e-6
  const keys=['pattern','world','feel','difficulty','seed','target']
  const amounts=['score','coins','goods','raw','recipe','picked','produced','shipped','spent',
    'revenue','level','rejected','penalty','seconds','rawLimit','goodLimit','maxLevel']

  for (const s of [a,b]) {
    if (!s || !keys.every(k=>c[k]!=null && s[k]===c[k]) ||
        !['playing','won','lost'].includes(s.status) || !amounts.every(k=>nat(s[k])) ||
        !nat(s.upgrade?.invested) || !nat(s.upgrade.price) || !nat(s.upgrade.wood) ||
        !(s.time>=0) || !(s.remaining>=0) ||
        !same(s.remaining,Math.max(0,s.seconds-s.time-s.penalty))) return null

    // 只接受能对上的存货、钱袋和进度，避免把收入错当成可用现金。
    if (s.score>c.target || (s.status==='won' && s.score!==c.target) ||
        (s.status==='playing' && (s.score===c.target || s.remaining<=0)) ||
        s.level>s.maxLevel || s.goods>s.goodLimit || s.raw>s.rawLimit ||
        s.shipped<s.score || s.shipped>s.score*(shop?1:2) || s.produced-s.shipped!==s.goods ||
        s.picked-s.produced*s.recipe-s.level*s.upgrade.wood!==s.raw ||
        s.upgrade.invested!==s.level*s.upgrade.price || s.profit!==s.revenue-s.spent-s.upgrade.invested ||
        (!shop && (s.rejected || s.penalty || s.spent)) || (s.rejected===0)!==(s.penalty===0)) return null
  }
  // 报价被拒会减少余时，不会改变按键已经走过的时间。
  if (!same(a.time,b.time) || a.seconds!==b.seconds || a.coins-a.profit!==b.coins-b.profit ||
      Math.sign(a.rejected-b.rejected)!==Math.sign(a.penalty-b.penalty)) return null

  const diffs=[]
  function note(delta,verb,unit,show) {
    if (delta) diffs.push({delta,text:verb(delta>0)+Math.abs(delta)+unit,show})
  }
  note(b.score-a.score,up=>up?'多交':'少交','单',s=>s.score+'单')
  note(b.coins-a.coins,up=>up?'手里多':'手里少','币',s=>s.coins+'币')
  note(a.penalty-b.penalty,up=>up?'少扣':'多扣','秒',s=>s.rejected?'报价被拒'+s.rejected+'次':'报价未被拒')
  note(b.level-a.level,up=>up?'作坊高':'作坊低','级',s=>'作坊'+s.level+'级')
  note(b.goods-a.goods,up=>up?'多':'少',product,s=>s.goods+product)
  note(b.raw-a.raw,up=>up?'多':'少',material,s=>s.raw+material)
  if (diffs.length) {
    // 优先把不同方向的变化一起呈现，不给两条路线排名。
    const first=diffs[0]
    const second=diffs.find(d=>Math.sign(d.delta)!==Math.sign(first.delta)) || diffs[1]
    const pair=second?[first,second]:[first]
    const extra=diffs.find(d=>!pair.includes(d))
    const fields=extra?[...pair,extra]:pair
    const amountsFor=s=>fields.map(d=>d.show(s)).join('、')
    return {headline:'这次'+pair.map(d=>d.text).join('，'),
      detail:'原片'+amountsFor(a)+'。这次'+amountsFor(b)+'。'}
  }

  // 账面相同也可能有一个能采果、一个仍在等。只看真实可用性和再生时钟。
  if (c.pattern==='pulse' && [a,b].every(s=>s.status==='playing' && s.raw<s.rawLimit &&
      Number.isFinite(s.regrow) && s.regrow>=0 && s.available?.[0]===(s.regrow===0)) &&
      a.available[0]!==b.available[0]) {
    const state=s=>s.available[0]?'可以采果':'采果倒计时显示'+Math.ceil(s.regrow)+'秒'
    return {headline:b.available[0]?'这次可以采果':'这次还要等果树恢复',
      detail:'原片'+state(a)+'，这次'+state(b)+'。'}
  }
  return null
}

// Both endpoints must come from one recipe, one shared prefix and the same tick.
// Standalone: the player may embed compare.toString() without this file.
function traverse(c,original,trial){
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

// Compare parallel endpoints, never a before/after pair. The caller owns
// replay identity: snapshots have a clock and target but no recipe or fork id.
function survive(c,original,trial){
  if(c?.engine!=='survive'||![3,5,7].includes(c.target))return null
  const a=original,b=trial
  const hearts={easy:4,normal:3,hard:2}[c.difficulty]
  function valid(s){
    if(!s||!Number.isFinite(s.time)||s.time<0||!Number.isFinite(s.x)||!Number.isFinite(s.y))return false
    if(s.x<0||s.x>960||s.y<0||s.y>540||(c.difficulty!=null&&s.maxHp!==hearts))return false
    if(!['score','hp','maxHp','shield','gold','wind','hits','blocks','dodges','dashes']
      .every(k=>Number.isSafeInteger(s[k])&&s[k]>=0))return false
    if(s.target!==c.target||s.score>s.target||s.score!==s.gold+s.wind||
       s.maxHp<2||s.maxHp>4||s.hp+s.hits!==s.maxHp||s.shield>1||s.blocks+s.shield>s.gold||
       (s.dodges&&!s.dashes))return false
    if(s.hp===0)return s.status==='lost'&&s.score<s.target
    return s.status===(s.score===s.target?'won':'playing')
  }
  if(!valid(a)||!valid(b)||Math.abs(b.time-a.time)>1e-6||b.maxHp!==a.maxHp)return null

  const diff=(key,unit)=>{
    const n=b[key]-a[key]
    return n?(n>0?'多':'少')+Math.abs(n)+unit:''
  }
  const change=[diff('score','枚光团'),diff('hp','颗心')].filter(Boolean).join('，')
  const shield=a.shield===b.shield?'':b.shield?'你有盾，原片无盾':'你无盾，原片有盾'
  const block=a.blocks===b.blocks?'':'护盾'+(b.blocks>a.blocks?'多':'少')+'挡了'+Math.abs(b.blocks-a.blocks)+'次'
  // A dash can miss every enemy. Only the actual contact counter is credited.
  const dodge=a.dodges===b.dodges?'':(b.dodges>a.dodges?'多':'少')+'躲过'+Math.abs(b.dodges-a.dodges)+'次碰撞'
  const wind=diff('wind','枚提速光团')
  // Display thresholds in logical canvas pixels, not collision or safety tests.
  const dx=b.x-a.x,dy=b.y-a.y
  const position=Math.hypot(dx,dy)<64?'':'位置偏'+
    (Math.abs(dx)<32?'':dx>0?'右':'左')+(Math.abs(dy)<32?'':dy>0?'下':'上')
  const progress='同为'+a.score+'/'+a.target
  const phase={playing:'还在场',won:'已集齐',lost:'心数归零'}
  const rest=[dodge,block,wind,position].filter(Boolean)
  let headline
  if(a.status!==b.status){
    headline='你'+phase[b.status]+'，原片'+phase[a.status]
    if(change)rest.unshift(change)
  }else if(change)headline='比原片'+change
  else if(shield)headline=progress+'，'+shield
  else if(rest.length)headline=rest[0]===position?rest.shift().replace('位置','你的位置比原片'):'比原片'+rest.shift()
  else return null

  if(!change&&!shield)rest.push(progress+'，均剩'+a.hp+'颗心')
  let detail=rest.length?rest.join('，')+'。':''
  if(shield&&(change||a.status!==b.status))detail+=shield+'。'
  if(!detail)detail='你的进度'+b.score+'/'+b.target+'，剩'+b.hp+'颗心。'
  return {headline,detail}
}

export const differences={workshop,traverse,survive}
