// Only the visible board and request are used. No hints, seed, future drops,
// internal game objects or test hooks are read.
function choose(s){
  const cells=s.board,w=s.cols
  const near=cells.map((v,i)=>[i+1,i-1,i+w,i-w].filter(j=>
    j>=0&&j<cells.length&&(Math.abs(i-j)===w||Math.floor(i/w)===Math.floor(j/w))))
  if(s.pattern==='switch'){
    let pair
    for(const [i,v] of cells.entries()){
      if(!v||v===11)continue
      for(const j of near[i]){
        if(v!==cells[j])continue
        if(v>5)return [i,j]
        if(near[j].some(k=>cells[k]===v+5))pair=[i,j]
      }
    }
    return pair
  }
  if(s.pattern==='pulse'){
    let path=[]
    function visit(route){
      if(route.length>path.length)path=route
      if(path.length===5)return
      for(const j of near[route.at(-1)]){
        if(cells[j]===s.wanted&&!route.includes(j))visit([...route,j])
      }
    }
    for(const [i,v] of cells.entries())if(v===s.wanted)visit([i])
    return path.length>=3?path:null
  }
  // Try a visible swap, then count in both directions from the moved fruit.
  for(const [i,v] of cells.entries()){
    if(v!==s.wanted)continue
    for(const j of near[i]){
      if(cells[j]===v)continue
      for(const step of [1,w]){
        let count=1
        for(const dir of [step,-step]){
          for(let k=j+dir;k!==i&&cells[k]===v;k+=dir){
            if(step===1&&Math.floor(k/w)!==Math.floor(j/w))break
            count++
          }
        }
        if(count>=3)return [i,j]
      }
    }
  }
}
export function makeDriver(config){
  if(config.engine!=='merge')throw new TypeError('需要 merge 配置')
  let path,serial=-1,last=-1,next=0
  return (s,tick)=>{
    const now=s.tick??tick
    if(now<last){path=null;next=0}
    last=now
    if(s.status!=='playing'||s.animating||now<next||now<9)return {}
    if(!path||serial!==s.serial){
      serial=s.serial
      path=choose(s)
      if(!path)throw Error('公开棋盘没有找到可完成的操作')
    }
    const n=s.selection.length
    const goal=path[n]
    next=now+4
    if(goal===undefined||goal===s.cursor)return {action:true}
    const dx=goal%s.cols-s.x
    if(dx)return dx>0?{right:true}:{left:true}
    return goal>s.cursor?{down:true}:{up:true}
  }
}
