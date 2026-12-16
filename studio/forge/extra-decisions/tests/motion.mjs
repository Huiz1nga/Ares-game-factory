import {round} from './desk.mjs'

// 看实际车线修方向。两侧共用一个闭环，仅改变提示指定的那一步。
function drive(c,d,b){
  const p=c.pattern
  const inertia={snap:.24,flow:.30,weight:.40}[c.feel]
  let old=0,elapsed=0,maxEdge=0,away=0
  while(d.s.status==='playing'&&d.s.score<2){
    const s=d.s
    if(s.curvature&&!old)old=Math.sign(s.curvature)
    const slip=s.lateralSpeed+s.steering*s.speed*inertia*.28
    const demand=s.curvature*s.speed**2*inertia-slip-1.8*s.offset
    let dir=Math.abs(demand)>.85?Math.sign(demand):0
    if(p==='switch'&&s.score===1&&b&&elapsed<18)dir=old
    const boost=p==='sweep'?!b&&s.score===0:p==='pulse'?s.score===Number(!b):false
    const next=d.step({left:dir<0,right:dir>0,action:boost})
    if(s.score===1)elapsed++
    maxEdge=Math.max(maxEdge,Math.abs(next.offset))
    away+=Number(next.offRoad)
    const read=()=>({speed:round(next.speed),edge:round(Math.abs(next.offset)),maxEdge:round(maxEdge),away})
    if(next.score===1&&!d.marks.first)d.mark('first',read())
    if(s.score===1&&elapsed===18)d.mark('reverse',read())
  }
  d.mark('end',{offFrames:away,peakOffset:round(maxEdge)})
}

function jump(c,d,b){
  const p=c.pattern
  let apex=Infinity,second=null
  const start=d.s.platforms[0]
  while(d.s.status==='playing'&&(p!=='switch'||d.s.score<2)&&d.t<350){
    const s=d.s,k=d.helpers.controls(s)
    if(p==='sweep'&&b&&s.jumps===0)k.action=true
    if(p==='switch'&&b&&s.jumps===1&&!s.grounded&&s.vy>0&&s.platforms[1].y-s.y<=14)k.action=true
    if(p==='pulse'&&b&&s.jumps===2&&d.t-second>=3)k.action=false
    const a=d.step(k)
    if(a.jumps!==s.jumps){
      if(a.jumps===1)d.mark('launch',{x:round(s.x),runway:round(start.x+start.width-s.x)})
      if(a.jumps===2){
        second=d.t
        d.mark('second',{type:a.jumpKind,x:round(s.x),distance:round(Math.abs(s.platforms[2].cx-s.x))})
      }
    }
    if(a.jumps===2)apex=Math.min(apex,a.y)
    if(a.landings>s.landings&&a.landings===1)d.mark('land',{x:round(a.x),pad:a.lastPlatform})
    if(p==='sweep'&&a.landings)break
    if(p==='pulse'&&a.landings>=2)break
  }
  d.mark('end',{jumps:d.s.jumps,landings:d.s.landings,secondHeight:Number.isFinite(apex)?round(d.s.platforms[1].y-apex):null,
    pad:d.s.lastPlatform})
}

function fly(c,d,b){
  const p=c.pattern
  let start=0,aligned=0
  while(d.s.status==='playing'&&d.s.gateIndex<2){
    const s=d.s
    const boost=p==='sweep'?(!b||s.aligned):p==='pulse'?(s.gateIndex===0||b):false
    const key=d.helpers.steer(s,c.feel,boost)
    if(p==='switch'&&b&&(key.left||key.right)){key.up=key.down=false}
    if(s.aligned)aligned++
    const a=d.step(key)
    if(a.gateIndex!==s.gateIndex){
      d.mark(s.gateIndex?'second':'first',{travel:d.t-start,aligned,result:a.event,misses:a.misses})
      start=d.t;aligned=0
    }
  }
  d.mark('end',{misses:d.s.misses})
}

function aim(c,d,b){
  const p=c.pattern
  let point
  while(d.s.status==='playing'&&d.s.score<2){
    const s=d.s
    const k=d.pilot(s,d.t+1)
    if(!point&&s.score===0&&p!=='pulse'){
      const found=p==='sweep'?s.aligned&&!s.ready:s.aligned&&!s.visible
      if(found){
        point=true
        d.mark('aim',{visible:s.visible,ready:s.ready,focus:round(s.focus)})
        k.action=b
      }else k.action=false
    }
    if(p==='pulse'&&b&&s.score===1&&s.streak)k.action=false
    const a=d.step(k)
    if(a.clicks>s.clicks&&!d.marks.click)d.mark('click',{event:a.event,left:a.remaining})
  }
  d.mark('end',{left:d.s.remaining,streak:d.s.streak,best:d.s.best})
}

function pulse(c,d,b){
  const p=c.pattern
  while(d.s.status==='playing'&&d.s.hits<5){
    const s=d.s,k=d.pilot(s,d.t+1),n=s.next
    if(b&&s.hits+s.misses===0){
      if(p==='sweep'&&s.holding&&n.releaseInTicks<=s.earlyTicks+4)k.action=false
      if(p==='switch'&&n.ticksUntil===1){k.left=true;k.right=true}
      if(p==='pulse'&&n.ticksUntil===1)k.action=false
      if(p==='pulse'&&b===1&&n.ticksUntil===1-s.lateTicks)k.action=true
    }
    const a=d.step(k)
    if(!d.marks.note&&a.hits+a.misses)d.mark('note',{judge:a.last,lives:a.lives,hit:a.hits,perfect:a.perfect})
  }
  d.mark('end',{hits:d.s.hits,combo:d.s.combo,lives:d.s.lives,misses:d.s.misses,perfect:d.s.perfect,repairs:d.s.repairs})
}

function stealth(c,d,b){
  const p=c.pattern
  const first=d.s.pads[0]
  const atPad=z=>z.x===first.x&&z.y===first.y&&!z.moving
  if(p==='switch'){
    d.wait(atPad,d.pilot)
    const sign=first.y>2?'down':'up'
    if(b){
      d.wait(z=>!z.wait)
      d.tap(sign)
      d.wait(z=>!z.moving)
    }else d.wait(z=>z.pads[0].marked)
    d.mark('stop',{stamp:d.s.pads[0].marked,anchor:d.s.anchor,steps:d.s.steps})
  }else{
    // 两支都停在同一个入口，等到照亮或只剩短暂的黄灯。
    const x=p==='sweep'?1:0
    if(x)d.wait(z=>z.x===1&&!z.moving,d.pilot)
    const condition=z=>p==='sweep'?z.lamps[0].state==='over'&&z.lamps[0].remaining>2*z.stepFrames:
      z.lamps[0].state==='warning'&&z.lamps[0].remaining<=8
    d.wait(z=>condition(z)&&!z.wait)
    d.mark('before',{light:d.s.lamps[0].state,wait:d.s.lamps[0].remaining,x:d.s.x,y:d.s.y})
    if(b)d.wait(z=>z.stunned||z.score>0||z.x>=4,()=>({right:true}),240)
  }
  d.wait(s=>s.score>0,d.pilot)
  d.mark('end',{steps:d.s.steps,lives:d.s.lives,exposed:d.s.exposed})
}
export const motion={drive,jump,fly,aim,pulse,stealth}
