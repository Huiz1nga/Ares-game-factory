import {oval,box,path,star,label,glow,linear,mix,tau} from './scenery.mjs'

const side = lane=>lane==='left'?-1:lane==='right'?1:0
const height = (h,q)=>h*(.377+.438*q)
const spread = (w,h,q)=>Math.min(w*.244,h*.54)*(.45+.55*q)
export function waypoint(w,h,lane,q=1) {
  return [w*.5+side(lane)*spread(w,h,q),height(h,q)]
}

function glider(c,x,y,size,roll,p,t,fast) {
  c.save()
  c.translate(x,y)
  c.rotate(roll)
  c.scale(size,size)
  const jet=fast?96:47
  for(const a of [-1,1]) {
    const d=11*a
    c.beginPath()
    c.moveTo(d-3,-1)
    c.quadraticCurveTo(d+Math.sin(t*.005)*6,jet/2,d*1.6,jet)
    c.lineTo(d+3,-1)
    c.fillStyle=linear(c,0,0,0,jet,[p.light,p.shine+'aa',p.shine+'00'])
    c.fill()
  }
  glow(c,0,6,39,p.shine,.55)
  path(c,[-44,16,0,-29,44,16,12,11,0,22,-12,11],p.deep)
  for(const a of [-1,1]) {
    c.save()
    c.scale(a,1)
    path(c,[0,-28,44,14,10,7],p.light)
    path(c,[0,-28,10,7,0,19],a<0?p.shine:p.mid)
    path(c,[15,-10,30,6,19,3],p.hot)
    path(c,[10,7,44,14,10,11],p.low)
    path(c,[0,-28,7,4,0,12],a<0?p.light:p.hot)
    c.restore()
  }
  oval(c,0,-6,3.3,6,p.deep)
  oval(c,0,-7,2,3,p.shine)
  c.restore()
}

export function drawRoute(c,w,h,s,p,fx) {
  const {t,from,tween}=fx
  const q=s.distance
  const fast=s.speed==='fast'
  const unit=Math.min(h/335,w/415,1.55)
  const arc=(x,y,r,color,weight,start=0,end=tau)=>{
    c.strokeStyle=color
    c.lineWidth=weight
    c.beginPath()
    c.ellipse(x,y,r,r*1.04,0,start,end)
    c.stroke()
  }
  for(const lane of ['left','right']) {
    const a=side(lane)
    const active=s.gate.lane===lane
    const col=active?p.shine:p.light
    const pos=i=>waypoint(w,h,lane,i)
    const [x0,y0]=pos(0),[x1,y1]=pos(1.53)
    const narrow=16*unit,wide=77*unit
    path(c,[x0-narrow,y0,x0+narrow,y0,x1+wide,y1,x1-wide,y1],
      linear(c,0,y0,0,y1,[p.deep+'00',active?p.shine+'31':p.deep+'33',p.deep+'0e']))
    for(const k of [-1,1]) {
      path(c,[x0+k*narrow,y0,x1+k*wide,y1],active?p.shine+'6f':p.light+'30',1.25)
      for(let i=0;i<14;i++) {
        const f=(i+((q*8)%1))/14
        const x=mix(x0+k*narrow,x1+k*wide,f),y=mix(y0,y1,f)
        path(c,[x,y,x+(a+k*.5)*f*3,y+f*8],active?p.shine+'c0':p.light+'65',1+1.8*f)
      }
    }
    const [tx,ty]=pos(1)
    oval(c,tx,ty+unit*16,47*unit,9*unit,p.deep+'78')
    c.beginPath()
    c.ellipse(tx,ty+unit*16,48*unit,10*unit,0,0,tau)
    c.strokeStyle=col+'6e'
    c.lineWidth=1.6
    c.stroke()
    if(!active) continue
    const [x,y]=pos(q)
    const r=(30+q*32)*unit
    glow(c,x,y,1.83*r,col,.46)
    oval(c,x,y,r,r,p.deep+'68')
    arc(x,y,r,p.deep+'b5',8*unit)
    arc(x,y,r,col,4*unit)
    arc(x,y,r-4*unit,p.light+'be',1)
    for(let i=0;i<4;i++) {
      const start=t*.00065+i*tau/4
      arc(x,y,r+6*unit,p.gold,2.6*unit,start,start+1)
      star(c,x+(r+6*unit)*Math.cos(start),y+(r+6*unit)*Math.sin(start),4*unit,p.light)
    }
    if(q<.69) {
      const v=s.gate.speed==='fast'?'快':'慢'
      box(c,x-15*unit,y-15*unit,30*unit,30*unit,15*unit,p.deep+'e0')
      label(c,v,x,y,Math.max(15,18*unit),p.light)
    }
  }
  const [end,y]=waypoint(w,h,s.lane)
  const start=waypoint(w,h,from.lane)[0]
  const x=mix(start,end,tween)
  glider(c,x,y+Math.sin(t*.0025)*2,unit,(end-start)/w*(1-tween)*.7,p,t,fast)
  if (s.running) {
    for(let i=0;i<(fast?29:11);i++) {
      const k=(i*.377+q*2)%1
      const a=(i*2.399)
      const dx=Math.cos(a)*w,dy=Math.sin(a)*h
      path(c,[w/2+dx*(.13+k*.5),.4*h+dy*(.17+k*.6),
        w/2+dx*(.13+k*.5+k*.037),.4*h+dy*(.17+k*.6+k*.037)],p.light+'40',1)
    }
  }
}
