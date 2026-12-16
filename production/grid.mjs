import {moves,neighbor} from './rules.mjs'
import {oval,box,path,star,glow,linear,mix,random} from './scenery.mjs'

export function tile(w,h,id) {
  const size = Math.min((w-16)/5,(h-18)/5,94)
  return [w/2+(id%5-2)*size,h/2-2+(Math.floor(id/5)-2)*size,size]
}
export function tileAt(w,h,x,y) {
  const [a,b,size]=tile(w,h,0)
  const i=Math.round((x-a)/size),j=Math.round((y-b)/size)
  return i<0 || j<0 || i>4 || j>4 ? null : i+5*j
}
function gem(c,p,t) {
  const k=Math.sin(t*.003)*2
  oval(c,0,13,12-k*.4,4,'#0a0e2d74')
  c.translate(0,k-3)
  glow(c,0,0,29,p.gold,.42)
  path(c,[0,-17,13,-3,0,17,-13,-3],p.gold)
  path(c,[0,-17,0,1,-13,-3],p.light)
  path(c,[0,1,13,-3,0,17],p.hot)
  path(c,[0,-17,5,-2,0,11,-4,-2],p.light+'ab')
  star(c,8,-10,4+k,p.light)
}
function traveler(c,p,t) {
  const a=Math.sin(t*.004)
  oval(c,0,16,16,5,'#061c27a5')
  c.translate(0,1+a*.85)
  for(const k of [-1,1]) {
    oval(c,8*k,14+k*a,4,5,p.deep)
    oval(c,8*k,13+k*a,3,3,p.hot)
  }
  path(c,[-8,1,-19,1+a*2,-26,8+a*3,-20,7+a*3,-18,11+a*3,-9,7],p.hot)
  oval(c,0,6,13,9,p.light)
  oval(c,0,3,14,6,p.hot)
  oval(c,0,-6,17,14,p.light)
  path(c,[-15,-8,-12,-22,-4,-14,4,-14,12,-22,15,-8],p.light)
  oval(c,0,-5,13,9,p.deep)
  for(const k of [-1,1]) oval(c,5*k,-5,1.65,Math.cos(t*.0017)>.996?.8:3,p.shine)
  star(c,0,-16,4,p.hot)
}

export function terrace(c,w,h,p,s) {
  const [x0,y0,k]=tile(w,h,0)
  const rand=random(586)
  box(c,x0-k*.54,y0-k*.53,k*5.08,k*5.13,k*.22,p.deep+'c5')
  for(let i=0;i<25;i++) {
    const [x,y]=tile(w,h,i),broken=s.cracks.includes(i)
    c.save()
    c.translate(x,y)
    c.scale(k/60,k/60)
    box(c,-28,-24,56,54,9,p.deep)
    box(c,-28,-26,56,54,9,broken?'#843e4b':p.mid)
    const floor=linear(c,-19,-27,20,26,broken?['#743748','#371f34']:[p.water,p.low])
    box(c,-28,-28,56,53,9,floor)
    box(c,-23,-28,46,1.5,.75,(broken?'#ff9178':p.shine)+'89')
    for(let j=0;j<14;j++) {
      oval(c,(rand()-.5)*46,(rand()-.5)*43,rand()*2+.2,.7,p.light+'21')
    }
    if(broken) {
      path(c,[-6,-26,6,-9,1,-5,9,1,-2,15,2,24,-12,12,-4,3,-16,-3,-6,-11],p.deep)
      path(c,[-2,-26,6,-10,-3,-4,6,3,-4,13,1,24],'#ff987c',2)
      path(c,[-3,-4,-13,-5,-20,-13],'#ed7665',1.6)
      path(c,[6,3,17,0,23,-5],'#ed7665',1.6)
      for(const z of [-1,1]) path(c,[z*18,13,z*23,18,z*23,10],'#ff987c')
    } else {
      const a=i%3===0?-1:1
      for(let j=0;j<3;j++) oval(c,a*20-j*2*a,18-j*2,3,1.5,p.shine+'3f',rand())
    }
    c.restore()
  }
}
export function drawGrid(c,w,h,s,p,fx) {
  const [endX,endY,k]=tile(w,h,s.cell)
  const [startX,startY]=tile(w,h,fx.from.cell)
  const phase=fx.tween
  for (const action of Object.keys(moves)) {
    const n=neighbor(s.cell,action)
    if(n===null || s.cracks.includes(n)) continue
    const [x,y]=tile(w,h,n)
    box(c,x-k*.46,y-k*.47,k*.92,k*.88,k*.14,p.shine+'23')
    c.strokeStyle=p.shine+'96'
    c.lineWidth=1.6
    c.stroke()
    if(!s.crystals.includes(n)) {
      c.save()
      c.translate(x,y)
      c.rotate(Math.atan2(y-endY,x-endX))
      path(c,[-k*.045,-k*.074,k*.033,0,-k*.045,k*.074],p.shine+'c4',2)
      c.restore()
    }
  }
  for (const id of s.crystals) {
    const [x,y]=tile(w,h,id)
    c.save()
    c.translate(x,y)
    c.scale(k/60,k/60)
    gem(c,p,fx.t+id*158)
    c.restore()
  }
  const jump=Math.sin(phase*Math.PI)
  c.save()
  c.translate(mix(startX,endX,phase),mix(startY,endY,phase)-jump*k*.18)
  c.rotate((endX-startX)/k*.11*jump)
  c.scale(k/60,k/60)
  traveler(c,p,fx.t)
  c.restore()
}
