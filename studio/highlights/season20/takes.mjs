// 造场出品。RLE [掩码, 60 Hz 步数]，左 1、右 2、上 4、下 8、动作 16、松手 0。
// cut 为原局 [切入, 接手, 精彩, 剪出]，lead 从原局第 1 步起，两路分别接在 lead 后。
const tap=(...keys)=>keys.flatMap(k=>[[k,4],[0,17]])
const price=(k,wait=30)=>[[0,wait],[k,5],[0,57-wait],[16,5],[0,59]]
const fork=(k,n=60)=>[[0,26],[k,n],[0,10],[4,82],[0,120-n]]
const shield=(k,n=36)=>[[0,22],[k,n],[0,96-n]]
export const tapes=[
  {lead:[...tap(16,2,16,16,2,4,16),[4,4],[0,15]],main:price(8),other:price(4),cut:[46,166,244,292]},
  {lead:[[22,6],[6,46],[4,104],[2,53],[0,37]],main:fork(1),other:fork(8),cut:[40,246,462,484]},
  {lead:[[1,45],[16,5],[0,10],[2,56],[0,10]],main:shield(4),other:shield(8),cut:[10,126,188,244]}
]
export const timing={
  workshop:[5,55,n=>price(8,n)],
  traverse:[55,75,n=>fork(1,n)],
  survive:[32,43,n=>shield(4,n)]
}
