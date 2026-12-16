// AB 两个离散算例。速度用百分之一单位的整数比较，避免边界漂移。
export function sampleTrace(speeds,stop=120){
  if(!Array.isArray(speeds)||!speeds.every(n=>Number.isInteger(n)&&n>=0&&n<=300)||!Number.isInteger(stop)||stop<110||stop>200)throw RangeError('速度参数')
  let steps=0,power=6,total=0,aborts=0
  const frames=[]
  for(const speed of speeds){
    let note='待机'
    if(steps||speed<=110&&power>=3){
      power--
      if(speed>stop){note='中断';steps=0;aborts++}
      else if(++steps===3){total++;steps=0;note='入库'}
      else note=steps+'/3'
    }else if(speed<=110)note='缺电'
    frames.push({speed,note,power,steps,total})
  }
  return {total,power,aborts,frames}
}
// 每段恰需一步。票价在过边时结算。路线只允许原图上的边。
const nodes=['港口','山口','茶园','渡船','集市']
function roads(fee){
  if(!Number.isInteger(fee)||fee<0||fee>2)throw RangeError('票价')
  return [[[1,1],[2,0]],[[3,fee]],[[1,0]],[[4,0]],[]]
}
export function replay(path,fee){
  const map=roads(fee)
  let balance=1,at=0
  if(!Array.isArray(path)||path[0]!==0)return {valid:false}
  for(const next of path.slice(1)){
    const edge=map[at].find(x=>x[0]===next)
    if(!edge||balance<edge[1])return {valid:false,blocked:nodes[at]}
    balance-=edge[1];at=next
  }
  return {valid:at===4,balance}
}
export function plan(fee,budget,compact=false){
  if(!Number.isInteger(budget)||budget<1||budget>1000)throw RangeError('预算')
  const map=roads(fee)
  const pending=[{at:0,left:1,path:[0]}],seen=new Set(),expanded=[]
  for(let i=0;i<pending.length;i++){
    const {at,left,path}=pending[i]
    const key=compact?at:at*2+left
    if(seen.has(key))continue
    if(expanded.length===budget)return {status:'limit',expanded}
    seen.add(key);expanded.push(nodes[at]+'·'+left)
    if(at===4)return {status:'solved',expanded,path,route:path.map(n=>nodes[n]).join(' → '),steps:path.length-1}
    for(const [next,cost] of map[at])if(left>=cost)pending.push({at:next,left:left-cost,path:[...path,next]})
  }
  return {status:'empty',expanded}
}
export function compareMap(fee,budget){
  const original=plan(0,9)
  return {old:replay(original.path,fee),full:plan(fee,budget),naive:plan(fee,budget,true)}
}
