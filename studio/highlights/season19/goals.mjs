// 接手后每步检查，第一次满足即达成。分岔预览不能代替玩家完成挑战。
export const goals=[
  {id:'clip-107',key:'bend',title:'留在路面上，穿过第一道绿门',test:s=>s.score>=1&&!s.offRoad,miss:s=>s.offRoad},
  {id:'clip-108',key:'ring',title:'连过两环，一环不漏',test:s=>s.score>=2&&s.misses===0,miss:s=>s.misses>0},
  {id:'clip-109',key:'ledge',title:'回头捡起漏掉的星',test:(s,b)=>s.score>=1&&s.platform===b.platform,miss:(s,b)=>s.platform!==b.platform}
]
export const visible={
  drive:s=>({score:s.score,offRoad:s.offRoad,kmh:s.kmh,nextGate:+s.nextGate.toFixed(2)}),
  fly:s=>({score:s.score,gateIndex:s.gateIndex,misses:s.misses,retries:s.retries,event:s.event}),
  jump:s=>({score:s.score,platform:s.platform,grounded:s.grounded,jumps:s.jumps})
}
