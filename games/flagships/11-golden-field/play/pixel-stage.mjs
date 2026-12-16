import {docks} from './loop.mjs'
import {squash,cap,mix,layout,heightOf,inRiver,TAU,rng} from './valley.mjs'
import {ring,shade,sparkle,aura,line,dot,alpha,R} from './pixel.mjs'
import {meadow} from './meadow.mjs'
import {createGrove} from './grove.mjs'
import {createPilot} from './pilot-stack.mjs'
import {fleet} from './flock.mjs'
import {makeSparks} from './pixel-fx.mjs'

export function createStage(canvas,{lite=false,reduced=false}={}){
  const items=layout(),ground=meadow(canvas,items,{lite}),pilot=createPilot({lite}),foes=fleet({lite}),grove=createGrove({lite}),fx=makeSparks(lite)
  let spar=null
  const screen=document.createElement('canvas'),c=screen.getContext('2d',{willReadFrequently:true})
  let w=0,h=0,W=0,H=0,x=0,z=0,unit=22,portrait=false,active=false,midX=0,midZ=0,lift=0,scale=1
  const trail=[]
  let glide=0,lastClock=-1,flowerDust=[],endingFocus=0
  const random=rng(181)
  for(let i=0;i<(lite?35:65);i++)flowerDust.push({x:random(),y:random(),phase:i*6.36,f:.58+random()*.65})
  function size(){
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(W===width&&H===height)return
    W=width;H=height;portrait=W/H<.88
    if(portrait){w=lite?310:360;h=R(w*H/W)}
    else{h=lite?320:368;w=R(h*W/H)}
    if(w>936){w=936;h=R(w*H/W)}
    if(h>790){h=790;w=R(h*W/H)}
    screen.width=w;screen.height=h;c.imageSmoothingEnabled=false
    ground.resize(w,h)
    active=false
  }
  const pos=(a,y=0)=>({x:R((a.x-x)*unit+w*.5),y:R(((a.z-z)*squash-y)*unit+h*.5)})
  function project(a,y=1){
    const q=pos(a,y)
    return {x:q.x*W/w,y:q.y*H/h}
  }
  function camera(s,p,delta,t,menu){
    if(menu){
      unit=portrait?27.8:Math.min(37,h*.091)
      x=p.x-(portrait?0:.208*w/unit)
      z=p.z+(portrait?.115*h/unit:0)-2.19
      if(!reduced){x+=Math.sin(t*.24)*.42;z+=.11*Math.cos(t*.30)}
      active=false
    }else if(active&&t<endingFocus){
      // Let the final plume rise without snapping the lens away from it.
      return
    }else{
      const chief=s.mobs.find(m=>m.type==='boss'),rival=s.mobs.find(m=>m.type==='rival')
      const a=s.phase==='dock'?docks[s.stage]:chief||s.mobs.find(m=>m.id===s.focus)||s.mobs[0]
      const dx=a?a.x-p.x:0,dz=a?a.z-p.z:0
      const bias=chief?.491:rival?.476:portrait?.39:.318
      const q=active?1-Math.exp(-delta*7.25):1
      const wide=cap(Math.hypot(dx,dz)-10,0,7)
      const goalX=p.x+cap(dx*bias,-6,6)+cap(p.vx*.061,-.51,.51)
      const goalZ=p.z+cap(dz*bias,-6,6)+cap(p.vz*.06,-.56,.56)
      midX=mix(midX,goalX,q);midZ=mix(midZ,goalZ,q)
      const base=portrait?w/16.12:Math.min(h/14.34,w/20.47)
      const zoom=1-(rival?.030:.023)*wide-(chief?.194:0)+(s.phase==='dock'?.075:0)
      let desired=base*zoom
      if(rival)desired=Math.min(desired,h*.73/(Math.abs(dz)*squash+5.9),w*.901/(Math.abs(dx)+6.44))
      if(!active||Math.abs(unit-desired)>.89)unit=Math.max(9,R(desired))
      const shake=reduced?0:s.shake*.40
      const f=s.phase==='dock'?.44:1
      x=midX+Math.sin(t*147)*shake*f
      z=midZ-(portrait?1.65:rival?3.43:2.12)+Math.cos(t*138)*shake*f
      if(rival){
        const maxCenter=Math.min(p.z,rival.z)+(h*.363/unit-5.85)/squash
        const minCenter=Math.max(p.z,rival.z)-(h*.378/unit-1.01)/squash
        z=cap(z,minCenter,maxCenter)
        const horiz=w*.485/unit-2.98
        x=cap(x,Math.max(p.x,rival.x)-horiz,Math.min(p.x,rival.x)+horiz)
      }
      active=true
    }
    x=R(x*unit)/unit;z=R(z*unit*squash)/(unit*squash)
    scale=unit/22
  }
  function area(s,t){
    if(s.rules.mode==='duel')return
    for(let i=0;i<docks.length;i++){
      const d=docks[i],spot=pos(d),r=unit*2.75
      if(i<s.beacons&&i>0){
        const prev=pos(docks[i-1])
        for(let j=0;j<26;j++){
          const u=(j+(t*1.84)%1)/26
          const x=mix(prev.x,spot.x,u),y=mix(prev.y,spot.y,u)+Math.sin(j*.9+t*1.7)*2
          dot(c,x,y,scale*1.62,j%4?'#8ff9e9':'#fff3b5')
          if(j%5===0)aura(c,x,y,7*scale,'#6dfedd',.48)
        }
      }
      if(i===s.stage&&s.phase==='dock'){
        const w=(.9+.085*Math.sin(t*5))*r
        ring(c,spot.x,spot.y,r,r*squash,'#115b45',4*scale)
        ring(c,spot.x,spot.y,r,r*squash,'#86ffb5',2*scale,9,0,TAU,R(t*41))
        ring(c,spot.x,spot.y,w,w*squash,'#c0ffd6',scale)
        if(s.progress>0)ring(c,spot.x,spot.y,r,r*squash,'#ffffa2',5*scale,1,-Math.PI*.5,-Math.PI*.5+s.progress*TAU)
      }
      foes.dock(c,spot.x,spot.y,scale*(i<s.beacons?.84:.87),t,i,s)
    }
    for(const a of s.drops){
      const q=pos(a,.51+Math.sin(t*4)*.149)
      aura(c,q.x,q.y,15*scale,'#a1f878',.88)
      for(const [color,j]of [['#193d4c',4],['#74fff3',2.5],['#ebffe0',1.24]]){
        line(c,q.x-4*scale,q.y,q.x+4*scale,q.y,color,j*scale)
        line(c,q.x,q.y-4*scale,q.x,q.y+4*scale,color,j*scale)
      }
    }
  }
  function flutter(t){
    for(const a of flowerDust){
      const u=((a.x+(.011*t-Math.sin(a.phase+t*.37)*.023)*a.f-x*unit/w)%1+1)%1
      const v=((a.y+(.033*t+Math.cos(a.phase+t*.85)*.016)*a.f-z*unit*.7/h)%1+1)%1
      const px=u*w,py=v*h
      if(a.phase%1>.46){
        if(Math.sin(a.phase+t*2.34)>.69)sparkle(c,px,py,1.45*scale,'#fff8aa')
      }else{
        dot(c,px,py,(1.51+.51*Math.sin(t*3+a.phase))*scale,'#ffb9c7')
        dot(c,px+1,py-1,scale,'#ffe4da')
      }
    }
  }
  function viewGround(p,t,delta,menu,rival){
    const run=Math.hypot(p.vx,p.vz)
    const goal=menu?.97+.068*Math.sin(t*1.76):p.dash>0?1.28:cap(.57+Math.sin(t*2.3)*.039+p.charge*.42+p.burst*.88+run*.043+p.hover*.32,.45,1.23)
    glide=mix(glide,goal,menu?.27:1-Math.exp(-delta*(p.dash>0?37:8.7)))
    lift=mix(lift,menu?.5+.117*Math.sin(t*2.4):p.dash>0?1.16:glide*.26+p.hover*.98,1-Math.exp(-delta*13))
    const r=(menu?2.78:1.66+glide*1.83)+.113*Math.sin(t*5.2)
    const press=menu?.98:.352+.65*glide
    const outlet=sign=>{
      const across=(menu?1.35:1.33)*sign,along=menu?.15:.26
      return [p.x-p.dz*across-p.dx*along,p.z+p.dx*across-p.dz*along,r,press*sign]
    }
    for(const j of trail)j.age+=delta
    if(trail.length&&trail[0].age>1.18)trail.shift()
    if(!menu&&run>.88&&t-lastClock>.13){
      lastClock=t
      trail.push({x:p.x,z:p.z,age:0,wet:inRiver(p.x,p.z)?1:0})
      if(trail.length>6)trail.shift()
    }
    const foil=k=>{
      if(!rival)return null
      const intensity=rival.dash>0?1:rival.hop>0?.89:rival.alert>0?.82:.54
      return [rival.x-rival.dz*1.20*k,rival.z+rival.dx*1.20*k,1.37+1.62*intensity,k*intensity]
    }
    ground.begin({x,z,unit,t,jetA:outlet(1),jetB:outlet(-1),foilA:foil(1),foilB:foil(-1),hero:p,marks:fx.marks,trail,power:cap(run/6),ground:lift<.4})
  }
  function edgeHints(c,cast,k){
    for(const a of cast){
      const pt=pos(a,heightOf(a.type)),dx=pt.x-w*.5,dy=pt.y-h*.5
      if(Math.abs(dx)<w*.5-3&&Math.abs(dy)<h*.5-3)continue
      const len=Math.max(1,Math.hypot(dx,dy)),u=dx/len,v=dy/len
      const distance=Math.min((w*.5-13)/Math.max(.0001,Math.abs(u)),(h*.5-32)/Math.max(.0001,Math.abs(v)))
      const x=w*.5+u*distance,y=h*.5+v*distance
      for(const sign of [-1,1]){
        const ex=x-u*7*k+sign*v*5*k,ey=y-v*7*k-sign*u*5*k
        line(c,x,y,ex,ey,'#3a1228',k*4)
        line(c,x,y,ex,ey,a.aegis?'#ffa5ff':'#ff8065',k*2)
      }
    }
  }
  function draw(s,t,delta,events,menu=false,editor=false,skyMode=s.rules.sky){
    size()
    const theta=-.52+.38*Math.sin(t*.70)
    const p=menu?{...s.hero,x:3.35,z:1.3,dx:Math.sin(theta),dz:Math.cos(theta)}:s.hero
    if(events.some(e=>e.type==='break'&&(e.kind==='rival'||e.kind==='boss')))endingFocus=t+.74
    camera(s,p,delta,t,menu)
    fx.step(delta)
    for(const e of events)fx.event(e)
    viewGround(p,t,delta,menu,!menu&&s.mobs.find(a=>a.type==='rival'))
    c.clearRect(0,0,w,h)
    const k=scale,r=pos(p),speed=Math.hypot(p.vx,p.vz),cast=menu?[]:s.mobs
    const trees=[]
    for(const a of items){
      const loc=pos(a)
      if(loc.x< -4*unit||loc.x>w+4*unit||loc.y< -1.9*unit||loc.y>h+7.2*unit)continue
      const wind=Math.sin(t*1.54+a.x*.63+a.z*.82)+Math.cos(t*2.42+a.phase)*.24
      if(a.kind==='stone'||a.kind==='shrub'){
        grove.draw(c,a.kind,a.variant,loc.x,loc.y,k*a.scale,t,wind)
      }else{
        const near=(a.z>p.z-1.38&&a.z<p.z+7.32&&Math.abs(a.x-p.x)<(a.kind==='cherry'?3.29:2.41)*a.scale)
        trees.push({a,loc,wind,near})
      }
    }
    for(const {a,loc,wind,near} of trees){
      const affected=fx.marks.find(b=>b.age<.69&&Math.hypot(b.x-a.x,b.z-a.z)<3.66)
      const tremor=affected?Math.sin(t*39)*Math.max(.0,1-affected.age*1.66)*3.71:0
      c.globalAlpha=near?.43:1
      grove.draw(c,a.kind,a.variant,loc.x+tremor,loc.y,a.scale*k,t,wind+tremor)
      c.globalAlpha=1
    }
    if(!menu){
      area(s,t)
      fx.ground(c,pos,k,s,t)
    }
    for(const a of cast){
      const q=pos(a),radius=(a.type==='boss'?135:a.type==='rival'?82:a.type==='crab'?56:45)*k
      shade(c,q.x+8*k,q.y+3*k,radius,radius*.66,.66)
    }
    shade(c,r.x+5*k,r.y+2*k,k*83,k*46,.61)
    if(inRiver(p.x,p.z))ring(c,r.x,r.y,k*24,k*14,'#9ee8fa',1,7,0,TAU,R(t*25))
    const queue=[...cast,p].sort((a,b)=>a.z-b.z)
    let rig,rivalRig
    for(const a of queue){
      if(a.type==='rival'){
        spar??=createPilot({lite,rival:true})
        const speed=Math.hypot(a.vx,a.vz),dash=a.dash>0?1:0,charge=a.alert>0?cap(1-a.alert/a.warn):0
        const b=pos(a,.11+Math.sin(t*3.2)*.043+Math.sin(cap(a.hop/.48)*Math.PI)*.72)
        const m=k*(portrait?1.158:1.235)
        rivalRig=spar.draw(c,b.x,b.y,m,{time:t,dx:a.dx,dz:a.dz,speed:cap(speed/6.7),strafe:(-a.dz*a.vx+a.dx*a.vz)/Math.max(1,speed),
          forward:(a.dx*a.vx+a.dz*a.vz)/Math.max(1,speed),dash,guard:a.aegis?.77:0,charge,volley:cap(a.recoil*8),
          recoil:a.recoil*5,hurt:cap(a.flash*6),idle:false,dead:false})
        const key=a.stage2?'#ff212c':'#fa533e'
        for(const jet of rivalRig.jets)if(a.dz<0||a.dash>0)aura(c,jet.x,jet.y,k*(7+dash*7),key,.67)
        if(a.aegis){
          const mid=pos(a,1.66),r=49*m
          for(let j=0;j<3;j++){
            const q=t*.83+j*TAU/3
            ring(c,mid.x,mid.y,r,r*.87,'#4b194d',3*k,1,q,q+1.67)
            ring(c,mid.x,mid.y,r,r*.87,a.wallFlash>0?'#fff3ee':'#e99eff',1.9*k,1,q,q+1.67)
            sparkle(c,mid.x+Math.cos(q)*r,mid.y+Math.sin(q)*r*.87,k*5,'#ffd6ff')
          }
        }
        if(charge>0){
          for(const hand of [rivalRig.left,rivalRig.right]){
            const r=(5+17*charge)*k
            aura(c,hand.x,hand.y,r,key,.81)
            sparkle(c,hand.x,hand.y,(1.8+6*charge)*k,'#fff1bd')
          }
        }
        continue
      }
      if(a!==p){
        const boom=a.type==='boss',loc=pos(a,heightOf(a.type)+Math.sin(t*3.78+a.phase)*(a.type==='crab'?.055:.17)+(1-cap(a.age*2.18))*(boom?3.8:1.36))
        foes.paint(c,a,loc.x,loc.y,k,t)
        if(boom&&a.age<.65){
          const u=cap(a.age/.65)
          alpha(c,1-u,()=>ring(c,loc.x,loc.y,4.3*unit*u,2.7*unit*u,'#fff1ba',k*3))
        }
        continue
      }
      const b=pos(p,lift)
      if(glide>.22){
        for(const dir of [-1,1]){
          const boost=cap(glide*1.32),q=pos({x:p.x-p.dx*.44-dir*p.dz*.63,z:p.z-p.dz*.44+dir*p.dx*.63},.92+lift)
          const len=glide*(14+Math.sin(t*62+dir*2)*3.75)
          const dx=dir*.081-p.vx*.042,dy=1.01-p.vz*.023
          line(c,q.x,q.y,q.x+dx*len*k,q.y+dy*len*k,'#398ecd',3.3*k)
          line(c,q.x,q.y,q.x+dx*len*k*.71,q.y+dy*len*k*.71,'#b9f8ff',1.83*k)
          aura(c,q.x,q.y+len*k*.71,k*16,'#4cd6ff',.73*boost)
        }
      }
      const forced=p.dash>0?1:p.hover*.80
      rig=pilot.draw(c,b.x,b.y,menu?k*1.117:k*(portrait?1.146:1.218),{time:t,dx:p.dx,dz:p.dz,speed:cap(speed/6.75),
        strafe:(-p.dz*p.vx+p.dx*p.vz)/Math.max(1,speed),forward:(p.dx*p.vx+p.dz*p.vz)/Math.max(1,speed),
        dash:forced,guard:cap(p.guard*5),charge:menu?.39:p.charge,volley:cap(p.burst*2.1),recoil:p.recoil/.094,
        hurt:cap(p.hurt*3.4),idle:menu,dead:!menu&&s.phase==='lost'})
      if(glide>.4&&p.dz<.65)for(const q of rig.jets){
        aura(c,q.x,q.y,k*11,'#36c8ff',glide*.72)
        dot(c,q.x,q.y,2.4*k,'#ebfff7')
      }
    }
    if(!reduced)flutter(t)
    if(!menu)fx.front(c,pos,k,s,t,rig,rivalRig)
    if(!menu)edgeHints(c,cast,k)
    ground.end(screen,skyMode==='dusk'?1:0,menu||reduced?0:s.flash*.66,menu?0:p.hurt)
  }
  return {draw,project,reset(){fx.reset();trail.length=0;active=false;glide=lift=endingFocus=0},dispose:ground.dispose}
}
