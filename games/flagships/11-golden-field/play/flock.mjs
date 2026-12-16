import {stack} from './stacks.mjs'
import {ring,aura,line,dot,oval,alpha,sparkle,R,shade} from './pixel.mjs'
import {cap,TAU,heightOf} from './valley.mjs'
function vessel(type){
  const boss=type==='boss',ray=type==='ray',crab=type==='crab'
  const m=stack(boss?160:84,boss?108:74,boss?63:42,boss?48:32)
  const {plate,rod,box,disk,egg}=m
  const detail=ray?11:boss?13:crab?9:8,main=ray?10:boss?7:crab?15:7,em=ray?23:boss?21:20
  if(boss){
    egg(0,-3,0,20,34,11,1)
    egg(0,3,2,17,30,12,2)
    plate([[0,-42,2],[15,-10,8],[10,21,7],[0,44,3],[-10,21,7],[-15,-10,8]],6,7)
    for(const k of [-1,1]){
      const wing=(v,h,mat)=>plate(v.map(([x,z,y])=>[x*k,z,y]),h,mat)
      wing([[9,-22,6],[27,-29,4],[73,10,0],[53,9,1],[48,34,0],[14,16,6]],6,16)
      wing([[16,-13,7],[30,-22,7],[70,10,2],[48,5,4],[40,21,6],[18,11,7]],4,3)
      wing([[19,-22,10],[31,-26,6],[67,7,3],[33,-12,8]],3,detail)
      wing([[14,-21,10],[26,-26,9],[47,-3,6],[23,-12,14]],4,7)
      for(let j=0;j<4;j++){
        const x=26+j*9,z=j*5,y=8-j
        wing([[x-8,z-12,y+1],[x+9,z-4,y],[x+13,z+17,y-2],[x,z+12,y+1]],3,j===2?7:2)
        rod([k*(x+6),z-5,y+1],[k*(x+10),z+8,y-1],1,j===2?em:4)
        rod([k*(x-3),z-7,y+2],[k*(x+4),z-4,y+2],1,5)
      }
      wing([[14,-12,18],[22,4,18],[21,30,9],[12,37,7],[6,17,14]],7,2)
      wing([[13,-10,19],[17,-1,20],[18,26,11],[11,11,18]],4,3)
      wing([[18,8,18],[22,14,15],[19,32,10],[17,26,14]],3,13)
      for(let j=0;j<5;j++)box(12*k,5+j*4,18-j,5,1,2,j%2?17:4)
      disk(32*k,-4,6,10,10,5,18)
      disk(32*k,-4,11,9,9,3,13,.74)
      disk(32*k,-4,10,7,7,2,7)
      disk(32*k,-4,12,5,5,2,20,.70)
      disk(32*k,-4,13,3,3,3,22)
      rod([11*k,-25,6],[21*k,-44,2],3,3)
      rod([20*k,-42,4],[22*k,-46,3],1,20)
      box(11*k,-25,9,7,11,4,7,2)
      rod([6*k,-27,8],[6*k,-37,5],1,5)
      rod([8*k,21,5],[12*k,45,7],4,1)
      rod([8*k,21,7],[12*k,45,9],1,13)
      rod([12*k,42,10],[12*k,46,10],2,21)
    }
    disk(0,-8,11,15,15,5,1)
    disk(0,-8,16,13,13,3,4,.75)
    disk(0,-8,19,12,12,2,detail,.78)
    disk(0,-8,16,9,9,2,7)
    disk(0,-8,18,7,7,2,20)
    disk(0,-8,20,4,4,2,21)
    disk(0,-8,22,3,3,1,22)
    box(0,-34,4,16,5,4,18,1)
    box(0,-36,6,12,1,2,20)
    box(0,-36,7,4,1,2,22)
  }else{
    box(0,1,0,18,21,11,1,4)
    egg(0,-2,3,10,14,7,2)
    box(0,-11,2,15,8,5,18,2)
    box(0,-13,4,12,4,2,main,2)
    box(0,-15,5,9,2,2,em)
    box(0,-16,6,4,1,1,22)
    box(0,12,2,10,8,8,3,2)
    for(const k of [-1,1]){
      if(crab){
        for(const j of [-1,0,1]){
          const z=j*12
          rod([k*9,z*.6,-1],[k*21,z,5],5,2)
          rod([k*19,z,4],[k*24,z*1.2,-9],4,1)
          box(k*24,z*1.2,-9,6,7,4,17,1)
          box(k*19,z,6,8,9,6,7,2)
          box(k*19,z,9,5,7,2,9,1)
          box(k*24,z*1.2,-7,4,4,2,3)
        }
        box(k*10,-4,7,9,21,8,7,3)
        box(k*10,-6,11,8,17,3,9,2)
        box(k*10,-12,12,4,3,3,14)
        for(let j=0;j<4;j++)box(k*9,-3+3*j,13,4,1,1,16)
      }else{
        const hull=(r,h,s)=>plate(r.map(([x,z,y])=>[k*x,z,y]),h,s)
        hull([[5,-8,4],[11,-13,4],[ray?33:24,11,2],[12,7,4],[7,17,5]],5,1)
        hull([[8,-9,6],[11,-13,6],[ray?32:23,8,3],[15,4,6]],3,main)
        hull([[11,-12,7],[17,-9,7],[ray?34:24,8,4],[21,5,6]],1,detail)
        if(ray){
          hull([[12,-8,7],[19,-4,7],[30,20,8],[16,10,5]],3,2)
          hull([[19,-4,8],[23,1,8],[30,20,9],[23,9,9]],2,11)
          rod([k*14,4,5],[k*17,23,12],2,3)
          rod([k*17,18,12],[k*17,24,13],1,23)
        }
        disk(15*k,2,5,6,6,3,18)
        disk(15*k,2,8,5,5,2,3,.72)
        disk(15*k,2,9,3,3,1,em,.6)
        disk(15*k,2,9,1,1,2,22)
        box(k*5,10,7,5,12,5,3,1)
        box(k*5,14,9,4,6,2,main,1)
        box(k*5,16,7,3,2,1,em)
      }
      rod([k*5,-9,6],[k*8,-17,4],1,3)
      box(k*5,-7,9,4,9,2,4,1)
    }
    disk(0,-3,8,7,8,3,16)
    disk(0,-3,11,6,6,2,detail)
    disk(0,-3,13,4,4,1,18)
    disk(0,-3,14,3,3,1,em)
    disk(0,-3,15,1,1,1,22)
  }
  return m.build()
}
function beacon(){
  const m=stack(64,64,54,1),{disk,box,rod}=m
  disk(0,0,-3,24,23,4,18);disk(0,0,1,22,21,2,2);disk(0,0,3,21,20,1,4,.73)
  disk(0,0,3,18,18,1,3);disk(0,0,4,16,16,1,1,.82)
  disk(0,0,5,12,12,2,17);disk(0,0,7,11,11,2,3)
  disk(0,0,9,9,9,4,5);disk(0,0,13,8,8,4,2)
  disk(0,0,17,8,8,2,4);disk(0,0,19,5,5,1,1)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=R(18*Math.sin(a)),z=R(18*Math.cos(a))
    box(x,z,5,6,6,4,1,1);box(x,z,7,5,5,2,i%2?13:5,1)
    box(x,z,8,2,2,1,3)
  }
  rod([-15,-9,3],[-15,-9,21],1,16);rod([-15,-9,12],[-15,-9,21],1,6)
  return m.build()
}
export function fleet({lite}){
  const frames=new Map(),tower=beacon()
  for(const type of ['wing','ray','crab','boss'])frames.set(type,vessel(type))
  function paint(c,a,x,y,k,t){
    const angle=Math.atan2(-a.dx,-a.dz),big=a.type==='boss',plate=a.aegis
    const r=(big?27:a.type==='crab'?16:11)*k
    const body=frames.get(a.type),came=cap(a.age*3.7)
    const size=k*(.72+.28*came)*(big?1:a.type==='wing'?.9:.96)
    const motion=a.stun>0?Math.sin(t*61)*k*2:0
    const active=a.alert>0
    x+=motion
    const sky=big?(a.stage2?'#ff3c53':'#ffa927'):plate?'#f747e4':'#ff384b'
    if(!big&&a.type!=='crab'){
      for(const i of [-1,1]){
        const u=x+(-a.dz*i*5-a.dx*16)*k,v=y+(a.dx*i*5-a.dz*16)*k*.70-6*k
        const l=(4+3*Math.sin(t*35+a.id))*k
        line(c,u,v,u-a.dx*l,v-a.dz*l*.7,sky,2*k)
        aura(c,u,v,6*k,sky,.56)
      }
    }
    body.draw(c,x,y,size,angle)
    const q=x+a.dx*(big?8:3)*size,b=y+(a.dz*(big?8:3)*.70-(big?16:11))*size
    if(big){
      for(let j=0;j<10;j++){
        const a=t*.77+TAU*j/10
        line(c,q+Math.sin(a)*14*k,b+Math.cos(a)*10*k,q+Math.sin(a+.32)*14*k,b+Math.cos(a+.32)*10*k,sky,k)
      }
    }
    if(plate){
      const radius=31*k,glow=a.wallFlash>0
      for(const off of [0,TAU/3,-TAU/3]){
        const from=t*.85+off
        ring(c,x,y-3*k,radius,radius*.712,glow?'#fff5cb':'#7a469d',k*3,1,from,from+1.41)
        ring(c,x,y-4*k,radius,radius*.712,'#ffe1ff',k,1,from,from+1.41)
        const X=x+Math.cos(from)*radius,Y=y-4*k+Math.sin(from)*radius*.712
        dot(c,X,Y,5*k,'#61226a');dot(c,X,Y,3*k,'#ed86ff');dot(c,X,Y,k,'#fff9df')
      }
    }
    if(a.flash>0){
      const op=cap(a.flash/(a.strong?.124:.068))
      alpha(c,op*(a.strong?.80:.44),()=>{aura(c,q,b,r*2.57,'#ff6635',.85);sparkle(c,q,b,r*.6,'#ffee91')})
    }
    aura(c,q,b,r*(active?1.55:1.1),sky,active?.92:.55)
    if(active){
      const reach=1-a.alert/a.warn
      sparkle(c,q,b,k*(3+reach*6),'#fff8bd')
      ring(c,q,b,3+9*k*(1-reach),3+8*k*(1-reach),'#ffdd89',1)
    }
    if(!big&&a.hp<a.max&&a.hp>0){
      const w=R(23*k),u=R(x-w*.5),v=R(y+(a.type==='crab'?24:18)*k)
      c.fillStyle='#261f34';c.fillRect(u-1,v-1,w+2,4)
      c.fillStyle='#fb6476';c.fillRect(u,v,Math.max(1,Math.round(w*a.hp/a.max)),2)
    }
  }
  function dock(c,x,y,scale,t,i,s){
    const k=scale,go=i===s.stage&&s.phase==='dock',done=i<s.beacons,full=done||go
    const shadeColor=done?'#5be5f1':go?'#8fffbd':i===s.stage?'#ffd674':'#cfb48d'
    shade(c,x+7*k,y+5*k,k*60,k*52,.67)
    tower.draw(c,x,y,scale,0)
    const h=y-k*14
    const X=x-15*k,Y=y-21*k
    for(let n=0;n<13;n++){
      const d=2*Math.sin(t*5+n*.46)+Math.sin(t*1.45)
      c.fillStyle=full?n>7?'#70ffd9':'#fffde0':n>7?'#e75739':'#fff0c5'
      c.fillRect(R(X+n*k),R(Y+(n*.017*d)*k),Math.ceil(k),Math.max(1,R((5-n*.3)*k)))
    }
    ring(c,x,y-3*k,19*k,13.5*k,shadeColor,2*k,8,0,TAU,Math.floor(t*4))
    if(full){
      const height=(done?31:45)*k
      const b=h-height+(2+Math.sin(t*4))*k
      for(let j=-1;j<=1;j++){
        const ox=j*3*k
        alpha(c,j===0?.84:.41,()=>line(c,x+ox,h,x+ox,b,shadeColor,j?2*k:k))
      }
      sparkle(c,x,h,k*7,'#fff9b6')
      for(const sign of [-1,1]){
        line(c,x,b-7*k,x+sign*6*k,b,shadeColor,3*k)
        line(c,x,b+7*k,x+sign*6*k,b,shadeColor,3*k)
      }
      aura(c,x,b,16*k,shadeColor,.83)
    }
    dot(c,x,h,7*k,'#152a38');dot(c,x,h,5*k,shadeColor)
    dot(c,x-1,h-1,2*k,'#fffcea');aura(c,x,h,14*k,shadeColor,full?.98:.35)
  }
  return {paint,dock}
}
