// 60 Hz，左右上下和动作位为 1/2/4/8/16。cut 四项均为原局步号，依次为开场、接手、精彩、结尾。
const tap=(period,...keys)=>keys.flatMap(k=>[[k,4],[0,period-4]])
const run=(jump,next)=>[[2,jump],[18,4],[2,next-jump-4],[18,4],[2,296-next-4]]
const pair=dir=>[[0,42],...tap(24,dir,16),[2,28],[16,4],[2,53],[16,4],[2,207]]
const dock=count=>[[0,42],[1,count],[0,154-count]]
const hand=dir=>[[0,46],...tap(32,dir,16,1,16),[0,44]]
export const tapes=[
  {cut:[336,416,614,802],lead:[...tap(24,1,16),...run(39,96),...tap(24,16,2,16)],main:pair(2),other:pair(1)},
  {cut:[48,212,358,408],lead:[[8,12],[2,57],[16,4],[2,59],[16,4],[1,69],[0,7]],main:dock(62),other:dock(92)},
  {cut:[8,138,304,356],lead:[[0,18],...tap(30,16,1,16,1)],main:hand(8),other:hand(4)}
]
