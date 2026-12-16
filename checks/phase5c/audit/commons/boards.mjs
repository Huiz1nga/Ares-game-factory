// Public snapshots only. No production solver, hint, coaching, replay, or score writes.
import {must} from '../bridge/plan.mjs'
export const boards=['merge','logic','settle']
const steps=[1,2,4,8]
export const shift=(s,i,k)=>{
  const j=i+({1:-1,2:1,4:-s.cols,8:s.cols})[k]
  return j<0||j>=s.rows*s.cols||Math.abs(j%s.cols-i%s.cols)+Math.abs(Math.floor(i/s.cols)-Math.floor(j/s.cols))!==1?-1:j
}
export const near=(s,i)=>steps.map(k=>shift(s,i,k)).filter(j=>j>=0)
const path=(s,a,b)=>{
  const dx=b%s.cols-a%s.cols,dy=Math.floor(b/s.cols)-Math.floor(a/s.cols)
  return [...Array(Math.abs(dx)).fill(dx<0?1:2),...Array(Math.abs(dy)).fill(dy<0?4:8)]
}
export function lines(s,b){
  const hit=new Set()
  for(let i=0;i<b.length;i++)for(const k of [2,8]){
    const j=shift(s,i,k),n=j<0?-1:shift(s,j,k)
    if(n>=0&&b[i]&&b[i]===b[j]&&b[j]===b[n])for(const v of [i,j,n])hit.add(v)
  }
  return [...hit]
}
function fruit(s){
  const b=s.board,opts=[]
  for(const [i,v] of b.entries())if(v&&v<11)for(const j of near(s,i)){
    const move=[...path(s,s.cursor,i),16,...path(s,i,j)]
    if(s.pattern==='sweep'){
      if(v===b[j]||j<i)continue
      const after=b.slice()
      after[i]=b[j];after[j]=v
      const matched=lines(s,after)
      if(matched.some(x=>after[x]===s.wanted))opts.push({move,rank:matched.length})
    }else if(b[j]===v&&s.pattern==='switch'){
      if(v>5||near(s,j).some(n=>b[n]===v+5))opts.push({move,rank:v>5?3:2})
    }else if(b[j]===v&&v===s.wanted&&s.pattern==='pulse'){
      for(const n of near(s,j))if(n!==i&&b[n]===v)opts.push({move:[...move,...path(s,j,n)],rank:1})
    }
  }
  must(opts.length,'no productive public pair')
  return [...opts.sort((a,b)=>b.rank-a.rank||a.move.length-b.move.length)[0].move,16]
}
function combinations(a,n){
  if(!n)return [[]]
  if(a.length<n)return []
  return a.flatMap((x,i)=>combinations(a.slice(i+1),n-1).map(r=>[x,...r]))
}
function town(s){
  const open=s.tiles.flatMap((v,i)=>v==='empty'?[i]:[])
  let plan
  if(s.pattern==='switch'){
    // One connected component. Each tower supplies five units and each mine feeds four mills.
    const mines=Math.ceil(s.target/4),power=Math.ceil((mines+s.target)/5)
    const types=[...Array(power).fill(0),...Array(mines).fill(1),...Array(s.target).fill(2)]
    for(const start of open){
      const cells=[start]
      for(const i of cells)for(const j of near(s,i))if(!cells.includes(j)&&open.includes(j))cells.push(j)
      if(cells.length>=types.length){plan=types.map((tool,i)=>[cells[i],tool]);break}
    }
  }else{
    outer:for(const count of [1,2,3,4])for(const sites of combinations(open,count)){
      const served=open.filter(i=>!sites.includes(i)&&near(s,i).some(j=>sites.includes(j)&&
        (s.pattern==='sweep'||Math.abs(j-i)===1)))
      for(let h=1;h<=Math.min(s.target,served.length);h++)for(const homes of combinations(served,h)){
        let points=h
        if(s.pattern==='pulse')for(const i of homes)points+=near(s,i).filter(j=>j>i&&homes.includes(j)).length
        if(points>=s.target&&(s.pattern==='sweep'?2:1)*count+2*h<=s.money){
          plan=[...sites.map(i=>[i,0]),...homes.map(i=>[i,1])];break outer
        }
      }
    }
  }
  must(plan,'no connected town')
  const stream=[]
  let at=s.cursor,tool=s.tool
  for(const [i,t] of plan){
    stream.push(...path(s,at,i),16)
    if(t!==tool)stream.push((t-tool+3)%3===1?8:4)
    stream.push(16)
    at=i;tool=t
  }
  return stream
}
function pathToPlate(s){
  const queue=[[s.player,[]]],seen=new Set([s.player]),goal=s.goals[s.lit.length]
  for(const [pos,route] of queue){
    if(pos===goal)return route
    for(const k of steps){
      let to=pos
      do{
        const next=shift(s,to,k)
        if(next<0||s.walls.includes(next))break
        if(s.pattern==='switch'&&(next===s.closed||s.goals.indexOf(next)>s.lit.length))break
        to=next
      }while(s.pattern==='pulse')
      if(!seen.has(to)){seen.add(to);queue.push([to,[...route,k]])}
    }
  }
  throw Error('no legal plate path')
}
function boxes(s){
  const start={pos:s.player,boxes:s.boxes,lit:s.lit,path:[],rank:0}
  const queue=[start],visited=new Map()
  for(let expanded=0;queue.length&&expanded<15000;expanded++){
    queue.sort((a,b)=>b.rank-a.rank)
    const item=queue.pop(),{pos,boxes,lit,path:p}=item
    if(!boxes.length)return p
    const key=[pos,boxes.slice().sort().join(','),lit.slice().sort().join(',')].join('/')
    if((visited.get(key)??Infinity)<=p.length)continue
    visited.set(key,p.length)
    const dist=new Map([[pos,[]]])
    for(const [from,walk] of dist)for(const k of steps){
      const to=shift(s,from,k)
      if(to<0||s.walls.includes(to))continue
      if(!boxes.includes(to)){
        if(!dist.has(to))dist.set(to,[...walk,k])
        continue
      }
      const dest=shift(s,to,k)
      if(dest<0||s.walls.includes(dest)||boxes.includes(dest))continue
      const next=[...p,...walk,k]
      if(next.length>s.remaining)continue
      const others=boxes.filter(x=>x!==to),done=lit.slice()
      if(s.goals.includes(dest)&&!done.includes(dest))done.push(dest)
      else{
        const free=steps.map(d=>shift(s,dest,d)).map(n=>n>=0&&!s.walls.includes(n))
        if(!(free[0]&&free[1]||free[2]&&free[3]))continue
        others.push(dest)
      }
      const pending=s.goals.filter(g=>!done.includes(g))
      const minPush=others.reduce((n,x)=>n+Math.min(...pending.map(g=>path(s,x,g).length)),0)
      if(next.length+minPush<=s.remaining)queue.push({pos:to,path:next,boxes:others,lit:done,
        rank:next.length+2*minPush+6*others.length})
    }
  }
  throw Error('box path search bound')
}
export function boardDriver(c){
  let queue=[],began=false
  return s=>{
    if(s.animating||s.move||s.pending||s.motionFrames)return 0
    if(!queue.length){
      const once=c.engine==='settle'||c.engine==='logic'&&c.pattern==='sweep'
      if(began&&once)throw Error('route exhausted')
      const commands=c.engine==='merge'?fruit(s):c.engine==='settle'?town(s):c.pattern==='sweep'?boxes(s):pathToPlate(s)
      must(commands.length,'empty path')
      queue=commands.flatMap(k=>[k,0])
      began=true
    }
    return queue.shift()
  }
}
