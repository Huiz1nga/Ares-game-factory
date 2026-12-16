// 回放只读取公开的棋盘格、预告和行动范围。没有导入场景或读取种子。
export function decide(s){
  const d=(a,b)=>Math.abs(a%s.cols-b%s.cols)+Math.abs(Math.floor(a/s.cols)-Math.floor(b/s.cols))
  let top=-Infinity,choice=s.waitCell
  const take=(i,merit)=>{
    const value=merit-.01*d(i,s.cursor)
    if(value>top){choice=i;top=value}
  }
  if(s.pattern==='switch'){
    for(const i of s.legal){
      const [first,second]=s.foes.slice().sort((a,b)=>a.remaining-b.remaining)
      const arrival=first.next[0]
      // 拦截前后保留返回种子邻格的余量，避免被第二只影越过。
      const early=first.remaining===3&&(!second||second.remaining>=5)
      const cover=(i===arrival&&(first.remaining===2||early))
      const closing=second?d(i,second.next[0]):0
      take(i,(cover?200:0)-20*d(i,s.home)-4*d(i,arrival)-closing)
    }
  }else if(s.pattern==='pulse'){
    for(const i of s.legal){
      let v=0
      for(const e of s.foes){
        const a=s.path.indexOf(e.cell)
        const road=s.path.slice(a+1,a+1+s.stride*s.life)
        const contact=road.findIndex(k=>k!==s.home&&d(i,k)===1)
        if(contact<0)continue
        const lit=e.next.some(k=>s.lit.includes(k))
        v+=(contact<s.stride?100:24)*(lit?.04:1)+a
      }
      const area=s.path.filter(k=>k!==s.home&&d(i,k)===1).length
      take(i,v+area)
    }
  }else{
    return garden(s,d)
  }
  return choice
}

export function makeDriver(config){
  const pause={flow:9,snap:7,weight:12}[config.feel]||9
  let next=0,prev=-1,cell=null,turn=-1
  return (snapshot,tick)=>{
    const s=snapshot
    if(s.status!=='playing')return {}
    const now=Number.isFinite(tick)?tick:s.tick
    if(prev<0||now<prev||s.turn<turn||s.tick===0&&prev>0){
      next=now+28;turn=-1;cell=null
    }
    prev=now
    if(now<next)return {}
    if(turn!==s.turn||cell===null){cell=decide(s);turn=s.turn}
    const dx=cell%s.cols-s.cursor%s.cols
    const dy=Math.floor(cell/s.cols)-Math.floor(s.cursor/s.cols)
    if(dx||dy){
      next=now+pause
      return dx?{left:dx<0,right:dx>0}:{up:dy<0,down:dy>0}
    }
    cell=null
    next=now+31+pause
    return {action:true}
  }
}

// 用棋盘可见的红藤走向做短程推演。只在每回合开始求到下一朵花的短路。
// 落点、光地和红藤均为局部数据，传入的快照完全只读。
function garden(s,d){
  const {vinePath:route,buds,home}=s
  const queue=[{land:s.land,tip:s.shadow.length-1,first:null}]
  const seen=new Set()
  for(let n=0;n<queue.length&&n<2400;n++){
    const {land,tip,first}=queue[n],danger=route[tip+1]
    const free=first===null?s.legal.slice():[]
    if(first!==null){
      for(const i of land)for(const k of [i-1,i+1,i-s.cols,i+s.cols]){
        if(k<0||k>=s.cols*s.rows||d(i,k)>1||k===route[0]||land.includes(k)||free.includes(k))continue
        free.push(k)
      }
    }
    free.sort((a,b)=>Number(buds.includes(b))-Number(buds.includes(a))||d(a,s.cursor)-d(b,s.cursor))
    for(const k of free){
      const choice=first??k
      if(buds.includes(k))return choice
      const j=route.indexOf(k)
      let t=tip,next=[...land,k]
      if(j>0&&j<=tip)t=j-1
      else if(k!==danger){
        if(danger===home)continue
        t++
        if(next.includes(danger)){
          const linked=[home]
          for(const i of linked)for(const c of next)if(c!==danger&&!linked.includes(c)&&d(i,c)===1)linked.push(c)
          next=linked
        }
      }
      const key=t+':'+next.sort((a,b)=>a-b).join(',')
      if(!seen.has(key)){queue.push({land:next,tip:t,first:choice});seen.add(key)}
    }
  }
  return s.legal.find(k=>s.shadow.includes(k))??s.legal[0]??home
}
