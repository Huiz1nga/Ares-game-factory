// Effects are kept in world space; a dash or camera movement must not drag old smoke.
import {cap,rng,TAU,heightOf,inRiver} from './valley.mjs'
import {line,dot,oval,ring,shade,alpha,aura,sparkle,R} from './pixel.mjs'
import {atlas} from './embers.mjs'
const aqua='#57ecff',turq='#64ffb4',gold='#ffad2a',ivory='#fffde1',danger='#ff3d58',purple='#f9a5ff'
const tip=a=>a.type==='boss'?1.16:a.type==='crab'?.67:.42
export function makeSparks(lite){
  const bits=[],sparks=[],arcs=[],blasts=[],wake=[],marks=[],drift=[],atlasFX=atlas(lite)
  const families=[bits,sparks,arcs,blasts,wake,marks,drift]
  const rnd=rng(604269),signed=n=>(rnd()*2-1)*n
  function scatter(a,y,n,size,ttl,color,subtract=false){
    for(let i=0;i<n*(lite?.54:1);i++){
      const q=rnd()*TAU,force=(.15+rnd())*size,chunk=subtract&&i%4===0
      sparks.push({x:a.x,z:a.z,y,age:0,end:ttl*(.61+rnd()*.72)*(chunk?1.5:1),vx:Math.sin(q)*force,vz:Math.cos(q)*force,vy:1.05+rnd()*size,
        color:chunk?['#212333','#602f3c','#49546e'][i%3]:i%4===0?ivory:color,sz:(chunk?3.7:1)+rnd()*1.6,chunk,seed:rnd()*7})
    }
    if(sparks.length>(lite?140:380))sparks.splice(0,sparks.length-(lite?140:380))
  }
  function ripple(at,r,color,ttl,bright=false,star=false){
    wake.push({x:at.x,z:at.z,y:at.y||0,age:0,end:ttl,color,r,bright,star})
  }
  function blossom(a,y,k,start=0,stamp=true){
    const seed=R(rnd()*741)
    blasts.push({x:a.x,z:a.z,y,seed,k,age:-start,end:.72})
    if(stamp){
      marks.push({x:a.x,z:a.z,age:0,size:k*2.5,end:14,seed})
      if(marks.length>14)marks.shift()
      if(!inRiver(a.x,a.z))bits.push({x:a.x,z:a.z,size:k,age:-.13,end:2.4+rnd()*.9,seed})
    }
  }
  function event(e){
    const h=heightOf(e.kind)
    if(e.type==='break'){
      const boss=e.kind==='boss'||e.kind==='rival',k=boss?1.54:e.kind==='crab'?1.07:e.kind==='ray'?.94:.85
      blossom(e,h,k)
      scatter(e,h,boss?85:36,7.1*k,.53,gold,true)
      ripple(e,3.14*k,'#ffe497',.44,true)
      if(inRiver(e.x,e.z))scatter(e,.08,25,5,.52,'#9afaff')
      if(boss)for(let i=0;i<7;i++){
        const a=i*2.4,u={x:e.x+Math.sin(a)*2.15,z:e.z+Math.cos(a)*1.8}
        blossom(u,h+signed(1),.91+rnd()*.51,.056+i*.079,i%2===0)
      }
    }else if(e.type==='hit'){
      scatter(e,h,e.power>3?16:6,e.power>3?6:4.2,.29,e.method==='echo'?turq:gold)
      ripple({...e,y:h},.74,e.method==='echo'?turq:'#ffe6a1',.136,true,true)
    }else if(e.type==='resist'){
      scatter(e,h,5,3.3,.31,purple)
      ripple({...e,y:h},1.42,'#e18aff',.21)
    }else if(e.type==='shatter'){
      scatter(e,h,30,6.5,.56,purple,true)
      ripple({...e,y:h},2.5,'#ffc1ff',.24,true)
    }else if(e.type==='flow'){
      arcs.push({age:0,end:.14,target:e.to,kind:e.kind,side:e.side,strong:false,tint:aqua,idx:rnd()*100})
    }else if(e.type==='burst'){
      const tint=e.cascade?gold:aqua
      for(let j=1;j<e.path.length;j++){
        arcs.push({age:-.027*(j-1),end:e.powered?.425:.224,target:e.path[j],kind:e.path[j].kind,
          source:j>1?e.path[j-1]:null,side:0,strong:e.powered,burst:true,tint,idx:rnd()*100})
      }
      ripple(e.path[0],e.powered?4.45:1.93,tint,.48,true)
    }else if(e.type==='return'){
      if(e.dest)arcs.push({age:0,end:.36,target:e.dest,kind:e.kind,source:{...e,y:1.35},strong:true,tint:turq,idx:rnd()*100})
      ripple(e,2.55,turq,.42);scatter(e,1.24,18,6.4,.47,turq)
    }else if(e.type==='guard')ripple(e,2.51,turq,.28,true)
    else if(e.type==='lance'){
      const tint=e.blocked?'#ffa272':'#ff3a55'
      arcs.push({age:0,end:.35,target:{...e.target},kind:'rival',source:{...e,y:1.63},tint,hostile:true,strong:true,idx:rnd()*98})
      scatter(e,1.77,16,6.3,.45,tint)
      if(!e.blocked){blossom(e.target,.51,.79,.04);scatter(e.target,.82,16,3.66,.51,gold)}
    }else if(e.type==='rivalDash'){
      ripple(e,2.27,'#ff8652',.27,true);scatter(e,.31,14,4.3,.42,'#ff8644')
      drift.push({x:e.x,z:e.z,v:e.vec,age:0,end:.34,rival:true})
    }else if(e.type==='dash'){
      ripple(e,2.31,'#8cecff',.26,true);scatter(e,.26,17,4.6,.47,'#99fdfa')
      drift.push({x:e.x,z:e.z,v:e.vec,age:0,end:.38})
    }else if(e.type==='damage'){scatter(e,1.31,17,5.8,.43,'#ff8945');ripple({...e,y:1.64},1.24,danger,.17,true)}
    else if(e.type==='arrive')ripple(e,e.kind==='boss'?4.5:1.46,'#ff9774',.56)
    else if(e.type==='cancel')scatter(e,1.23,5,3.8,.33,aqua)
    else if(e.type==='repair')ripple(e,1.56,turq,.39,true)
    else if(e.type==='shift'){scatter(e,2,46,7.1,.79,'#ff3f46',true);ripple(e,5.23,'#ff7545',.6,true)}
    else if(e.type==='dock'){
      scatter(e,1.74,38,6.15,.87,turq);ripple(e,7.24,'#fffebe',1,true)
    }
  }
  function step(dt){
    for(const list of families){
      for(let i=list.length-1;i>=0;i--){
        const a=list[i];a.age+=dt
        if(a.age>a.end){list.splice(i,1);continue}
        if(list!==sparks)continue
        a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt;a.vy-=24*dt
        if(a.y<.04){a.y=.04;a.vy=Math.abs(a.vy)*.39;a.vz*=.55;a.vx*=.55}
      }
    }
  }
  function ground(c,pos,k,s,t){
    for(const a of bits){
      if(a.age<=0)continue
      const {x,y}=pos(a),s=a.size*k*1.17
      const q=cap((a.end-a.age)*1.72)
      alpha(c,q,()=>{
        oval(c,x,y,14*s,7*s,'#412931')
        oval(c,x-1,y-2,11*s,5*s,'#8d3b22')
        aura(c,x,y,31*s,'#ff6818',.78)
        atlasFX.plume(c,x,y,s,t,a.seed,a.age,q)
        if(!lite)for(let i=0;i<6;i++){
          const u=(a.age*1.46+.31*i)%1
          dot(c,x+Math.sin(i*13+u*2.8)*11*s,y-(5+u*41)*s,k*(1.6-u),i%2?'#ffe056':'#ff9642')
        }
      })
    }
    for(const a of drift){
      const p=pos(a),e=pos({x:a.x+a.v[0]*3.8,z:a.z+a.v[1]*3.8}),left=1-a.age/a.end
      alpha(c,left,()=>{for(const r of [-11,-8,8,11]){
        const dx=a.v[1]*k*r,dy=-a.v[0]*k*r*.7
        line(c,p.x+dx,p.y+dy,e.x+dx,e.y+dy,r%2?(a.rival?'#ff784b':aqua):ivory,k*1.5)
      }})
    }
    for(const a of s.fronts){
      const p=pos(a),r=(a.r||Math.max(.1,(.79-a.age)*5.7))*22*k
      const color=a.r?'#ff4d43':'#ff9e65'
      for(const n of a.r?[0,3,9]:[0]){
        ring(c,p.x,p.y,r+n*k,r*.7+n*k*.7,'#621936',3*k)
        ring(c,p.x,p.y,r+n*k,r*.7+n*k*.7,n===0?'#ffdf7a':color,1.9*k,5,R(0),TAU,R(43*t)%5)
      }
      if(a.r)for(let j=0;j<48;j++){
        const v=j*TAU/48,q=Math.sin(t*21+j*131)*2.6
        const x=p.x+Math.sin(v)*r,y=p.y+Math.cos(v)*r*.7
        line(c,x,y,x+q*k,y-(6+q)*k,'#ff7156',2*k)
      }
    }
    for(const m of s.mobs){
      const p=pos(m)
      if(m.alert>0){
        const beam=m.type==='rival'&&m.move==='lance'
        const b=pos({x:m.x+m.tx*16,z:m.z+m.tz*16})
        const u=1-m.alert/m.warn
        alpha(c,.53+u*.28,()=>line(c,p.x,p.y,b.x,b.y,'#6b102c',k*(beam?8:4)))
        if(beam)for(const dir of [-1,1]){
          const r=dir*k*(4+17*(1-u)),a=m.tz*r,d=-m.tx*r*.7
          line(c,p.x+a,p.y+d,b.x+a,b.y+d,u>.71?'#ffcf72':'#ff5266',1.68*k)
        }
        line(c,p.x,p.y,b.x,b.y,u>.77?'#ffe4b9':danger,k*1.75)
        for(let i=0;i<7;i++){
          const v=(i+((t*4)%1))/7
          dot(c,p.x+(b.x-p.x)*v,p.y+(b.y-p.y)*v,3*k,'#fff1c6')
        }
        ring(c,p.x,p.y,k*28,k*20,'#ff633b',k*2,7,0,TAU,R(t*42))
      }else if(m.id===s.focus){
        const r=(m.type==='boss'?54:18)*k
        ring(c,p.x,p.y,r,r*.7,'#fff9a8',k*1.52,13,0,TAU,R(t*34))
      }
    }
  }
  function front(c,pos,k,s,t,rig,rivalRig){
    const h=s.hero,center=pos(h,1.68),p=pos(h)
    if(h.guard>0){
      const r=2.52*22*k
      alpha(c,.16,()=>oval(c,center.x,center.y,r,r*.85,'#41f6ca'))
      ring(c,center.x,center.y,r,.86*r,turq,k*2.3)
      ring(c,center.x,center.y,r*.93,r*.79,'#d5ffeb',k,11,0,TAU,R(t*35))
      for(let i=0;i<4;i++){
        const phi=t*2.5+TAU*i/4
        const n=center.x+Math.cos(phi)*r,z=center.y+Math.sin(phi)*r*.86
        sparkle(c,n,z,k*4,ivory);aura(c,n,z,k*15,turq,.84)
      }
    }
    if(h.charge>0){
      const ready=h.charge>.96||s.bank===100,tint=ready?'#ffc23a':aqua
      for(const hand of [rig.left,rig.right]){
        const burst=h.charge*k
        aura(c,hand.x,hand.y,16*burst,tint,.82)
        dot(c,hand.x,hand.y,k+5*burst,ivory)
        for(let j=0;j<6;j++){
          const a=t*4.27+j*TAU/6,l=(1-((j*.62+t*2)%1))*17*k
          const x=hand.x+Math.cos(a)*l,y=hand.y+Math.sin(a)*l
          line(c,x,y,x-Math.cos(a-.26)*3*k,y-Math.sin(a-.26)*3*k,tint,k*1.43)
        }
      }
      const core=rig.core
      aura(c,core.x,core.y,h.charge*27*k,tint,.74)
      if(ready)sparkle(c,core.x,core.y,(5+1.5*Math.sin(t*31))*k,ivory)
    }
    for(const e of wake){
      const p=pos(e,e.y||0),u=e.age/e.end,r=e.r*(1-(1-u)**2)*22*k
      alpha(c,(1-u)**.85,()=>{
        const q=e.y?.91:.70
        ring(c,p.x,p.y,r,r*q,e.color,(e.bright?2.65:1.62)*k,e.bright?1:8)
        if(e.bright)ring(c,p.x,p.y,r*.94,r*q*.94,ivory,k,6)
        if(e.star){sparkle(c,p.x,p.y,8*k*(1-u),ivory);aura(c,p.x,p.y,r*1.63,gold,.61)}
      })
    }
    for(const a of arcs){
      if(a.age<0)continue
      const to=pos(a.target,heightOf(a.kind)+tip({type:a.kind}))
      const from=a.hostile&&rivalRig?rivalRig.left:a.source?pos(a.source,a.source.y??heightOf(a.source.kind)+tip({type:a.source.kind})):a.side?rig.left:rig.right
      const power=a.strong,tint=a.tint,life=1-a.age/a.end
      const scale=k*Math.min(1,life*1.98)
      const count=power?9:4
      const dx=to.x-from.x,dy=to.y-from.y
      const tipX=from.x+dx*cap(a.age/(power?.032:.052)),tipY=from.y+dy*cap(a.age/(power?.032:.052))
      const tintDark=a.hostile?'#a82143':tint===turq?'#168485':tint===gold?'#ce5d23':'#247dd2'
      const draw=(sx,sy,ex,ey,width)=>{
        line(c,sx,sy,ex,ey,tintDark,width+scale*2.2)
        line(c,sx,sy,ex,ey,tint,width+scale*.81)
        line(c,sx,sy,ex,ey,ivory,Math.max(1,width*.52))
      }
      alpha(c,Math.min(1,life*2.37),()=>{
        if(power&&!a.source)draw(rig.left.x,rig.left.y,tipX,tipY,scale*2.5)
        draw(from.x,from.y,tipX,tipY,power?scale*5.4:scale*.98)
        if(power){
          const A=a.source?from:rig.core
          let x=A.x,y=A.y
          for(let j=1;j<=count;j++){
            const q=Math.floor(t*23)*2.73+a.idx+j*14.83
            const heat=(j===count?0:1)*life*scale
            const xx=A.x+(tipX-A.x)*j/count+Math.cos(q)*heat*11
            const yy=A.y+(tipY-A.y)*j/count+Math.sin(q*2)*heat*10
            line(c,x,y,xx,yy,tint,k*1.87)
            if(j%2===0)sparkle(c,xx,yy,2.4*k,ivory)
            x=xx;y=yy
          }
          for(let j=0;j<3;j++){
            const u=(t*4.52+j/3)%1
            const x=A.x+(tipX-A.x)*u,y=A.y+(tipY-A.y)*u
            aura(c,x,y,scale*22,tint,.58)
          }
        }
        const size=power?scale*17:scale*7
        sparkle(c,tipX,tipY,size*(.7+.22*Math.sin(32*t)),ivory)
        aura(c,from.x,from.y,size*2.1,tint,.72)
        aura(c,tipX,tipY,size*2.7,tint,.8)
      })
    }
    for(const b of blasts)if(b.age>=0){
      const q=pos(b,b.y)
      const u=cap(b.age/.72)
      aura(c,q.x,q.y,66*k*b.k,'#ff802b',.91*(1-u))
      atlasFX.burst(c,q.x,q.y,108*b.k*k,b.age,b.seed)
    }
    for(const a of sparks){
      const q=pos(a,a.y)
      if(a.chunk){
        const v=a.age*10+a.seed
        const length=k*a.sz
        line(c,q.x,q.y,q.x+Math.cos(v)*length,q.y+Math.sin(v)*length,a.color,length*.81)
        dot(c,q.x,q.y,k*(a.age<.32?2.4:1),a.age<.32?gold:'#7d7070')
      }else{
        const w=k*a.sz*cap((a.end-a.age)*6)
        const x=q.x-a.vx*k*.69,y=q.y-(a.vz*.7-a.vy)*k*.69
        line(c,x,y,q.x,q.y,a.color,w);dot(c,q.x,q.y,w,ivory)
      }
    }
    for(const a of s.bullets){
      const {x,y}=pos(a,1.18)
      const dx=a.vx*k*2.1,dy=a.vz*k*1.44
      line(c,x,y,x-dx,y-dy,'#711b46',5*k)
      line(c,x,y,x-dx*.89,y-dy*.89,'#ff384e',3.2*k)
      oval(c,x,y,5*k,5*k,'#47142f')
      oval(c,x,y,4*k,4*k,'#ff3546')
      oval(c,x,y,2.4*k,2.4*k,'#fff8ba')
      aura(c,x,y,12*k,'#ff362c',.69)
    }
  }
  return {event,step,ground,front,marks,reset(){for(const a of families)a.length=0}}
}
