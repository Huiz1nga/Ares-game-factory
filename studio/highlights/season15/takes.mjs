// 60 Hz [按键掩码, 持续步数]。左右上下动作为 1/2/4/8/16。cut 指首帧、接手、精彩和尾帧的原局步数。
// 画面前的错误也从 T0 操作而来。两条路径只替换一个方向动作，或改变松手时刻。
const tap=(...a)=>a.flatMap(k=>[[k,4],[0,24]])
const evidence=arrow=>[[0,42],...tap(arrow,16,1,16),[0,30]]
const energy=arrow=>[[0,44],[arrow,4],[0,112],[16,4],[0,34]]
const coast=n=>[[0,42],[1,n],[0,224-n]]
export const tapes=[
  {cut:[8,160,312,344],lead:[[0,16],...tap(2,16),[0,32],...tap(2,16)],main:evidence(1),other:evidence(2)},
  {cut:[72,214,398,412],lead:[[0,6],...tap(4),[0,84],...tap(1,16,4),[0,12]],main:energy(8),other:energy(4)},
  {cut:[86,226,428,492],lead:[[0,65],[2,42],[8,26],[0,93]],main:coast(81),other:coast(102)}
]
