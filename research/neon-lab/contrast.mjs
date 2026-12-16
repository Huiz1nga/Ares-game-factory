import {more} from './more.mjs'
// A small original comparison. Only the scenario below is tested, not the full proposed game.
export function growth(bonus=10,firstCost=4){
  // Integer tenths. Between two clicks production uses the previously bought rate.
  let bank=40,rate=10,at=0,facilities=0
  return [3,10,18,26,34].map((tick,j)=>{
    bank+=(tick-at)*rate
    at=tick
    const cost=[3,5,firstCost,6,9][j]*10,can=bank>=cost
    const before=bank
    if(can){
      bank-=cost
      if(j<2)rate+=bonus
      else facilities++
    }
    return {tick,before:before/10,after:bank/10,rate:rate/10,can,facilities}
  })
}
export function supply(delay){
  const purchases=[1000,4000,7000,10000]
  const due=[2000,5000,8000,11000]
  const stock=purchases.map(t=>t+delay)
  let filled=0
  return due.map(t=>{
    const onHand=stock.filter(a=>a<=t).length-filled
    if(onHand>0)filled++
    return {tick:t,can:onHand>0,filled}
  })
}
export function pulse(tolerance){
  const targets=[600,1200,1800,2400],inputs=[640,1272,1873,2430]
  return targets.map((goal,i)=>{
    const error=Math.abs(inputs[i]-goal)
    return {tick:goal,input:inputs[i],error,can:error<=tolerance}
  })
}
export function evidence(){
  const fast=growth(10),slow=growth(2)
  const pretty=x=>x.toFixed(1)
  return [
    {family:'order-resource',name:'降低成长速度，真的会买不起吗？',state:'rejected',flag:'原提议未通过',
      premise:'起始 4 滴，每秒产 1 滴。第 3、10 秒分别花 3、5 滴提升产速，第 18、26、34 秒分别尝试花 4、6、9 滴扩建。比较每次提升 1 和 0.2 滴 / 秒。',
      headings:['点击时间','本次费用','提升 1 后余额','提升 0.2 后余额'],
      rows:fast.map((a,i)=>[a.tick+' 秒',[3,5,4,6,9][i],pretty(a.after),pretty(slow[i].after)]),
      outcome:'两种条件下 5 次操作均可执行。较慢一组在第 18 秒支付前有 '+pretty(slow[2].before)+' 滴，付完还剩 '+pretty(slow[2].after)+' 滴。原建议提到第 18、26 秒买不起，未成立。不能用余额变少来证明决策不同。',
      repair:'若仅为验证边界，把首次扩建费用改为 19 滴，同样第 18 秒快组有 '+pretty(fast[2].before)+' 滴，慢组有 '+pretty(slow[2].before)+' 滴。此时才会一组能买、一组买不起。此费用只用于试验。'},
    {family:'stock-time',name:'同一批补货，晚到会少交几单？',state:'example',flag:'独立算例通过',
      premise:'第 1、4、7、10 秒各买一件，第 2、5、8、11 秒各来一单。库存留到下一单，缺货订单不等待。同一时刻先到货再交付。',
      headings:['到期时间','本单需求','0.5 秒到货','2 秒到货'],
      rows:supply(500).map((a,i)=>[a.tick/1000+' 秒','1 件',a.can?'交付':'缺货',supply(2000)[i].can?'交付':'缺货']),
      outcome:'只改到货时间，准时交付从 4 单降到 3 单。起初没有库存，慢组的第一笔货在第 3 秒才到。',
      repair:'边界检查也成立。延迟 1,000 毫秒能赶上首单，1,001 毫秒会错过。此算例不包含定价、收益和完整经营流程。'},
    {family:'move-window',name:'按键慢一毫秒，结果会变吗？',state:'example',flag:'独立算例通过',
      premise:'同一组节拍和按键，只把允许的绝对偏差从 72 毫秒改为 100 毫秒。压线也算成功。用例展示判定差异，未验证真人感受。',
      headings:['节拍时刻','实际偏差','允许 72 毫秒','允许 100 毫秒'],
      rows:pulse(72).map((a,i)=>[a.tick+' ms',a.error+' ms',a.can?'命中':'错过',pulse(100)[i].can?'命中':'错过']),
      outcome:'严格组命中 3 次，宽松组命中 4 次。第 2 下正好偏了 72 毫秒，两组均命中。第 3 下偏了 73 毫秒，只有宽松组命中。',
      repair:'这是单次按键对目标拍点的试算。复述相邻节奏和绕过缺口另需验证，不能直接共用此结论。'},
    ...more()
  ]
}
