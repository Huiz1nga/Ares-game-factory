import {landscape,palettes,star,random,tau} from './scenery.mjs'
import {waypoint,drawRoute} from './route.mjs'
import {orchard,drawGarden,stand} from './garden.mjs'
import {terrace,drawGrid,tile,tileAt} from './grid.mjs'
import {moves,neighbor} from './rules.mjs'

export function renderer(canvas,game) {
  const c=canvas.getContext('2d',{alpha:false})
  const background=canvas.ownerDocument.createElement('canvas')
  const b=background.getContext('2d',{alpha:false})
  const s=game.state,p=palettes[s.params.palette]
  const scene={route:drawRoute,garden:drawGarden,grid:drawGrid}[s.engine]
  const view=canvas.ownerDocument.defaultView
  const reduced=view.matchMedia('(prefers-reduced-motion: reduce)')
  const brisk=s.params.pace==='brisk'
  let w=0,h=0,dpr=0,t=0,at=-10000,from={...s},event='',action='',lastHit=-10000
  let hitPoint,success=false

  function size() {
    const width=canvas.clientWidth,height=canvas.clientHeight
    const scale=Math.min(2,view.devicePixelRatio||1)
    if(w===width && h===height && dpr===scale) return
    w=width
    h=height
    dpr=scale
    if(w<40 || h<40) return
    canvas.width=background.width=Math.round(w*dpr)
    canvas.height=background.height=Math.round(h*dpr)
    for(const ctx of [c,b]) {
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      ctx.lineCap='round'
      ctx.lineJoin='round'
    }
    landscape(b,w,h,p,s.engine)
    if(s.engine==='garden') orchard(b,w,h,p)
    if(s.engine==='grid') terrace(b,w,h,p,s)
    draw(0)
  }
  function transition(kind,key,prev) {
    if(kind==='steer' && prev.lane===s.lane) return
    at=t
    from=prev
    action=key
    event=kind
    if(['score','won','retry','lost'].includes(kind)) {
      success=kind==='score' || kind==='won'
      lastHit=t
      hitPoint=s.engine==='route'?waypoint(w,h,prev.lane):
        s.engine==='grid'?tile(w,h,s.cell):[w/2,h*.61]
    }
  }
  function draw(ms) {
    if(w<40 || h<40) return
    t+=ms
    const age=t-at
    const progress=reduced.matches?1:Math.min(1,age/(brisk?275:470))
    const travel=s.engine==='route' ? Math.max(1,(1-s.distance)*s.fastMs) : Infinity
    const move=Math.min(travel,brisk?104:174)
    const tween=reduced.matches?1:1-(1-Math.min(1,age/move))**3
    c.drawImage(background,0,0,w,h)
    const phase=reduced.matches?500:t
    for(let i=0;i<Math.ceil(w/38);i++) {
      const x=(w*i*.618+Math.sin(phase*.0005+i)*11+w)%w
      const y=h*((i*.441+phase*.000027)%1)
      star(c,x,y,1.45+1.1*Math.sin(i+phase*.002),p.light+'9a')
    }
    scene(c,w,h,s,p,{t:phase,progress,tween,from,action,event})
    if(t-lastHit<680 && !reduced.matches) {
      const [x,y]=hitPoint,r=(t-lastHit)/680,rand=random(40)
      c.save()
      c.globalAlpha=1-r
      if(success) {
        for (let i=0;i<24;i++) {
          const a=rand()*tau,k=(rand()*.29+.055)*h*Math.sqrt(r)
          star(c,x+Math.cos(a)*k,y+Math.sin(a)*k+r*r*33,2+rand()*5,[p.gold,p.shine,p.light][i%3])
        }
      } else {
        c.strokeStyle=p.hot
        c.lineWidth=10
        c.strokeRect(0,0,w,h)
      }
      c.restore()
    }
  }
  function pick(clientX,clientY) {
    const rect=canvas.getBoundingClientRect()
    if(!rect.width || !rect.height) return null
    const x=(clientX-rect.left)*w/rect.width,y=(clientY-rect.top)*h/rect.height
    if(s.engine==='route') return x<w/2?'left':'right'
    if(s.engine==='garden') {
      for(let i=0;i<3;i++) {
        const [u,v,k]=stand(w,h,i)
        if(Math.abs(u-x)<k*56 && y>=v-k*67 && y<Math.max(v+k*56,h*.97)) return ['berry','pear','grape'][i]
      }
      return null
    }
    const cell=tileAt(w,h,x,y)
    if(cell===null) return null
    return Object.keys(moves).find(key=>neighbor(s.cell,key)===cell)
  }
  function dispose() {
    background.width=background.height=1
  }
  return {size,transition,draw,pick,dispose}
}
