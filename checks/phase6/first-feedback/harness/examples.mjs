// Development demonstrations only. No production test fixtures or replay files.
// A controller sees a copy of the same public snapshot as an interactive author.
import {createProbe,listGuides} from './index.mjs'

export function samples(){
  return listGuides().flatMap(({engine,pattern},i)=>
    ['ink','alpine','dusk','neon'].map((world,n)=>({
      engine,pattern,world,seed:1+(671+83*i+1559*n)%9999,
      feel:['flow','weight','snap'][(n+Math.floor(i/3))%3],
      difficulty:['easy','normal','hard'][(i+n)%3],
      target:[3,5,7][(2*i+n)%3],
      tempo:['steady','relaxed','quick','think','watch','strike'][(i+5*n)%6]
    })))
}

const tap=key=>key?{[key]:true}:{}
const axis=(x,d=0)=>x>d?'right':x< -d?'left':null
const steer=(x,y,d)=>({...tap(axis(x,d)),...tap(y>d?'down':y< -d?'up':null)})
const goto=(s,to)=>axis(to%s.cols-s.cursor%s.cols)||
  (to===s.cursor?'action':to>s.cursor?'down':'up')

// Search only the visible board. Avoid walls, out-of-order plates and lit cells.
function route(s,start,goal,forbidden,slide){
  const todo=[[start,null]],seen=new Set([start])
  for(const [cell,first] of todo){
    if(cell===goal)return first
    for(const [key,step] of [['up',-s.cols],['down',s.cols],['left',-1],['right',1]]){
      let to=cell
      do{
        const k=to+step
        if(k<0||k>=s.cols*s.rows||forbidden.has(k)||
          (Math.abs(step)===1&&Math.floor(k/s.cols)!==Math.floor(to/s.cols)))break
        to=k
      }while(slide)
      if(!seen.has(to)){seen.add(to);todo.push([to,first||key])}
    }
  }
}
function puzzle(s){
  const bad=new Set([...s.walls,s.closed,...s.boxes])
  if(s.pattern==='sweep'){
    const push=s.previews.find(x=>!x.block&&x.pushTo!=null)
    if(push)return push.key
    for(const box of s.boxes){
      for(const d of [1,-1,s.cols,-s.cols]){
        if(Math.abs(d)===1&&(box%s.cols===0||box%s.cols===s.cols-1))continue
        if(bad.has(box+d)||bad.has(box-d)||box+d<0||box+d>=s.rows*s.cols)continue
        const next=route(s,s.player,box-d,bad,false)
        if(next)return next
      }
    }
    return null
  }
  if(s.pattern==='switch')for(const i of s.goals.slice(s.score+1))bad.add(i)
  return route(s,s.player,s.goals[s.score],bad,s.pattern==='pulse')
}
function clueIndex(s){
  const c=s.clue
  return s.options.findIndex((o,i)=>{
    if(s.pattern==='sweep'){
      const wait=o.depart-c.dial-c.correction
      return wait<0||wait>c.wait
    }
    if(s.pattern==='switch')return c.marks.includes(o.mark)===(c.shapeRule==='except')
    return c.reverse?o.to[c.route.at(-1)]===c.origin:s.options[c.origin].to[c.route[0]]===i
  })
}
function objectSlot(s){
  if(s.pattern==='sweep')return s.available.find(i=>i%s.cols===s.request.at%s.cols&&Math.abs(i-s.request.at)===s.cols)
  const fits=(i,j)=>i!==j&&(s.pattern==='pulse'?s.board[i]===s.board[j]:s.samples[j%s.cols]===s.board[i])
  return s.selected===null?s.available.find(i=>s.available.some(j=>fits(i,j))):s.available.find(j=>fits(s.selected,j))
}

function author(c){
  let guide=[],point=0
  const sweep=c.pattern==='sweep',dual=c.pattern==='switch'
  return (s,t)=>{
    if(s.status!=='playing'||s.score>0)return {}
    const tick=t%20===0
    switch(c.engine){
      case 'drive':return tap(axis(.31*s.speed*s.curvature-.065*s.offset-.82*s.slip-.045*s.steering,.015))
      case 'jump':{
        const edge=s.platforms[0].x+s.platforms[0].width
        return {...tap(axis(s.nextX-s.x-.10*s.vx,10)),action:!s.grounded||s.x>edge-35}
      }
      case 'fly':return steer(s.dx-s.vx*.2,-s.dy+s.vy*.2,1)
      case 'traverse':{
        const g=s.visited?s.next.goal:s.next.spring
        return steer(g.x-s.x-.2*s.vx,s.z-g.z+.2*s.vz,.32)
      }
      case 'survive':{
        const g=s.cores.find(x=>x.kind===(dual?'wind':'gold'))
        return g?steer(g.x-s.x,g.y-s.y,9):{}
      }
      case 'circuit':case 'construct':case 'idle':case 'quest':return t===0?tap('action'):{}
      case 'workshop':return tick&&!s.move?tap(axis(s.recommended-s.selected)||(s.available[s.selected]?'action':null)):{}
      case 'settle':case 'story':case 'deck':return tick&&t<=80?tap('action'):{}
      case 'tactics':{
        if(!tick)return {}
        if(!dual)return t===0?tap('action'):{}
        const place=s.foes.flatMap(f=>f.next).find(i=>s.legal.includes(i))
        return tap(goto(s,place??s.waitCell))
      }
      case 'collect':{
        const slot=objectSlot(s)
        return slot==null||!tick?{}:tap(goto(s,slot))
      }
      case 'duel':{
        if(s.phase==='cue'&&!s.airborne)return tap(axis(s.goal-s.lane))
        return s.canReturn?tap('action'):tap(axis(s.requiredAim-s.aim))
      }
      case 'pulse':{
        const n=s.next
        return n&&n.ticksUntil<=1&&(sweep?n.releaseInTicks>1:n.ticksUntil===1)?tap(n.key):{}
      }
      case 'stealth':{
        if(s.moving||s.stunned||t%3)return {}
        if(s.canPost)return tap('action')
        const dest=s.pads.find(p=>!p.marked)||s.mail
        const off=new Set(s.cells.flatMap((v,i)=>['wall','lit'].includes(v)?[i]:[]))
        return tap(route(s,s.y*s.cols+s.x,dest.y*s.cols+dest.x,off,false))
      }
      case 'sport':{
        if(dual)return {...tap(axis(s.aimTarget-s.player-s.velocity/s.brake,.18)),action:s.receive.canSwing&&s.receive.inReach}
        if(!['aim','charge'].includes(s.phase))return {}
        return {...tap(axis(s.aimTarget-s.aim-s.velocity/s.brake,.045)),
          action:s.phase==='aim'?s.aligned:!s.aligned||Math.abs(s.power-(s.green[0]+s.green[1])/2)>.03}
      }
      case 'merge':{
        if(!tick||s.moves)return {}
        if(!guide.length)guide=s.suggested
        if(!guide.length)return {}
        if(point===guide.length)return tap('action')
        const k=goto(s,guide[point])
        if(k==='action'){
          point++
          if(!sweep&&!dual&&point>1)return point===guide.length?tap('action'):tap(goto(s,guide[point]))
        }
        return tap(k)
      }
      case 'logic':return tick&&!s.motionFrames&&s.last?.pushed==null?tap(puzzle(s)):{}
      case 'dispatch':{
        if(!tick||s.move)return {}
        const line=sweep?s.selected:dual?1:s.window.id
        return tap(axis(line-s.selected)||(s.lanes[line].assigned<s.lanes[line].need?'action':null))
      }
      case 'expedition':{
        const goals=s.sites.filter(x=>!x.shut&&x.state==='ready')
        const dist=o=>Math.hypot(o.x-s.home.x,o.y-s.home.y)
        const g=s.load?s.home:goals.sort((a,b)=>dist(a)-dist(b))[0]
        if(!g||s.load&&s.atCamp)return {}
        return s.near>=0&&!s.load?tap('action'):steer(g.x-s.x,g.y-s.y,14)
      }
      case 'deduce':return tick&&s.phase===0?tap(axis(clueIndex(s)-s.selected)||'action'):{}
      case 'aim':return {...steer(s.subject.x-s.x-s.vx*.14,s.subject.y-s.y-s.vy*.14,12),action:!!s.ready}
      default:throw Error(c.engine)
    }
  }
}
export function demonstrate(config,frames=600){
  const probe=createProbe(config),decide=author(config),inputs=[]
  for(let t=0;t<frames;t++){
    const keys=decide(probe.snapshot(),t)
    const last=inputs.at(-1)
    if(last&&JSON.stringify(keys)===JSON.stringify(last.keys))last.frames++
    else inputs.push({frames:1,keys})
    probe.step(keys)
  }
  return {config,inputs,report:probe.report()}
}
