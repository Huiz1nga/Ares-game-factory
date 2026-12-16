// 仅用同局首尾的公开账本。不要把末尾的订单报价或最后一个动作当作整段收入。
export function explain(c,before,after) {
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
