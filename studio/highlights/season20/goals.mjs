// 只判交接后第一次达成或失手。初始快照由正式接手码解得。
export const goals=[
  {id:'clip-110',key:'budget',title:'卖掉第二块蛋糕，别被退单',test:(s,b)=>s.score>b.score&&s.rejected===b.rejected,miss:(s,b)=>s.rejected>b.rejected},
  {id:'clip-111',key:'lamp',title:'先点金灯，别先回蓝泉',test:(s,b)=>s.score>b.score&&s.visited===b.visited,miss:(s,b)=>s.visited>b.visited},
  {id:'clip-112',key:'wind',title:'下一枚拿提速，别掉心',test:(s,b)=>s.wind>b.wind&&s.hp===b.hp,miss:(s,b)=>s.gold>b.gold||s.hp<b.hp}
]
export const visible={
  workshop:({score,goods,coins,rejected,penalty})=>({score,goods,coins,rejected,penalty}),
  traverse:({score,visited,fuel})=>({score,visited,fuel:+fuel.toFixed(2)}),
  survive:({score,wind,gold,shield,blocks,hp})=>({score,wind,gold,shield,blocks,hp})
}
