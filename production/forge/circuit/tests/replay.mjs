// No game imports, seed use or hidden layout. The driver reconstructs a closed
// network from the same visible ports, source marks, goals and gear couplings.
const clockwise=mask=>((mask*2)&15)+(mask>>3)
function rotate(tile,n){
  let ports=tile.ports
  while(n--)ports=clockwise(ports)
  return {...tile,ports}
}
function solve(s){
  const {tiles,cols:w,rows:h}=s
  const delta=[-w,1,w,-1]
  const neighbors=tiles.map((_,i)=>delta.map((d,j)=>
    (j===1&&i%w===w-1)||(j===3&&i%w===0)||i+d<0||i+d>=tiles.length?-1:i+d))
  const groups=[]
  const assigned=Array(tiles.length).fill(null)
  function unit(ids,options){groups.push({ids,options})}
  if(s.pattern==='pulse'){
    for(let x=0;x<w;x++){
      const ids=Array.from({length:h},(_,y)=>y*w+x)
      unit(ids,Array.from({length:x?h:1},(_,k)=>({
        values:ids.map((_,i)=>tiles[ids[(i-k+h)%h]]),
        actions:Array(k).fill(w+x)
      })))
    }
  }else{
    for(const [i,t] of tiles.entries()){
      if(t.partner>=0&&t.partner<i)continue
      const paired=t.partner>=0
      const indices=paired?[i,t.partner]:[i]
      const count=!t.ports||t.source||t.ports===15?1:
        !paired&&(t.ports===5||t.ports===10)?2:4
      unit(indices,Array.from({length:count},(_,k)=>({
        values:paired?[rotate(t,k),rotate(tiles[t.partner],(4-k)%4)]:[rotate(t,k)],
        actions:paired&&k===3?[t.partner]:Array(k).fill(i)
      })))
    }
  }
  // A closed network is sufficient. Loose unneeded ports are allowed in play.
  function fits(group,option){
    for(let j=0;j<group.ids.length;j++){
      const i=group.ids[j],mask=option.values[j].ports
      for(let d=0;d<4;d++){
        const nb=neighbors[i][d],open=Boolean(mask&(1<<d))
        if(nb<0){if(open)return false;continue}
        const other=assigned[nb]||option.values[group.ids.indexOf(nb)]
        if(other&&open!==Boolean(other.ports&(1<<((d+2)%4))))return false
      }
    }
    return true
  }
  // Distances provide a source-to-goal order; checking the ends rejects
  // isolated loops and cross-wired sources without running the game.
  function distances(){
    const seen=Array(tiles.length).fill(0),depth=Array(tiles.length).fill(Infinity)
    for(const [i,t] of assigned.entries())if(t.source){
      const queue=[i]
      seen[i]|=t.source;depth[i]=0
      for(const a of queue)for(let d=0;d<4;d++){
        const b=neighbors[a][d]
        if(!(assigned[a].ports&(1<<d))||b<0||(seen[b]&t.source))continue
        seen[b]|=t.source;depth[b]=Math.min(depth[b],depth[a]+1);queue.push(b)
      }
    }
    return assigned.every((t,i)=>!t.goal||t.goal===seen[i])?depth:null
  }
  const picks=[]
  function visit(rest,budget){
    if(!rest.length){
      const depth=distances()
      if(!depth)return null
      return picks.map(({g,v})=>({depth:Math.min(...g.ids.map(i=>depth[i])),actions:v.actions}))
        .sort((a,b)=>a.depth-b.depth).flatMap(p=>p.actions)
    }
    let chosen=null,options=null,lowerBound=0
    for(const g of rest){
      const allowed=g.options.filter(v=>v.actions.length<=budget&&fits(g,v))
      if(!allowed.length)return null
      lowerBound+=Math.min(...allowed.map(v=>v.actions.length))
      if(lowerBound>budget)return null
      if(!chosen||allowed.length<options.length){chosen=g;options=allowed}
    }
    for(const v of options.sort((a,b)=>a.actions.length-b.actions.length)){
      chosen.ids.forEach((i,k)=>{assigned[i]=v.values[k]})
      picks.push({g:chosen,v})
      const result=visit(rest.filter(g=>g!==chosen),budget-v.actions.length)
      if(result)return result
      picks.pop()
      for(const i of chosen.ids)assigned[i]=null
    }
    return null
  }
  return visit(groups,s.remaining)
}

export function makeDriver(config){
  if(config.engine!=='circuit')throw TypeError('需要 circuit 配置')
  let plan,initialMoves,nextKey=0,lastTick=-1
  return (snapshot,tick)=>{
    const s=snapshot
    if(s.status!=='playing')return {}
    const now=s.tick??tick
    if(!plan||now<lastTick){
      plan=solve(s)
      if(!plan)throw Error('当前剩余步数下未找到完整闭合解')
      initialMoves=s.moves
      nextKey=now+10
    }
    lastTick=now
    if(now<nextKey||s.animating)return {}
    const at=plan[s.moves-initialMoves]
    if(at===undefined)throw Error('操作序列耗尽')
    const dx=at%s.cols-s.x,dy=Math.floor(at/s.cols)-s.y
    const key=dx?(dx<0?'left':'right'):dy&&s.pattern!=='pulse'?(dy<0?'up':'down'):'action'
    nextKey=now+(key==='action'?s.turnFrames+5:5)
    return {[key]:true}
  }
}
