// Uniform display budget, one policy per engine, no IDs and no state edits.
// Each call may use the current public snapshot and the policy's own small memory only.
export function decide(c,s,t,m){
  const p=c.pattern,w=s.cols||1,h=s.rows||1,x=i=>i%w,y=i=>Math.floor(i/w)
  const dist=(i,j)=>Math.abs(x(i)-x(j))+Math.abs(y(i)-y(j))
  const adjacent=i=>[i-1,i+1,i-w,i+w].filter(j=>j>=0&&j<w*h&&dist(i,j)===1)
  const horiz=(v,a=0)=>v< -a?1:v>a?2:0
  const vert=(v,a=0)=>v< -a?4:v>a?8:0
  const at=(i,k=s.cursor)=>i==null||i<0?0:k===i?16:horiz(x(i)-x(k))||vert(y(i)-y(k))
  const select=i=>i==null||i<0?0:i===s.selected?16:horiz(i-s.selected)
  const pulse=(key,n=6)=>t%n===0?key:0
  const least=(xs,cost)=>xs.reduce((a,b)=>a==null||cost(b)<cost(a)?b:a,undefined)
  if(['dispatch','deduce','expedition','construct'].includes(c.engine))return steer(c,s)
  switch(c.engine){
    case 'drive':return 16|horiz(s.curvature*40-s.offset*.85-s.lateralSpeed*.36-s.steering*.85,.12)
    case 'fly':return horiz(s.dx-s.vx*.21,.37)|vert(-s.dy+s.vy*.21,.37)
    case 'jump':{
      const platform=s.platforms[s.platform]||s.platforms[s.lastPlatform]
      const dir=Math.sign(s.nextX-s.x)
      const left=platform?Math.abs(platform.cx+dir*platform.width/2-s.x):0
      if(s.grounded&&left<51&&s.vx*dir>85)m.up=true
      if(!s.grounded&&s.vy>0)m.up=false
      return horiz(s.nextX-s.x-s.vx*(s.grounded?.025:.11),5)|(m.up?16:0)
    }
    case 'traverse':{
      if(!s.next)return 0
      const {goal,spring}=s.next
      if(s.z>=spring.z-.36)m.reached=s.score
      const dest=m.reached===s.score?goal:spring
      return horiz(dest.x-s.x-s.vx*.14,.39)|(vert(s.z-dest.z+s.vz*.14,.4))
    }
    case 'survive':{
      const target=least(s.cores,k=>Math.hypot(k.x-s.x,k.y-s.y))
      if(!target)return 0
      return horiz(target.x-s.x-s.vx*.07,6)|vert(target.y-s.y-s.vy*.07,6)|pulse(16,97)
    }
    case 'aim':return s.ready?16:horiz(s.subject.x-s.x-s.vx*.11,6)|vert(s.subject.y-s.y-s.vy*.11,6)
    case 'sport':{
      if(s.receive){
        if(s.receive.canSwing&&s.receive.inReach)return 16|horiz(s.receive.open)
        return horiz(s.receive.x-s.player-s.velocity*.11,.1)
      }
      if(!s.green)return 0
      const direction=horiz(s.aimTarget-s.aim-s.velocity*.15,.14)
      return direction|(s.aligned&&s.power<s.green[0]+.012?16:0)
    }
    case 'pulse':{
      const n=s.next
      if(!n||n.ticksUntil>1||n.releaseInTicks<1)return 0
      return ({left:1,right:2,action:16})[n.key]||16
    }
    case 'duel':{
      if(s.ticksToBeat!=null){
        const move=s.aimReady?0:horiz(s.requiredAim)
        return move|(s.canReturn&&s.ticksToBeat<=1?16:0)
      }
      return s.airborne?0:pulse(horiz(s.goal-s.lane),5)
    }
    case 'quest':{
      if(s.phase!=='run')return pulse(16,13)
      const leap=s.next&&s.next.x-s.x<120&&s.next.x>s.x+40
      return 2|(leap?16:0)
    }
    case 'stealth':{
      if(s.canPost)return pulse(16)
      if(s.moving||s.stunned)return 0
      const goal=s.pads.find(v=>!v.marked)||s.mail
      const index=v=>v.x+w*v.y,start=index(s.position),end=index(goal)
      if(start===end)return 0
      const todo=[[start]],seen=new Set([start])
      for(const route of todo)for(const next of adjacent(route.at(-1))){
        if(seen.has(next)||['wall','lit'].includes(s.cells[next]))continue
        if(next===end)return pulse(at(route[1]??next,start))
        seen.add(next);todo.push([...route,next])
      }
      return 0
    }
    case 'story':{
      if(s.phase!=='choice')return pulse(16,14)
      if(s.clue?.pairs){
        const mark=s.clue.pairs.find(o=>(o.mark===s.clue.mark)!==s.clue.negative)
        return pulse(select(s.options.findIndex(o=>o.object===mark?.object)),14)
      }
      const cost=i=>{
        const op=s.options[i],stock=Object.fromEntries(Object.entries(s.stock).map(([k,v])=>[k,v+(op.delta?.[k]??0)]))
        return (op.warning?20:0)-2*Math.min(stock.fox,stock.owl)-(p==='pulse'?Math.min(stock.oil,stock.rope):stock.oil*.6)
      }
      return pulse(select(least(s.options.map((_,i)=>i),cost)),14)
    }
    case 'workshop':return s.move||s.pending?0:pulse(select(s.recommended),7)
    case 'deck':{
      if(s.move||s.pending)return 0
      if(s.phase!=='play')return pulse(16,12)
      const playable=s.hand.flatMap((q,i)=>q.playable?[i]:[])
      const best=least(playable,i=>-(s.hand[i].preview?.light??s.hand[i].light)*5-s.hand[i].gain)
      return pulse(best==null?(s.recycle?16:8):select(best),8)
    }
    case 'idle':{
      if(s.move||s.pending)return 0
      const key=s.available[3]?3:p==='pulse'?(s.charge>=3?1:0):
        p==='switch'&&s.available[2]&&s.coins<s.buildCash?2:s.available[1]?1:s.available[0]?0:null
      return pulse(select(key),7)
    }
    case 'collect':{
      const a=s.available
      let next
      if(s.request)next=a.find(i=>dist(i,s.request.at)===1)
      else if(p==='switch'){
        const pick=s.selected??a[0]
        next=s.selected==null?pick:a.find(i=>s.samples[x(i)]===s.board[pick])
      }else next=a.find(i=>s.selected==null?a.some(j=>i!==j&&s.board[i]===s.board[j]):s.selected!==i&&s.board[i]===s.board[s.selected])
      return pulse(at(next),6)
    }
    case 'tactics':{
      const foe=least(s.foes,r=>r.remaining),goal=foe?.next?.[0]
      const next=least(s.legal,i=>p==='sweep'?Math.min(...s.buds.map(j=>dist(i,j))):goal==null?0:dist(i,goal))
      return pulse(at(next??s.waitCell),5)
    }
    case 'merge':{
      if(s.animating)return 0
      if(!m.plan?.length&&s.suggested.length)m.plan=s.suggested.slice()
      if(!m.plan?.length)return 0
      if(t%8)return 0
      const goal=m.plan[0],key=at(goal)
      if(key!==16)return key
      m.plan.shift()
      if(p==='pulse'&&s.selection.length&&m.plan.length)return 0
      return 16
    }
    case 'settle':{
      if(s.move||s.pending||t%7)return 0
      const installed=s.tiles.map((v,i)=>v==='empty'||v==='rock'?-1:i).filter(i=>i>=0)
      const free=s.tiles.flatMap((v,i)=>v==='empty'?[i]:[])
      if(!free.length)return 0
      const base=p==='switch'?'power':p==='pulse'?'tree':'water'
      const match=i=>adjacent(i).filter(j=>s.tiles[j]===base&&(p!=='pulse'||y(i)===y(j))).length
      const dwell=free.filter(match)
      const plan=p==='switch'?[0,1,2,2,1,2,2][installed.length%7]:dwell.length?1:0
      const rank=i=>-adjacent(i).filter(j=>free.includes(j)).length-3*adjacent(i).filter(j=>installed.includes(j)).length
      const cell=least(p!=='switch'&&plan===1?dwell:free,rank)
      if(s.mode==='map')return at(cell)
      return plan===s.tool?16:plan>s.tool?8:4
    }
    case 'logic':{
      if(t%7)return 0
      if(p==='sweep'){
        const goal=i=>Math.min(...s.goals.map(j=>dist(i,j)))
        const opts=s.previews.filter(q=>!q.block&&q.to!==s.player)
        m.visits??={}
        const cost=o=>o.pushTo!=null?30*(goal(o.pushTo)-goal(o.to))+(m.visits[o.to]||0):
          Math.min(...s.boxes.filter(i=>!s.goals.includes(i)).map(i=>dist(o.to,i)))+(m.visits[o.to]||0)*2
        const move=least(opts,cost)
        if(!move)return 16
        m.visits[s.player]=(m.visits[s.player]||0)+1
        return ({left:1,right:2,up:4,down:8})[move.key]||0
      }
      const q=[[s.player]],seen=new Set([s.player])
      for(const route of q)for(const n of adjacent(route.at(-1))){
        const blocked=i=>s.walls.includes(i)||s.closed?.includes(i)
        if(blocked(n))continue
        let end=n
        const d=n-route.at(-1)
        if(p==='pulse')while(adjacent(end).includes(end+d)&&!blocked(end+d))end+=d
        if(seen.has(end))continue
        if(end===s.current)return at(route[1]??end,s.player)
        q.push([...route,end]);seen.add(end)
      }
      return 0
    }
    case 'circuit':{
      if(t%6||s.animating)return 0
      if(m.plan===undefined)m.plan=lights(s,p==='pulse')
      if(!m.plan.length)return 0
      const goal=m.plan[0],key=p==='pulse'?(horiz(goal-s.x)||16):at(goal)
      if(key===16)m.plan.shift()
      return key
    }
    default:throw Error('engine outside registry')
  }
}
// Search visible reciprocal ports. No extra calls to createScene or step.
function lights(s,slide){
  const w=s.cols,h=s.rows,b=s.tiles.map(q=>q.ports),all=s.tiles.map((_,i)=>i)
  const rotate=(v,k)=>((v<<k)|(v>>(4-k)))&15
  const possible=i=>{
    const v=b[i],x=i%w
    if(!x&&(v&8)||x===w-1&&(v&2)||i<w&&(v&1)||i>=w*(h-1)&&(v&4))return false
    return (i<w||!!(v&1)===!!(b[i-w]&4))&&(!x||!!(v&8)===!!(b[i-1]&2))
  }
  const plan=[]
  let nodes=0
  function solve(i){
    if(++nodes>25000)return false
    if(i===(slide?w:b.length))return slide?all.every(possible):true
    if(slide){
      const a=Array.from({length:h},(_,j)=>b[i+w*j])
      for(let n=0;n<h;n++){
        for(let j=0;j<h;j++)b[i+j*w]=a[(j-n+h)%h]
        if(solve(i+1)){plan.unshift(...Array(n).fill(i));return true}
      }
      return false
    }
    const q=s.tiles[i],other=q.partner,prev=b[i],paired=other>=0?b[other]:0
    const rounds=q.source||!q.ports||other>=0&&other<i?1:4
    for(let n=0;n<rounds;n++){
      b[i]=rotate(prev,n)
      if(other>i)b[other]=rotate(paired,(4-n)%4)
      if(possible(i)&&solve(i+1)){plan.unshift(...Array(n).fill(i));return true}
    }
    b[i]=prev
    if(other>i)b[other]=paired
    return false
  }
  solve(0);return plan
}

