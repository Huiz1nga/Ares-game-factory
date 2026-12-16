// 造场出品。所有输入均为 [掩码, 60 Hz 步数]。左 1，右 2，上 4，下 8，动作 16，松手 0。
// cut 为原局 [切入, 接手, 精彩, 剪出]，lead 从零步开始，两条路线分别接在 lead 后面。
const bend=(key,steps=32)=>[[0,30],[key,steps],[0,38-steps],[16,90]]
const dive=steps=>[[0,26],[8,steps],[0,88-steps]]
const ledge=(key,steps=12)=>[[0,24],[key,steps],[0,50-steps],[2,9],[16,19],[2,46],[0,16]]
export const tapes=[
  {lead:[[16,32],[2,22],[0,96]],main:bend(2),other:bend(16),cut:[16,150,286,308]},
  {lead:[[2,51],[4,37],[0,36],[16,54],[0,12],[1,29],[0,9]],
    main:dive(54),other:dive(14),cut:[40,228,314,342]},
  {lead:[[2,21],[18,42],[0,33]],main:ledge(1),other:ledge(16),cut:[8,96,246,260]}
]
// 在相同长度的录像里，只拉长或缩短第一次按住的时间。
export const timing={
  drive:[16,37,n=>bend(2,n)],
  fly:[35,72,dive],
  jump:[8,18,n=>ledge(1,n)]
}
