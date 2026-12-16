// 掩码 1/2/4/8/16 为左、右、上、下、动作。每步 1/60 秒，无直接改状态。
const wait=t=>[[0,t]]
const tap=(m,t=20)=>[[m,3],[0,t-3]]
function run(length,jumps=[]){
  const out=[]
  let at=1
  for(const j of jumps){
    if(j>at)out.push([2,j-at])
    out.push([18,3]);at=j+3
  }
  if(length>=at)out.push([2,length+1-at])
  return out
}
const fruit=jump=>[...wait(46),...run(112,jump?[35]:[]),...wait(36)]
const pair=mask=>[...wait(46),...tap(mask,24),...tap(16,14),...run(292,[41,146]),...wait(42)]
const relay=(...moves)=>moves.flatMap(m=>tap(m))
const bridge=mask=>[...wait(46),...relay(mask,4,2,2,2,8,2),...wait(24)]
export const tapes=[
  {cut:[94,236,334,430],
    lead:[...wait(20),...tap(16,10),...run(196,[47,168]),...wait(10)],
    main:fruit(false),other:fruit(true)},
  {cut:[0,32,284,450],
    lead:wait(32),main:pair(2),other:pair(1)},
  {cut:[96,260,372,470],
    lead:relay(8,2,2,2,2,2,4,2,2,8,2,2,2),
    main:bridge(0),other:bridge(2)}
]
