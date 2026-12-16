// 只判交接后的第一次得失。b 是接手点的原始快照。
export const goals=[
  {id:'clip-113',key:'sixth',title:'第六拍接上，别断连',test:(s,b)=>s.combo>b.combo&&s.misses===b.misses,miss:(s,b)=>s.misses>b.misses},
  {id:'clip-114',key:'post',title:'三颗心送到第一封信',test:(s,b)=>s.score>b.score&&s.lives===b.lives,miss:(s,b)=>s.lives<b.lives},
  {id:'clip-115',key:'line',title:'打穿右边空当，拿第三分',test:(s,b)=>s.score>b.score&&s.last?.reply===1,miss:(s,b)=>s.hp<b.hp}
]
export const visible={
  pulse:({score,combo,hits,lives,misses,last})=>({score,combo,hits,lives,misses,last}),
  stealth:({score,x,y,lives,exposed,event})=>({score,x,y,lives,exposed,event}),
  sport:({score,hp,shots,last})=>({score,hp,shots,reason:last?.reason??null,reply:last?.reply??null})
}
