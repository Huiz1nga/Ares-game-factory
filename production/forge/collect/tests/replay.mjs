// 只读公开棋面，不使用布局种子或预制答案。每次方向键或确认均只点一帧。
export function decide(s,wrong=false){
  const {cols:n,cursor,available,selected,board}=s
  const d=(i,j)=>Math.abs(i%n-j%n)+Math.abs(Math.floor(i/n)-Math.floor(j/n))
  const nearest=(list,cost=i=>d(i,cursor))=>list.slice().sort((a,b)=>cost(a)-cost(b))[0]
  if(s.pattern==='sweep'){
    const valid=available.filter(i=>(d(i,s.request.at)===1)!==wrong)
    return nearest(valid)
  }
  if(selected!==null){
    return nearest(available.filter(i=>i!==selected&&
      ((s.pattern==='pulse'?board[i]===s.held:s.samples[i%n]===s.held)!==wrong)),
      i=>d(cursor,i)-(s.pattern==='switch'&&board[i]===s.samples[selected%n]?20:0))
  }
  let choice,shortest=Infinity
  for(const a of available)for(const b of available){
    if(a===b)continue
    const match=s.pattern==='pulse'?board[a]===board[b]:s.samples[b%n]===board[a]
    if(match===wrong)continue
    const bonus=s.pattern==='switch'&&board[b]===s.samples[a%n]?14:0
    const cost=d(a,cursor)+d(a,b)-bonus
    if(cost<shortest){shortest=cost;choice=a}
  }
  return choice
}
export function makeDriver(config,wrong=false){
  const pace=({snap:14,flow:18,weight:22})[config.feel]
  let next=-1,previous=-1,cell=null,turn=-1
  return (s,tick)=>{
    if(s.status!=='playing')return {}
    const now=Number.isFinite(tick)?tick:s.tick
    if(previous<0||now<previous||turn>s.turn||(s.tick===0&&previous>0)){
      next=now+45;cell=null;turn=-1
    }
    previous=now
    if(now<next)return {}
    if(cell===null||s.turn!==turn){cell=decide(s,wrong);turn=s.turn}
    if(!Number.isInteger(cell))throw Error('没有可用落点')
    const dx=cell%s.cols-s.cursor%s.cols,dy=Math.floor(cell/s.cols)-Math.floor(s.cursor/s.cols)
    if(dx||dy){
      next=now+pace
      return {[dx?dx>0?'right':'left':dy>0?'down':'up']:true}
    }
    cell=null;next=now+42
    return {action:true}
  }
}
