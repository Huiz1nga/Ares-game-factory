// Observation-only, one pass. No game-side automation, hint text, recommendations or saved states.
const press=k=>[k,0]
const face=(delta,epsilon=.05)=>Math.abs(delta)<=epsilon?0:delta<0?1:2
const align=(a,b)=>a.x===b.x&&a.y===b.y
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)

function story(s){
  if(s.confirming)return [0]
  if(s.phase==='reply')return [16,0]
  const rate=o=>{
    if(s.clue){
      const c=s.clue
      const same=c.pairs.find(p=>p.object===o.object).mark===c.mark
      return Number((same!==c.negative)!==c.reversed)
    }
    const after=k=>s.committed[k]+o.delta[k]
    const food=Math.min(after('oil'),s.committed.rope||o.delta.rope?after('rope'):99)
    const hearts=Math.min(after('fox'),after('owl'))
    return (hearts<=0||food<0?-1e4:0)+food+hearts*2+Number(o.aided)
  }
  const best=Number(rate(s.options[1])>rate(s.options[0]))
  return [best?2:1,0,16,0]
}

function pulse(s){
  const n=s.next
  if(!n)return [0]
  if(s.holding)return [n.releaseInTicks>1?16:0]
  return [n.ticksUntil===1?({action:16,left:1,right:2})[n.key]:0]
}

function idle(s){
  if(s.move||s.pending)return [0]
  let target
  if(s.available[3])target=3
  else if(s.pattern==='pulse'){
    if(s.heat&&s.warehouse<2&&s.available[2])target=2
    else if(s.available[0])target=0
    else if(s.available[1])target=1
    else return [0]
  }else{
    if(s.pattern==='sweep'&&s.available[2]&&!s.double)target=2
    else if(s.quarry<2&&s.available[0])target=0
    else if(s.furnace<1&&s.available[1])target=1
    else if(s.pattern==='switch'&&s.available[2]&&(s.capacity<6||s.coins<s.buildCash)&&
      (s.price>=5||s.crystals===s.capacity))target=2
    else return [0]
  }
  return target===s.selected?press(16):press((target-s.selected+4)%4===3?1:2)
}

function sport(s){
  if(s.receive){
    const r=s.receive
    if(s.phase==='return'||s.phase==='result')return [0]
    if(s.phase==='receive'&&s.age+1/60>=r.duration-.013&&r.inReach)return press(16|(r.open>0?2:1))
    return [face(r.x-s.player-s.velocity/s.brake,.09)]
  }
  if(!s.green)return [0]
  if(s.phase==='aim'||s.phase==='charge'){
    const steer=face(s.aimTarget-s.aim-s.velocity/s.brake,.058)
    const reached=s.power>=(s.green[0]+s.green[1])/2
    const charge=s.phase==='aim'?s.aligned:!reached
    return [steer|(charge?16:0)]
  }
  return [0]
}

function quest(s){
  if(s.phase!=='run'){
    if(!s.options.length)return press(16)
    const rank=o=>o.kind==='fruit'?6:o.kind==='rest'?5:o.kind==='recruit'?4:1
    const want=s.options.reduce((a,b,i)=>rank(b)>rank(s.options[a])?i:a,0)
    return want===s.selected?press(16):press(s.options.length===2&&want===0?1:2)
  }
  const need=s.mission.stars-s.stars
  const count=s.nodes.length-s.cursor
  if(s.next&&s.grounded&&need>0&&s.stamina>0&&s.next.x-s.x<Math.max(70,s.vx*.34)&&
    (s.stamina>=need||count===need||s.stamina>=2))return [18,2]
  return [2]
}
const moves=[[0,1,8],[0,-1,4],[1,0,2],[-1,0,1]]
function safePath(s,to){
  const queue=[[s.x,s.y,0]],seen=new Set([s.x+s.y*s.cols])
  for(const [x,y,m] of queue){
    if(x===to.x&&y===to.y)return m
    for(const [dx,dy,key] of moves){
      const X=x+dx,Y=y+dy,j=X+s.cols*Y
      if(X<0||X>=s.cols||Y<0||Y>=s.rows||seen.has(j)||['wall','lit','warning'].includes(s.cells[j]))continue
      seen.add(j);queue.push([X,Y,m||key])
    }
  }
  return 0
}
function stealth(s){
  if(s.stunned||s.moving||s.wait)return [0]
  if(s.canPost)return press(16)
  const unmarked=s.pads.filter(p=>!p.marked).sort((a,b)=>dist(a,s)-dist(b,s))
  if(unmarked.length){
    if(align(s,unmarked[0]))return [0]
    return [safePath(s,unmarked[0])]
  }
  if(s.pads.length)return [safePath(s,s.mail)]
  const side=Math.sign(s.mail.x-s.x)
  if(!side)return [s.mail.y<s.y?4:8]
  const lantern=s.lamps.find(l=>(l.column-s.x)*side>0&&Math.abs(l.column-s.x)<=(s.pattern==='pulse'?2:1))
  if(lantern){
    const y=s.pattern==='pulse'?Math.floor(s.rows/2):(lantern.side===1?0:s.rows-1)
    if(y!==s.y)return [s.y<y?8:4]
    const need=Math.ceil((s.pattern==='pulse'?3.65:1.6)*(s.stepFrames+s.repeatPause))
    // Wait on the safe lip of a crossing. Once inside, keep moving.
    if(Math.abs(lantern.column-s.x)===(s.pattern==='pulse'?2:1)&&lantern.openFor<need)return [0]
  }
  return [side>0?2:1]
}

export const drivers={story,pulse,idle,sport,quest,stealth}
export function driver(c){
  const fn=drivers[c.engine]
  if(!fn)throw Error('driver unavailable')
  let queue=[]
  return s=>{
    if(!queue.length)queue=fn(s)
    return queue.shift()
  }
}
