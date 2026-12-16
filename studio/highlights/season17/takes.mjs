// 每段 [按键掩码,60 Hz 步数]。左右上下、动作为 1/2/4/8/16。cut 依次为原局切入、交接、精彩与剪出步号。
// 交接后只改一个连续输入区间。声明的是意图长度，游戏判负即截断。
const tap=(period,...masks)=>masks.flatMap(m=>[[m,4],[0,period-4]])
const shipChoice=(key,pause=46)=>[[0,pause],...tap(30,key),...tap(74,16),...tap(50,16),...tap(38,2),...tap(98,16)]
const light=(key,pause=42)=>[[0,pause],...tap(34,key),...tap(76,16)]
const photograph=(key,steps=46)=>[[0,44],[key,steps],[0,65-steps],...tap(41,16)]
export const tapes=[
  {cut:[182,270,546,606],lead:[...tap(24,2,16,16,1,16,16,2,16),[0,54],...tap(24,16)],main:shipChoice(2),other:shipChoice(1)},
  {cut:[128,390,478,542],lead:[...tap(20,2,2,2,8,8),...tap(60,16),...tap(20,1,1,1,8),...tap(60,16),...tap(20,1,4,4,4),[0,10]],main:light(1),other:light(2)},
  {cut:[100,300,426,450],lead:[[4,19],[0,12],[16,4],[0,21],[8,34],[1,27],[0,12],[16,4],[0,21],[1,25],[4,23],[2,4],[0,12],[16,4],[0,21],[2,45],[0,12]],main:photograph(2),other:photograph(1)}
]
export const timing={
  story:[0,120,n=>shipChoice(2,n)],
  tactics:[0,120,n=>light(1,n)],
  aim:[40,52,n=>photograph(2,n)]
}
