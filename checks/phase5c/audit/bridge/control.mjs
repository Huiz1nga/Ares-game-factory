// General-purpose, observable-state controllers for calibration only. No answers, input fixtures or hidden title IDs.
import {decision} from '../actions/drivers.mjs'

const move=(x,y,dead=0)=>(Math.abs(x)<=dead?0:x>0?2:1)|(Math.abs(y)<=dead?0:y>0?4:8)
function walk(c){
  let stage=-1,side=false
  return s=>{
    if(s.score!==stage){stage=s.score;side=false}
    const {spring,goal,near}=s.next
    const waypoint=stage%2===0?spring:near
    if(Math.hypot(s.x-waypoint.x,s.z-waypoint.z)<.55||s.z>=waypoint.z+.2)side=true
    const aim=side?goal:waypoint
    const margin=side?s.capture*.5:.23
    const t=c.feel==='weight'?.14:.07
    return move(aim.x-s.x-t*s.vx,aim.z-s.z-t*s.vz,margin)
  }
}
const movement={
  traverse:walk,
  drive:()=>s=>{
    const demand=s.curvature*s.speed*1.45-s.offset*.27-s.lateralSpeed*.11-s.steering*.13
    return move(demand,0,.055)
  },
  fly:c=>s=>{
    const t=c.feel==='weight'?.32:.16
    return move(s.gate.x-s.x-s.vx*t,s.gate.y-s.y-s.vy*t,.45)
  },
  jump:c=>s=>{
    const d=s.nextX-s.x
    const p=s.platforms[s.platform]
    const room=p?(d>0?p.x+p.width-s.x:s.x-p.x):0
    const takeoff=s.grounded&&s.platform===s.score&&room<23
    const drift=c.feel==='weight'?.11:.055
    return move(d-s.vx*drift,0,6)|(takeoff||(!s.grounded&&s.vy<0)?16:0)
  },
  survive:()=>s=>{
    const target=s.cores.slice().sort((a,b)=>Math.hypot(a.x-s.x,a.y-s.y)-Math.hypot(b.x-s.x,b.y-s.y))[0]
    const dx=target.x-s.x,dy=s.y-target.y
    return move(dx-s.vx*.09,dy+s.vy*.09,12)|(!s.cooldown&&Math.hypot(dx,dy)>140?16:0)
  }
}
export const projections={
  drive:s=>[s.offset/(s.roadLimit*3),0],fly:s=>[s.x/50,s.y/50],jump:s=>[s.x/1920,s.y/540],
  traverse:s=>[s.x/80,s.z/100],survive:s=>[s.x/960,s.y/540]
}
function navigation(from,to,w){
  const x=to%w-from%w,y=Math.floor(to/w)-Math.floor(from/w)
  return [...Array(Math.abs(x)).fill(x>0?2:1),...Array(Math.abs(y)).fill(y>0?8:4)].flatMap(m=>[m,0])
}
function alternate(c){
  let queue=[]
  return s=>{
    if(queue.length)return queue.shift()
    let dest
    if(c.engine==='story'){
      const choose=o=>{
        const d=o.delta,stock=s.committed
        const active=v=>v>0?v:-100
        return (!o.warning?100:0)+Math.min(active(stock.fox+d.fox),active(stock.owl+d.owl))*2+
          Math.min(stock.oil+d.oil,c.pattern==='pulse'?stock.rope+d.rope:50)+(o.aided?1:0)
      }
      const right=s.phase==='reply'||choose(s.options[1])>choose(s.options[0])
      queue=[right?2:1,0,16,0];return queue.shift()
    }
    if(c.engine==='tactics'){
      const w=s.cols,dist=(a,b)=>Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w))
      const pref=k=>Math.max(...s.foes.flatMap(e=>e.next.map(p=>1/(.5+Math.abs(dist(p,k)-(s.unit==null?1:0)))-.02*e.remaining)))
      dest=s.legal.slice().sort((a,b)=>pref(b)-pref(a))[0]??s.waitCell
    }
    if(c.engine==='collect'){
      if(c.pattern==='pulse'){
        const eligible=s.available.filter(k=>s.available.some(j=>j!==k&&s.board[j]===s.board[k]))
        dest=s.selected==null?eligible[0]:eligible.find(k=>k!==s.selected&&s.board[k]===s.board[s.selected])
      }else{
        dest=s.selected==null?s.available[0]:s.available.find(k=>k!==s.selected&&s.samples[k%s.cols]===s.board[s.selected])
      }
    }
    if(!Number.isInteger(dest))throw Error('controller no legal action')
    queue=[...navigation(s.cursor,dest,s.cols),16,0]
    return queue.shift()
  }
}
function rotations(){
  let queue=null
  return s=>{
    if(queue)return queue.shift()??0
    const {tiles,rows,cols}=s
    const board=Array(tiles.length).fill(null),turn=(x,n)=>((x<<n)|(x>>(4-n)))&15
    const check=i=>{
      const y=Math.floor(i/cols),x=i%cols,t=board[i]
      const adj=[y?i-cols:-1,x+1<cols?i+1:-1,y+1<rows?i+cols:-1,x?i-1:-1]
      return adj.every((k,d)=>k<0?!(t&1<<d):board[k]==null||Boolean(t&1<<d)===Boolean(board[k]&1<<((d+2)%4)))
    }
    let work=0
    function solve(index,left){
      if(++work>75000)return null
      if(index===tiles.length)return []
      if(board[index]!=null)return solve(index+1,left)
      const t=tiles[index],b=t.partner
      const count=t.source||!t.ports||t.ports===15?1:4
      for(let n=0;n<count;n++){
        const cost=n===3&&b>=0?1:n
        if(cost>left)continue
        board[index]=turn(t.ports,n)
        if(b>=0)board[b]=turn(tiles[b].ports,(4-n)%4)
        if(check(index)&&(b<0||check(b))){
          const solution=solve(index+1,left-cost)
          if(solution)return [...Array(cost).fill(cost===n?index:b),...solution]
        }
        board[index]=null;if(b>=0)board[b]=null
      }
      return null
    }
    const solution=solve(0,s.limit)
    if(!solution)throw Error('rotation solver unresolved')
    queue=[]
    let cursor=s.cursor
    for(const v of solution){queue.push(...navigation(cursor,v,cols),16,0);cursor=v}
    return queue.shift()??0
  }
}
export function controller(c){
  if(Object.hasOwn(movement,c.engine))return movement[c.engine](c)
  if(c.engine==='deck'){
    let queue=[]
    return s=>{
      if(queue.length)return queue.shift()
      const pool=s.phase==='play'?s.hand:s.offers
      const value=p=>p.playable===false?-Infinity:p.cost>s.energy&&s.phase==='play'?-5:
        p.light+Math.min(p.gain,s.cap-s.energy)*1.3-.1*p.cost
      const i=pool.reduce((b,p,j)=>value(p)>value(pool[b])?j:b,0)
      const step=i===s.selected?[]:[(i-s.selected+3)%3===1?2:1,0]
      queue=[...step,...Array(s.travel??18).fill(0),16,0]
      return queue.shift()
    }
  }
  switch(c.engine){
    case 'story':if(c.pattern!=='switch')return alternate(c);break
    case 'collect':case 'tactics':if(c.pattern!=='sweep')return alternate(c);break
    case 'circuit':if(c.pattern!=='pulse')return rotations();break
    case 'pulse':return null // announced chart/phrase schema is not the registered beat/edge schema
  }
  return decision(c.engine)
}
