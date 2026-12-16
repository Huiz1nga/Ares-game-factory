// 两个同一游戏时刻的账本。方向始终是「这次」相对于「原片」。
export function compare(c, original, trial) {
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
