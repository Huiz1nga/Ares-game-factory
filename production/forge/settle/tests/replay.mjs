// 只读快照。从可用地块与邻居估算下一个落点，优先给现有设施找住户。
function plan(f,alternate){
  const {cols,tiles,cells,pattern}=f
  const x=i=>i%cols,y=i=>Math.floor(i/cols)
  const dist=(i,j)=>Math.abs(x(i)-x(j))+Math.abs(y(i)-y(j))
  const next=i=>cells.filter(c=>dist(c.id,i)===1)
  let best=-Infinity,choice
  for(const a of cells){
    const i=a.id
    if(tiles[i]!=='empty')continue
    const neighbors=next(i),free=neighbors.filter(b=>b.kind==='empty')
    const touch=neighbors.filter(b=>b.kind==='home'&&b.active)
    const offer=(kind,value)=>{
      if(value<=0||f.costs[kind]>f.money)return
      const bias=(alternate?i:tiles.length-i)*.001
      const priority=value-dist(i,f.cursor)*.02+bias
      if(priority>best){best=priority;choice={i,kind}}
    }
    if(pattern==='switch'){
      const linked=neighbors.filter(v=>v.net>=0).length
      if(f.placed&&!linked)continue
      offer(!f.power?'power':!f.ore?'mine':'mill',1+linked+free.length*.1)
    }else if(pattern==='sweep'){
      const pool=neighbors.some(n=>n.kind==='water')
      const park=neighbors.some(n=>n.kind==='park')
      if(pool)offer('home',10+Number(park)*6+free.length*.1)
      const more=touch.filter(n=>!n.park).length
      if(more)offer('park',more*9)
      offer('water',free.length)
    }else{
      const seen=neighbors.some(n=>n.kind==='tree'&&y(n.id)===y(i)||n.kind==='pond'&&x(n.id)===x(i))
      if(seen)offer('home',15+touch.length*3+free.length*.05)
      for(const kind of ['tree','pond']){
        const works=free.filter(n=>kind==='tree'?y(n.id)===y(i):x(n.id)===x(i))
        if(!works.length)continue
        const links=works.map(n=>next(n.id).filter(z=>z.kind==='home'&&z.active).length)
        offer(kind,works.length+Math.max(...links)*3+works.reduce((v,n)=>v+next(n.id).length,0)*.07)
      }
    }
  }
  return choice
}

export function makeDriver(config,alternate=false){
  let goal,previous
  return (f,tick)=>{
    const out={left:false,right:false,up:false,down:false,action:false}
    if(f.status!=='playing'||f.pending||f.move||tick<13||f.age<.22)return out
    const stamp=f.tiles.join('-')
    if(!goal||previous!==stamp||!tick){
      goal=plan(f,alternate)
      previous=stamp
    }
    if(!goal)return out
    if(f.phase==='map'){
      const dx=goal.i%f.cols-f.cursor%f.cols
      const dy=Math.floor(goal.i/f.cols)-Math.floor(f.cursor/f.cols)
      out[dx>0?'right':dx<0?'left':dy>0?'down':dy<0?'up':'action']=true
    }else{
      const diff=(f.options.indexOf(goal.kind)-f.tool+f.options.length)%f.options.length
      out[diff===0?'action':diff===1?'down':'up']=true
    }
    return out
  }
}
