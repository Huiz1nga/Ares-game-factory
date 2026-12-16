// Handheld simulation adapter. Only the bundled game runs. No remote code or user expressions.
(function (scope) {
  'use strict'
  function createScene(config){
  const {world='alpine',feel='flow',pattern='sweep',difficulty='normal',seed=1,target=5}=config
  const {sin,cos,abs,min,max,floor,ceil,round,hypot,PI,atan2}=Math,TAU=PI*2
  const alpine=world==='alpine',sand=world==='dusk',city=world==='neon',ink=world==='ink'
  const clamp=(n,a,b)=>max(a,min(b,n)),mix=(a,b,t)=>a+(b-a)*t
  function stream(n){
    let v=n>>>0
    return ()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296}
  }
  const hard={easy:-1,normal:0,hard:1}[difficulty]
  const [ramp,stop]=({flow:[12,8],snap:[6,4],weight:[20,16]})[feel]
  const run=3.75,walk=1.75,sprint=6.5,cap=66-hard*14
  const capture=1.52-.19*hard,chargeRadius=1.45-.12*hard
  const terrain=stream(Math.imul(seed,4517)+377)
  const legs=[]
  let start={x:0,z:0}
  for(let i=0;i<target;i++){
    const d=(pattern==='pulse'?(i%2?20:12.6):15.5)+terrain()*1.4
    const bend=pattern==='switch'?(i%2?-1:1)*3:pattern==='sweep'?3.5*sin((i+1)*.83):cos(2.1*i)*2.35
    const end={x:bend+terrain()*.84-.42,z:start.z+d}
    const mid={x:(start.x+end.x)/2,z:start.z+d/2}
    const side=terrain()<.5?-1:1
    const near={x:mid.x-side*(3.07+terrain()*.29),z:mid.z}
    const spring={x:mid.x+side*(5.32+terrain()*.42),z:mid.z}
    legs.push({start,end,mid,near,spring,side,radius:1.8+terrain()*.14+hard*.085})
    start=end
  }
  const far=start.z
  function center(leg,t,name){
    return mix(leg.start.x,leg.end.x,t)+(leg[name].x-leg.mid.x)*sin(PI*t)
  }
  function road(px,pz){
    const leg=legs.find(l=>l.end.z>=pz)||legs[target-1]
    const t=clamp((pz-leg.start.z)/(leg.end.z-leg.start.z),0,1)
    const err=min(abs(px-center(leg,t,'near')),abs(px-center(leg,t,'spring')))
    return err<=1.56-.12*hard
  }
  const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
  let x,z,vx,vz,yaw,speed,phase,time,tick,score,status,fuel,spent,travel
  let dash,rest,held,dashes,charging,contact,onPath,branches,springs,visited
  let camX,camZ,arm,flash,burstAt,footprints,lastPrint
  function reset(){
    x=z=vx=vz=yaw=speed=phase=time=tick=score=spent=travel=0
    dash=rest=dashes=charging=0;held=contact=false;onPath=true
    status='playing';fuel=cap;branches=Array(target).fill('')
    springs=Array(target).fill(false);visited=0
    arm=6.55;camX=0;camZ=-arm;flash=-5;burstAt=null
    footprints=[];lastPrint=-1
  }
  reset()
  // Separate braking and acceleration. A reversal first spends its braking steps.
  function velocity(v,goal,dt){
    if(v*goal<0)goal=0
    const dv=goal-v, rate=abs(goal)>abs(v)?run/ramp:run/stop
    return v+clamp(dv,-rate*60*dt,rate*60*dt)
  }
  function pulse(where,type){
    burstAt={...where,type};flash=time
  }
  function move(dt,input){
    const dx=Number(!!input.right)-Number(!!input.left)
    const dz=Number(!!input.up)-Number(!!input.down)
    const len=hypot(dx,dz)
    if(input.action&&!held&&len&&rest<=0){
      dash=.82;rest=2.1;dashes++
    }
    held=!!input.action
    // A single action edge starts a short burst. Releasing movement cancels it.
    if(!len)dash=0
    const boost=dash>0
    const maxSpeed=(boost?sprint:dz<0?walk:run)*(onPath?1:.74)
    dash=max(0,dash-dt);rest=max(0,rest-dt)
    const scale=maxSpeed/(len||1)
    const oldX=x,oldZ=z,oldVx=vx,oldVz=vz
    vx=velocity(vx,dx*scale,dt);vz=velocity(vz,dz*scale,dt)
    x+=(vx+oldVx)*dt*.5;z+=(vz+oldVz)*dt*.5
    contact=false
    // Each fork has a solid central outcrop. Preserve tangential velocity on contact.
    for(const leg of legs){
      const a=x-leg.mid.x,b=z-leg.mid.z,r=hypot(a,b)
      if(r>=leg.radius)continue
      const nx=a/(r||1),nz=r?b/r:-1
      x=leg.mid.x+nx*leg.radius;z=leg.mid.z+nz*leg.radius
      const inward=min(0,vx*nx+vz*nz)
      vx-=nx*inward;vz-=nz*inward
      contact=true
    }
    if(abs(x)>10.4){x=clamp(x,-10.4,10.4);vx=0;contact=true}
    if(z< -2.7||z>far+3){z=clamp(z,-2.7,far+3);vz=0;contact=true}
    const stepLength=hypot(x-oldX,z-oldZ)
    speed=stepLength/dt
    travel+=stepLength
    onPath=road(x,z)
    const cost=stepLength*(onPath?1:1.43)+(boost?max(0,speed-run)*dt*1.78:0)
    spent+=cost;fuel=max(0,fuel-cost)
    if(len){
      const turn=atan2(dx,dz)-yaw
      yaw+=clamp(atan2(sin(turn),cos(turn)),-dt*12,dt*12)
    }
    phase+=stepLength*(speed>run+.1?3.15:4.05)
    if(travel-lastPrint>.57&&stepLength>.003){
      lastPrint=travel
      const s=sin(phase)>0?.12:-.12
      footprints.push({x:x+s*cos(yaw),z:z-s*sin(yaw),yaw,age:time,dash:boost})
      if(footprints.length>14)footprints.shift()
    }
  }
  function step(dt,input={}){
    if(status!=='playing'||dt<=0)return
    dt=min(dt,1/30);tick++;time+=dt
    move(dt,input)
    const leg=legs[score],here={x,z}
    if(!branches[score]&&z>=leg.mid.z){
      branches[score]=(x-leg.mid.x)*leg.side>0?'spring':'near'
    }
    if(!springs[score]&&dist(here,leg.spring)<=chargeRadius){
      springs[score]=true;visited++
      fuel=min(cap,fuel+34)
      pulse(leg.spring,'spring')
    }
    if(dist(here,leg.end)<=capture&&speed<.36)charging+=dt
    else charging=0
    if(charging>=.30-1e-7){
      pulse(leg.end,'camp')
      score++;charging=0
      fuel=min(cap,fuel+4)
      if(score===target)status='won'
    }
    if(!fuel&&status==='playing')status='lost'
    const blend=1-Math.pow(.95,dt*60)
    arm=mix(arm,6.55*(1+.12*clamp(speed/sprint,0,1)),blend)
    camX=mix(camX,x*.88+vx*.065,1-Math.exp(-7*dt))
    camZ=z-arm
  }
  function prompt(){
    if(status==='won')return '沿途营灯已全部点亮。'
    if(status==='lost')return '行灯燃尽了，绕去蓝泉补给再出发。'
    const leg=legs[score],side=leg.side>0?'右':'左'
    const meter=' · 灯油 '+ceil(fuel)
    if(dist({x,z},leg.end)<=capture)return (charging?'正在点亮，稍候…':'松开方向，停步点亮营灯')+meter
    if(z>leg.end.z+.5)return '回头找金灯，靠近后停步'+meter
    if(burstAt?.type==='spring'&&time-flash<1.12)return '已补灯油，去金灯旁停步'+meter
    if(contact)return '换个方向，沿小径绕行'+meter
    if(springs[score]||z>=leg.mid.z+.3)return '靠近金灯后松开方向'+meter
    if(fuel<18)return '灯油将尽，去'+side+'侧蓝泉补给'+meter
    return '向前走 · '+side+'蓝泉补给，'+(side==='左'?'右':'左')+'近路'+meter
  }
  function snapshot(){
    const l=legs[score]
    return {status,score,target,hint:prompt(),tick,x,z,vx,vz,speed,yaw,
      fuel,capacity:cap,spent,travel,dash,cooldown:rest,dashes,blocked:contact,onPath,
      charging,chargeRadius,capture,visited,branches:branches.slice(),springs:springs.slice(),
      cameraX:camX,cameraZ:camZ,arm,
      next:l?{goal:{...l.end},spring:{...l.spring},near:{...l.near},rock:{...l.mid,radius:l.radius}}:null}
  }
  // A perspective painter. Background randomness is deliberately disjoint from route generation.
  const horizon=133,focal=611
  const blue=city?'#42ffff':'#22d6eb',gold='#ffc453',ivory='#fff5be',outline='#212439'
  const rng=stream(seed*7871+291)
  const pollen=Array.from({length:city?96:54},()=>[rng(),rng(),rng(),rng()])
  const surface=alpine?['#e5f4f6','#9dbed9','#86aecd','#557fa8']:
    sand?['#ffd584','#df8942','#c25a30','#a94632']:
    city?['#454873','#20254a','#343559','#12192c']:['#c7d8a2','#9aaf85','#6f9982','#40665e']
  const tint=alpine?'#c3edf9':sand?'#ffc67b':city?'#725eae':'#e9e7cd'
  const shade=city?'#081338':ink?'#213838':sand?'#66273b':'#204263'
  let c,skyLayer,baseY
  function box(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function oval(color,x,y,w,h=w,angle=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);c.fill()
  }
  function poly(color,...xy){
    c.fillStyle=color;c.beginPath();c.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.closePath();c.fill()
  }
  function line(color,width,...xy){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.stroke()
  }
  function curve(color,w,...xy){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=6)c.bezierCurveTo(...xy.slice(i,i+6))
    c.stroke()
  }
  function arc(color,w,x,y,r,a=0,b=TAU){
    c.beginPath();c.lineWidth=w;c.strokeStyle=color;c.arc(x,y,r,a,b);c.stroke()
  }
  function grad(y,b,...colors){
    const gr=c.createLinearGradient(0,y,0,b)
    colors.forEach((color,i)=>gr.addColorStop(i/(colors.length-1),color))
    return gr
  }
  function halo(x,y,r,color){
    const gr=c.createRadialGradient(x,y,0,x,y,r)
    gr.addColorStop(0,color);gr.addColorStop(1,color.slice(0,7)+'00')
    box(gr,x-r,y-r,r*2,r*2)
  }
  function star(x,y,w,color){
    poly(color,x,y-w,x+.2*w,y-.24*w,x+.72*w,y,x+.2*w,y+.24*w,x,y+w,x-.2*w,y+.24*w,x-.72*w,y,x-.2*w,y-.24*w)
  }
  function pine(rx,ry,h,color,light){
    c.save();c.translate(rx,ry);c.scale(h/100,h/100)
    line(color,3,0,0,0,-90)
    for(let i=0;i<7;i++){
      const w=21-2.38*i,b=-8-i*11
      poly(color,-w,b,-w*.62,b-10,-w*.46,b-10,0,b-30,w*.67,b-9,w,b-2,w*.5,b-4,3,b+1,-5,b-3)
      if(light)poly(light,0,b-30,w*.72,b-10,w,b-2,w*.5,b-5,2,b-7,5,b-10,-4,b-9)
    }
    c.restore()
  }
  function cloud(r,x,y,w,col){
    c.save();c.translate(x,y);c.scale(w/190,w/190)
    for(let j=0;j<7;j++){
      const a=r()*140
      oval(col,a,-sin(a*.023)*r()*13,15+r()*34,3+r()*5,-.06)
    }
    poly(col,-58,9,105,-5,198,-6,94,3)
    c.restore()
  }
  function snowyPeak(r,x,y,w,h){
    c.save();c.translate(x,y);c.scale(w/180,h/180)
    const path=[]
    for(let i=-18;i<=18;i++){
      const b=i?abs(i)*8.15+6+sin(i*2.1)*6+r()*8:0
      path.push(i*10,b)
    }
    poly(grad(0,180,'#fffadc','#c2ddec','#9dccdf'),...path,185,216,-185,216)
    c.save();c.clip()
    poly(grad(0,192,'#71afd1','#477cb6','#6aa4c6'),-200,-21,6,-12,-13,32,5,47,-11,44,-31,77,-49,93,-45,103,-28,89,-46,136,-96,211,-200,218)
    poly('#6593be',16,39,61,66,97,116,65,91,74,118)
    poly('#fffdf4',-37,11,-50,53,-68,74,-78,109,-65,75,-47,56,-45,42,-6,0)
    for(let i=0;i<39;i++){
      const u=r()*270-135,b=abs(u)*.9+17+r()*47,a=r()*34
      poly(u<0?'#ffffff59':'#6487a546',u,b,u+a*.6,b+a*.9,u+a,b+a,u+6,b)
    }
    c.restore();c.restore()
  }
  function butte(r,x,y,w,h){
    const dark='#98504f',light='#e97848'
    poly(dark,x-w*.86,y+h,x-.56*w,y+h*.6,x-.45*w,y+5,x-.3*w,y+5,x-.28*w,y,
      x+.31*w,y,x+.31*w,y+8,x+.48*w,y+8,x+w*.53,y+h*.49,x+.88*w,y+h)
    c.save();c.clip()
    poly(light,x-.21*w,y,x-.12*w,y+h*.38,x-.19*w,y+h*.7,x-.08*w,y+h,x+w,y+h,x+w,y)
    for(let j=0;j<10;j++)box('#6b343b48',x-w*.5+r()*w,y+5,r()*9+1,r()*h)
    for(let j=0;j<8;j++)box('#ffd47c4f',x-w,y+10+j*12,2*w,r()*3)
    c.restore()
  }
  function tower(r,x,y,w,h,dark){
    box(dark,x,y,w,h)
    box('#15112f55',x,y,w*.28,h)
    box('#f2a6ff8c',x+w-2,y,2,h)
    box(dark,x+w*.19,y-6,w*.63,6)
    if(r()>.5){
      line(dark,1.4,x+4,y,x+4,y-21)
      oval('#ff9378',x+4,y-21,1.4)
    }
    for(let i=3;i<w-4;i+=6)for(let b=5;b<h-7;b+=7)
      if(r()>.56)box(r()>.72?'#ffba72c7':'#72e5ff99',x+i,y+b,2+r()*2,2)
    if(w>40)box('#d746bf',x+w*.28,y+2,3,h*.6)
  }
  function karst(r,x,y,w,h,dark){
    const pts=[]
    for(let i=-20;i<=20;i++){
      const t=i/20
      const a=x+w*(t+sin(i*.7)*.024)
      const b=y+h*(1-(1-t*t)**3+sin(i)*.04+r()*.033)
      pts.push(a,b)
      if(i%4===0&&abs(i)<11)pine(a,b+1,5+r()*13,dark)
    }
    poly(grad(y,y+h,dark,'#e0e5d3'),...pts,x+w,y+h+45,x-w,y+h+45)
    for(let j=5;j<35;j++){
      const a=pts[j*2],b=pts[j*2+1]
      poly(j%3?'#24474620':'#f0f7d438',a,b+1,a+4,b+6,a-3,b+h*.14,a-7,b+h*.54*r())
    }
  }
  function skyline(){
    const r=stream(seed*19+777)
    const colors=alpine?['#1763a6','#43aed7','#b4ecf2','#ffefd2']:
      sand?['#763566','#e76541','#ffb655','#ffe698']:
      city?['#0b1236','#2d2359','#793fa1','#ff878d']:['#b7cdbf','#ece6c9','#fff3d1','#f6ead2']
    box(grad(0,194,...colors),0,0,1180,285)
    const a=city?735:alpine?722:749,b=city?83:alpine?68:94,sun=alpine?28:sand?66:city?50:38
    halo(a,b,sun*3,city?'#c974ffab':ink?'#ffecb856':'#ffe3a1ee')
    oval(ink?'#cc5033':city?'#ade6ff':ivory,a,b,sun)
    if(!ink)arc(city?'#e7a6ff73':'#fff4d979',1,a,b,sun+9)
    if(alpine)arc('#f1fcff42',1,a,b,sun*2.3)
    if(city){
      for(let j=0;j<137;j++)oval('#e3f9ffc7',r()*1180,r()*153,r()*.83)
      oval('#2d225c',a+13,b-4,sun*.86)
      for(let k=0;k<2;k++)for(let x=0;x<1180;){
        const w=12+r()*45,y=43+r()*99+k*48+44*cos(x*.01)
        tower(r,x,y,w,260-y,k?'#322c68':'#594589')
        x+=w+1
      }
      poly('#232953',355,236,376,74,385,55,389,15,395,55,404,73,425,236)
      for(let j=0;j<4;j++){
        oval('#392159',390,66+j*6,30-j*3,5)
        box(j%2?'#7294ea':'#f7abff',364+j*3,67+j*6,52-j*6,1.4)
      }
      line('#ff8cdb',2,389,19,389,44);halo(389,19,10,'#ff3f94')
      box(grad(93,212,'#ab52dd00','#ff80bf63','#7466a0'),0,93,1180,192)
    }else{
      for(let j=0;j<13;j++)cloud(r,r()*1180-66,r()*124,120+r()*210,ink?'#fffef139':sand?'#ffb86166':'#fffee382')
      for(let j=0;j<28;j++){
        const sx=r()*1180,sy=r()*136
        poly('#fffcdd6d',sx,sy,sx+32,sy-3,sx+r()*162+48,sy-8,sx+46,sy-1)
      }
      if(alpine){
        for(let i=0;i<9;i++)snowyPeak(r,i*166,79+r()*47,142,131)
        snowyPeak(r,228,26,238,205);snowyPeak(r,507,74,178,150)
        snowyPeak(r,866,52,184,179);snowyPeak(r,1086,31,197,196)
        box(grad(76,209,'#bfeafd00','#b6deee','#f1eed3'),0,76,1180,201)
        for(let u=0;u<1170;u+=r()*8+4)pine(u,199,24+r()*34+23*sin(u*.013),'#6c9eb2','#a1c7d1')
      }else if(sand){
        for(let i=0;i<13;i++)butte(r,i*106,99+r()*37,53+r()*52,105)
        butte(r,205,55,84,148);butte(r,291,92,41,106)
        butte(r,887,71,96,140);butte(r,978,48,48,159)
        box(grad(103,199,'#ffb06200','#ffb457cc'),0,103,1180,154)
        for(let j=0;j<4;j++){
          const pts=[]
          for(let i=0;i<1190;i+=14)pts.push(i,141+j*15+13*cos(i*.013+j*2)+sin(i*.019)*5)
          poly(grad(133+j*16,187+j*15,'#ffd57e','#cd5430'),...pts,1190,257,0,257)
        }
      }else{
        for(let i=0;i<12;i++)karst(r,i*106,68+r()*69,85+r()*65,115,'#9eb8ac')
        box(grad(80,158,'#efe8c500','#fff6da'),0,80,1180,170)
        for(const [x,y,w,h] of [[56,52,125,159],[237,28,126,190],[387,114,97,92],[842,89,94,139],[932,35,118,187],[1127,69,165,129]])
          karst(r,x,y,w,h,'#497578')
        for(let i=0;i<4;i++){
          const w=19-i*2,y=130-i*14
          box('#335450',403-w*.44,y-11,w*.88,13)
          poly('#344a47',404-w,y-17,396,y-14,403,y-24,410,y-14,403+w,y-17,402+w-5,y-9,410-w,y-9)
          box('#dfaf6a',401,y-7,3,5)
        }
        for(let j=0;j<7404;j++)box(r()>.4?'#23332411':'#fff8e46a',r()*1180,r()*223,1+r()*2,r()+.4)
        box(grad(109,208,'#f7f1dd00','#efefdcec'),0,109,1180,163)
      }
    }
  }

  // Geometry is sampled in world space. A zero elevation at the centre does
  // not flatten the shoulders, which have different silhouettes per setting.
  function ground(a,b){
    if(city)return 0
    const k=clamp((abs(a)-8)*.17,0,1)
    const n=.5+.29*cos(b*.53+seed)+.21*sin(a*.64+seed*3)
    const ridge=alpine?3.4*n*n:sand?1.8*n*n*(3-2*n):2.7*(1-abs(2*n-1))
    return k*ridge+.16*sin(.39*b+seed)+.068*sin(.62*a+.32*b)
  }
  function project(a,b,h=0){
    const sc=focal/max(.35,b-camZ)
    return [480+(a-camX)*sc,horizon+(baseY-ground(a,b)-h)*sc,sc]
  }
  function flat(a,b,offset=0){
    const p=project(a,b,offset)
    return [p[0],p[1]]
  }
  function stoneDisk(ax,az,rx,rz,color){
    const v=[]
    for(let i=0;i<18;i++)v.push(...flat(ax+rx*cos(TAU*i/18),az+rz*sin(TAU*i/18),.016))
    poly(color,...v)
  }
  function land(){
    const left=floor(camX/2)*2
    box(grad(186,512,...surface),0,198,960,360)
    const r=stream(seed+279)
    for(let b=floor(camZ)+36;b>camZ+2;b--){
      const spread=ceil((b-camZ)*.82)+3
      for(let a=left-spread-(spread%2);a<left+spread;a+=2){
        const A=flat(a,b+1),B=flat(a+2,b+1),C=flat(a+2,b),D=flat(a,b)
        const light=(sin(a*42+b*77+seed)+1)*.5
        const i=light<.29?0:light<.74?1:2
        const edge=abs(a)>9
        const tile=surface[edge?2+(i%2):1]
        poly(tile,...A,...B,...C,...D)
        line(tile,1.2,...A,...B,...C,...D,...A)
        if(city){
          line('#6571a28c',1,...D,...A,...B)
          if((b+80)%3===0)line('#9265c650',1.6,...A,...B)
          if(i===0)poly('#819eff0e',...A,...B,...C,...D)
        }else{
          if(i!==1)poly(i===0?'#fff8c52a':'#21385f18',...A,...B,...C)
          if(!edge&&light>.56)poly('#fff6d81d',...A,...C,...D)
        }
      }
    }
    if(!city){
      for(let j=0;j<225;j++){
        const a=r()*34-17,b=r()*(far+12)-4
        if(b<camZ+4||b>camZ+30)continue
        const [u,v,s]=project(a,b)
        if(u<0||u>970)continue
        const size=s*(.1+r()*.42)
        poly(j%2?'#fff3cb59':'#2a3a5829',u,v,u+size,v-s*.047,u+size*.65,v+s*.021,u+size*.25,v+s*.029)
      }
    }
  }
  const trails=legs.flatMap((l,i)=>['spring','near'].map(name=>{
    const points=[]
    for(let k=0;k<=40;k++){
      const t=k/40
      points.push({u:center(l,t,name),b:mix(l.start.z,l.end.z,t),w:1.24-hard*.105+.24*cos(PI*2*t)**6})
    }
    return {points,i,name}
  }))
  function tread(track){
    const {points,name,i}=track
    const wet=name==='spring'
    const trail=city?'#29365b':ink?'#ccb883':sand?'#f9bc67':'#e6f4f4'
    const rim=city?(wet?'#209dac':'#dc8057'):ink?'#a79867':sand?'#d58b4a':'#c3dce6'
    const side=wet?(city?'#6afafa':'#087f98'):(city?'#ffd161':'#b25418')
    const low=points.findIndex(o=>o.b>=camZ+2)
    if(low<0||low>38||points[0].b>camZ+37)return
    const visible=points.slice(low)
    function strip(left,right,color,h){
      const L=[],R=[]
      for(const p of visible){
        L.push(...flat(p.u+p.w*left,p.b,h))
        R.unshift(...flat(p.u+p.w*right,p.b,h))
      }
      poly(color,...L,...R)
    }
    strip(-1.12,1.12,rim,.022)
    strip(-1,1,trail,.026)
    if(city){strip(-.98,-.94,side,.033);strip(.94,.98,side,.033)}
    for(let k=low+1;k<40;k++){
      const {u,b,w}=points[k],s=focal/(b-camZ)
      const [xx,yy]=flat(u,b,.03)
      if(xx< -195||xx>1155)continue
      const sign=k%2?1:-1
      const mag=sin(455*k+i*19)*.29+.58
      if(city&&k%4===0){
        line('#0f1737',1.7,...flat(u-w,b,.04),...flat(u+w,b,.04))
        line('#696e9d',1,...flat(u-w,b-.06,.04),...flat(u+w,b-.06,.04))
      }else if(!city){
        const p=flat(u+w*sign*mag,b,.036)
        oval(k%3===1?'#fff3c658':'#37446426',...p,.1*s*(1+mag),.026*s,.04*sign)
        if(k%3===0)oval('#ffface69',p[0]+s*.16,p[1]+s*.064,.08*s,.012*s)
      }
      if(i===score&&(k===7||k===11||k===15||k===27||k===32||k===36)){
        const dx=(points[k+1].u-points[k-1].u)*.34
        line(side,max(1,.051*s),...flat(u-.23-dx,b-.135,.047),xx,yy-s*.093,...flat(u+.23-dx,b-.135,.047))
      }
    }
  }
  const wear=stream(seed*97+43)
  const flecks=Array.from({length:135*target},()=>({
    a:wear()*19-9.5,b:wear()*(far+7)-3,w:.026+wear()*.128,lit:wear()>.46
  }))
  function surfaceDetails(){
    for(const f of flecks){
      if(f.b<camZ+4.2||f.b>camZ+23)continue
      const [x,y,s]=project(f.a,f.b,.043)
      if(x<0||x>960)continue
      const w=s*f.w
      if(city){
        if(f.lit)box('#9ddcfa44',x,y,w,.91)
        else box('#20193544',x,y,w,w*.14)
      }else{
        const color=f.lit?'#fffbe977':'#42365727'
        poly(color,x-w,y,x+w*.6,y-w*.22,x+w,y,x+.25*w,y+w*.18)
        if(f.lit&&w>5)oval('#fff9e58c',x+w*1.46,y+w*.22,.16*w,.094*w)
      }
    }
  }
  function terrainPass(){
    land()
    if(z<4)poly(city?'#29365b':ink?'#ccb883':sand?'#f9bc67':'#e6f4f4',...flat(-1.48,0),...flat(1.48,0),...flat(2.15,-4),...flat(-2.15,-4))
    for(const t of trails)tread(t)
    surfaceDetails()
    for(const p of footprints){
      const age=time-p.age
      if(age>2.7||p.z<camZ+2.3)continue
      const [a,b,s]=project(p.x,p.z,.045)
      c.save();c.globalAlpha=.56*(1-age/2.7)
      c.translate(a,b);c.scale(1,.54);c.rotate(p.yaw)
      oval(p.dash?gold:shade,0,0,.061*s,.115*s)
      box(p.dash?gold:shade,-.049*s,.134*s,.098*s,.054*s)
      c.restore()
    }
    for(let i=0;i<legs.length;i++){
      const leg=legs[i]
      if(leg.end.z>camZ+38||leg.end.z<camZ+3)continue
      const {x:a,z:b}=leg.end
      stoneDisk(a,b,capture+.25,capture+.25,'#1a284467')
      stoneDisk(a,b,capture+.15,capture+.15,i<=score?'#ffc767':'#86918c')
      stoneDisk(a,b,capture,capture,city?'#27335d':ink?'#7e8a70':sand?'#af6641':'#628398')
      const r=.83
      poly('#eedcab58',...flat(a-r,b,.027),...flat(a,b+r,.027),...flat(a+r,b,.027),...flat(a,b-r,.027))
      poly('#45283399',...flat(a-.49,b,.03),...flat(a,b+.49,.03),...flat(a+.49,b,.03),...flat(a,b-.49,.03))
      if(i===score&&charging>0)stoneDisk(a,b,capture*charging/.30,capture*charging/.30,'#fff1b8ad')
    }
    box(grad(158,248,tint+'00',tint+'c3',tint+'00'),0,158,960,90)
  }
  const items=[]
  const decor=stream(seed*29089+155)
  function add(type,a,b,scale,variant){
    items.push({type,x:a,z:b,size:scale,variant,key:floor(decor()*1e6)})
  }
  for(let b=-3;b<=far+36;b+=1.75){
    for(const side of [-1,1]){
      const a=side*(10.9+decor()*1.25)
      if(city){
        if(floor(b*2)%7===1)add('skyblock',side*(13.4+decor()*3),b,4+decor()*7)
        if(floor(b*2)%4===0)add('light',a,b,2.65+decor()*.96)
      }else{
        add('border',a,b,1.9+decor()*4.6)
        add('border',a*1.45,b+.6,5+decor()*4.7)
      }
      add('rock',a,b-.4,.78+decor()*1.23)
    }
  }
  for(const [i,l] of legs.entries()){
    add('islet',l.mid.x,l.mid.z,l.radius,i)
    add('sign',l.mid.x,l.mid.z-l.radius-.11,1,i)
    add('water',l.spring.x,l.spring.z,1,i)
    add('camp',l.end.x,l.end.z+.62,1,i)
    for(let k=0;k<54;k++){
      const b=mix(l.start.z,l.end.z,decor())
      const a=decor()*20-10
      if(road(a,b)||hypot(a-l.mid.x,b-l.mid.z)<l.radius||dist({x:a,z:b},l.end)<2.4)continue
      add(k%5===2?'rock':'grass',a,b,k%5===2?.18+decor()*.36:.14+decor()*.33)
    }
    for(const side of [-1,1]){
      const name=l.side===side?'spring':'near'
      for(let k=0;k<4;k++){
        const t=.15+k*.232
        const a=center(l,t,name)+side*2.15
        const b=mix(l.start.z,l.end.z,t)
        if(city)add('light',a,b,.73+decor()*.28)
        else if(k===1||k===2)add('border',a+side*.6,b,1.27+decor()*2.09)
        else add('rock',a,b,.44+decor()*.58)
      }
    }
  }
  for(const side of [-1,1]){
    add('border',side*4.73,.91,3.7)
    add('light',side*3.29,1.09,1.74)
    add('rock',side*3.38,-.48,1.15)
    add('grass',side*2.71,-.93,.64)
  }

  function boulder(r,high){
    const dark=shade,mid=alpine?'#627e9d':sand?'#b04b35':ink?'#557160':'#273257'
    const light=alpine?'#adcbe2':sand?'#fc9b47':ink?'#839680':'#555294'
    const cap=alpine?'#fbffff':sand?'#ffd57b':ink?'#c9cb82':'#a4caff'
    const h=high?100:69
    const path=[-84,0,-91,-.28*h,-72,-.61*h,-36,-.93*h,-4,-h,43,-.81*h,78,-.52*h,88,-.13*h,66,2,20,7,-43,4]
    poly(mid,...path)
    c.save();c.clip()
    poly(dark,-91,4,-91,-h*.84,-45,-h*.67,-8,-h*.44,-14,6)
    poly(light,-6,-h,47,-h*.88,81,-h*.59,88,-h*.14,66,-.06*h,17,-.69*h)
    poly('#091f383d',-15,-h*.24,14,-h*.59,36,-h*.12,71,-h*.3,87,6,-36,10)
    for(let k=0;k<12;k++){
      const a=r()*166-83,b=-r()*h
      if(sand)line('#f5ae6842',1+r()*4,-91,b,11,b+4,86,b-3)
      else poly('#ceeaf32a',a,b,a+5,b+8,a-7,b+h*.43)
    }
    if(alpine||ink)poly(cap,-91,-h*1.2,87,-h*1.2,87,-h*.46,63,-h*.53,53,-h*.48,32,-h*.65,23,-h*.56,2,-h*.64,-24,-h*.71,-53,-h*.54,-78,-h*.6)
    c.restore()
  }
  function palm(r){
    const trunk='#622f33'
    line(trunk,6,0,0,6,-34,2,-63,8,-89)
    line('#f6a058',1.6,4,-3,8,-33,4,-65,10,-85)
    for(let i=0;i<10;i++){
      const off=i%2?-1:1
      const a=off*(19+r()*23),b=-83+(r()-.5)*41
      const col=['#4b2f37','#873e34','#5d3f34','#bf5d2e'][i%4]
      poly(col,6,-82,a*.44,-97+r()*6,a*.83,b-7,a,b,a*.72,b-3,a*.76,b+2,a*.43,-86)
    }
  }
  function bamboo(r){
    for(let k=0;k<4;k++){
      const dx=r()*43-22,h=60+r()*51,base=r()*16-8
      const col=k%2?'#294f45':'#163d39'
      line(col,2.3,base,1,dx,-h)
      for(let i=2;i<=6;i++){
        const a=mix(base,dx,i/7),b=-h*i/7
        line('#859868',1.5,a-1.3,b,a+1.3,b)
        const f=(k+i)%2?-1:1
        line(col,.8,a,b,a+4*f,b-6,a+13*f,b-10)
        poly(col,a+4*f,b-5,a+9*f,b-14,a+22*f,b-18)
        poly(col,a+9*f,b-9,a+19*f,b-9,a+29*f,b-3)
        poly(col,a+10*f,b-10,a+19*f,b-3,a+22*f,b+8)
      }
    }
  }
  function light(high){
    if(city){
      box('#151831',-9,0,18,-83)
      box('#355580',-7,-78,3,74)
      box('#151831',-14,-7,28,8)
      box('#242649',-13,-97,26,38)
      box('#90f2ff',-9,-93,18,27)
      box('#55c7fc',-9,-85,18,4)
      box('#0b2341',-15,-101,30,7)
      halo(0,-82,39,'#6ce3ffc2')
      return
    }
    const c1=ink?'#701f1c':'#603228'
    box(c1,-4,-81,8,81)
    box('#e99f59',1,-81,2,81)
    box(shade,-7,-10,14,11)
    halo(0,-80,47,'#ffbb55c9')
    if(ink){
      oval('#b83222',0,-78,15,19)
      oval('#ff6943',3,-79,10,17)
      for(let k=0;k<4;k++)box('#952f2095',-13,-89+k*6,26,1)
      box('#402923',-11,-98,22,4);line('#be3b20',2,0,-60,0,-46)
    }else{
      box(c1,-13,-91,26,26)
      box('#ffa639',-10,-89,20,20)
      box('#fff4ae',-7,-86,14,13)
      box(c1,-15,-70,30,5)
      poly(c1,-18,-91,0,-105,18,-91)
      poly(high?'#fffdf5':'#ffc565',-19,-93,0,-106,19,-93,10,-95,-4,-93)
    }
  }
  function prop(o){
    const r=stream(o.key),i=o.variant
    switch(o.type){
      case 'border':
        if(alpine)pine(0,0,100,'#184563','#dff6f6')
        if(ink)bamboo(r)
        if(sand)palm(r)
        if(city)tower(r,-23,-108,46,108,'#151a3a')
        return
      case 'skyblock':
        tower(r,-32,-99,64,99,'#171d46')
        poly('#1b1838',32,-99,45,-89,45,0,32,0)
        box('#6b57eb',32,-99,1.4,99)
        return
      case 'grass':
        if(city){
          box('#172441',-20,-36,40,36);box('#65608b',-17,-32,34,2)
          box('#54ede8',-11,-22,22,7)
          return
        }
        for(let j=0;j<10;j++){
          const u=r()*126-63,tip=-25-r()*67
          poly(j%2?shade:ink?'#819443':sand?'#d85a21':'#4f8490',-4,1,u*.65,tip*.78,u+sin(time+u)*6,tip,5,0)
          if(j===7)oval(ink?'#c0391c':gold,u,tip,8,6)
        }
        return
      case 'light':light(alpine);return
      case 'rock':boulder(r,false);return
      case 'islet':
        if(city){
          poly('#162041',-96,0,-80,-69,-40,-92,41,-92,80,-69,96,0)
          box('#392862',-60,-77,120,74)
          for(let k=0;k<7;k++)box('#192149',-48+k*16,-69,8,67)
          line(blue,2,-81,-11,-71,-58,-38,-80,35,-80,71,-58,81,-11)
          box('#42faff',-36,-76,72,2)
          box('#f170c5',-32,-67,64,2)
          halo(0,-69,39,'#985ffe7b')
        }else{
          boulder(r,true)
          c.save();c.translate(-48,-4);c.scale(.45,.53);boulder(r,true);c.restore()
          c.save();c.translate(44,-1);c.scale(.51,.48);boulder(r,true);c.restore()
          if(alpine)pine(-39,-60,62,'#1c4962','#c8ebfa')
          if(ink){c.save();c.translate(-31,-65);c.scale(.43,.48);bamboo(r);c.restore()}
        }
        return
      case 'sign':
        c.scale(1.19,1.19)
        box(outline,-5,-117,10,118);box('#c38b55',-1,-96,4,96)
        oval('#ffd393',0,-121,6)
        for(const side of [-1,1]){
          c.save();c.scale(side,1)
          const wet=side===legs[i].side
          const a=wet?blue:gold
          const col=wet?'#075265':'#894022'
          poly(outline,1,-112,46,-112,63,-94,46,-76,1,-76)
          poly(col,5,-108,44,-108,57,-94,44,-80,5,-80)
          line(a,3,39,-102,47,-94,39,-86)
          if(wet)drop(21,-93,9,blue)
          else bolt(21,-94,11)
          c.restore()
        }
        return
      case 'water':{
        const empty=springs[i]
        oval('#163351',0,1,79,21)
        oval('#509ba0',0,-6,79,20)
        oval(empty?'#345664':blue,0,-9,65,16)
        if(!empty){
          for(let k=0;k<3;k++){
            const t=(time*.74+k/3)%1
            oval('#defdff8f',0,-14-53*t,47*(1-t),7*(1-t))
          }
          halo(0,-59,97,'#48ffffd8')
          drop(0,-74+sin(time*2.9)*5,24,'#042d43')
          drop(0,-74+sin(time*2.9)*5,19,blue)
        }
        return
      }
      case 'camp':camp(i)
    }
  }
  function drop(a,b,s,color){
    poly(color,a-s,b,a,b-1.76*s,a+s,b)
    oval(color,a,b,s,s)
    oval('#ebffff',a-.41*s,b+.12*s,s*.16,s*.42,-.3)
  }
  function bolt(x,y,s){
    poly('#ffdf74',x+s*.68,y-s,x-s*.59,y+s*.09,x-s*.13,y+s*.09,x-s*.6,y+s,x+s*.61,y-s*.13,x+s*.16,y-s*.13)
  }
  function camp(i){
    const active=i===score,done=i<score
    const pole=city?'#20203c':'#5e3927'
    const h=242
    if(active){
      box(grad(-415,-80,'#ffe88a00','#fff5b082','#ffc04d77'),-9,-415,18,339)
      halo(0,-157,132,'#ffd9667a')
    }
    oval(shade,0,-5,55,12)
    box(pole,-31,-28,62,22)
    box('#cca574',-25,-35,50,10)
    box(pole,-5,-h,10,h-31)
    box('#deaa65',2,-h,3,h-31)
    const flying=done||active
    if(flying){
      const b=sin(time*3.9+i)*7
      poly(done?'#13867a':'#ba3923',3,-232,77,-234+b,62,-209,79,-187+b,33,-185,3,-189)
      poly(done?'#67e2c0':'#ff8336',3,-232,33,-226,76,-234+b,32,-217,3,-221)
      star(31,-207,15,ivory)
    }
    oval(gold,0,-h,6)
    const color=done?blue:active?'#ffaf28':'#9f917c'
    poly(shade,-28,-119,0,-135,28,-119,24,-61,-24,-61)
    box(color,-18,-113,36,44)
    box('#ffefbc',-12,-108,24,33)
    box(pole,-29,-72,58,9)
    if(flying)halo(0,-93,70,done?'#64fffac9':'#ffc54dec')
    if(active){
      const b=-272+sin(time*3.6)*7
      halo(0,b,52,'#ffc259cd')
      poly('#753617',0,b-30,23,b-2,0,b+34,-23,b-2)
      poly('#ffcf42',0,b-24,18,b-2,0,b+26,-18,b-2)
      star(0,b,17,ivory)
    }
  }

  // A local 3D skeleton drives a painted coat, boots, lantern pack and travelling hat.
  // All joints turn together. The far arm and equipment change draw order with yaw.
  function walker(){
    const sn=sin(yaw),cs=cos(yaw),motion=clamp(speed/run,0,1.4)
    const bob=.034*motion*abs(cos(phase))+.008*sin(time*3)
    const lean=.083*motion+.09*charging, shift=.023*sin(phase)*motion
    const foot=ground(x,z)
    function joint(l,h,f=0){
      const a=x+cs*l+sn*f,b=z-sn*l+cs*f
      const d=focal/(b-camZ)
      return [480+(a-camX)*d,horizon+(baseY-foot-h)*d]
    }
    const unit=focal/arm
    const cloth=ink?'#1d5c5e':city?'#2161a1':'#16767c'
    const light=ink?'#599787':'#38afb3'
    const edge='#191f34',boot='#713e31'
    const [a,b]=joint(shift,1.44+bob,lean)
    const spine=joint(shift,1.12+bob,lean*.56)
    const radius=unit*.191
    function limb(A,B,w,col,shine){
      line(edge,unit*(w+.044),...A,...B)
      line(col,unit*w,...A,...B)
      line(shine,unit*.023,A[0]+unit*w*.31,A[1],B[0]+unit*w*.31,B[1])
    }
    function leg(sign){
      const advance=sin(phase)*sign, lift=max(0,cos(phase)*sign)*motion
      const thigh=joint(sign*.116,.818+bob,0)
      const knee=joint(sign*.129,.447+.113*lift,.074+.15*advance*motion)
      const h=.086+.19*lift,f=advance*motion*.346
      const ankle=joint(sign*.139,h,f)
      const toe=joint(sign*.139,h-.025,f+.138)
      limb(thigh,knee,.185,'#35445a','#667188')
      limb(knee,ankle,.127,'#29334a','#69554d')
      const shin=joint(sign*.139,h+.176,f*.66+.028)
      limb(shin,ankle,.166,boot,'#c28856')
      limb(ankle,toe,.174,'#442c2c','#a5684a')
      line('#edac52',.036*unit,shin[0]-.081*unit,shin[1],shin[0]+.078*unit,shin[1])
    }
    function armSide(sign){
      const swing=-sign*sin(phase)*motion
      const shoulder=joint(shift+sign*.226,1.35+bob,lean)
      const elbow=joint(sign*(.324+abs(swing)*.052),1.078+bob+.072*abs(swing),lean+swing*.25)
      const wrist=joint(sign*.337,.907+bob+max(0,swing)*.304+charging*.66,.10+lean+.40*swing)
      limb(shoulder,elbow,.188,cloth,light)
      limb(elbow,wrist,.141,'#c47737','#ffd473')
      oval(edge,...wrist,.093*unit,.104*unit)
      oval('#55362c',...wrist,.069*unit,.085*unit)
      oval('#ecb065',wrist[0]+.02*unit,wrist[1]-.042*unit,.032*unit,.018*unit)
    }
    function pack(){
      const [px,py]=joint(shift,1.196+bob,lean*.45-.24)
      c.save();c.translate(px,py);c.scale(unit*max(.34,abs(cs))*.01,.01*unit)
      c.rotate(sin(phase)*motion*.04)
      box(edge,-23,-18,46,49)
      box('#7a3f25',-20,-16,40,44);box('#aa592a',-18,-16,36,22)
      for(const s of [-1,1]){
        box('#4a2b27',s*15-2,-16,4,43);box('#ffcf72',s*15-2,16,4,5)
      }
      line(edge,16,-22,-18,23,-18)
      line('#d89c4d',12,-22,-18,23,-18)
      line('#ffd97d',2,-20,-21,22,-21)
      for(const s of [-1,1])box('#62372b',s*15-2,-25,5,14)
      oval(edge,0,6,14)
      arc('#efb950',1.8,0,6,12)
      const lamp=fuel/cap,lit=lamp>.25?'#ffd44b':'#ff492c'
      box('#352a2d',-7,-2,14,17)
      box(lit,-6,14-16*lamp,12,16*lamp)
      halo(0,6,25,lit+'ba')
      star(0,5,7,'#fff3bf')
      box('#241d29',-11,22,22,4)
      box(blue,-10,23,20*(1-rest/2.1),2)
      c.restore()
    }
    function ribbon(){
      const A=joint(-.14,1.419+bob,lean-.145)
      const tip=joint(-.32+.145*sin(phase*.6+time*2),.97+bob+motion*.155,-.35-.305*motion)
      const w=unit*.077
      const bend=sin(time*4+phase*.5)*unit*.103
      const path=[...A,A[0]-.19*unit,A[1]+unit*.08,tip[0]+bend,tip[1]-.23*unit,...tip]
      curve('#8d2417',w*1.53,...path)
      curve('#f55320',w*1.2,...path)
      poly('#ff7437',tip[0]-w*.56,tip[1]-3,tip[0]+w*.67,tip[1]-3,tip[0]+w*.76,tip[1]+w*1.42,tip[0],tip[1]+w,tip[0]-w*.55,tip[1]+w*1.84)
    }
    const away=sn>0?-1:1
    leg(sin(phase)*cs-sn*.45>0?1:-1);leg(sin(phase)*cs-sn*.45>0?-1:1)
    if(cs<0){ribbon();pack()}
    armSide(away)
    // Shoulder to waist taper with split coat tails.
    const waist=joint(shift,.86+bob,0),w=unit*(.22+.036*abs(cs))
    const hem=waist[1]+unit*.14
    poly(edge,a-w*.74,b,a+w*.74,b,spine[0]+w*1.1,spine[1]-6,waist[0]+w*1.15,hem,
      waist[0],hem+5,waist[0]-w*1.15,hem,spine[0]-w,spine[1]-6)
    poly(grad(b,hem,light,cloth,'#0a444f'),a-w*.65,b+2,a+w*.65,b+2,spine[0]+w*.92,spine[1],waist[0]+w,hem-3,
      waist[0],hem+2,waist[0]-w,hem-3,spine[0]-w*.89,spine[1])
    line('#e5b75a',unit*.033,waist[0]-w,hem-6,waist[0],hem-3,waist[0]+w,hem-6)
    if(cs<0)line('#4f3329',unit*.071,a-w*.6,b+7,waist[0]+w*.73,waist[1])
    line(edge,unit*.083,waist[0]-w*.93,waist[1],waist[0]+w*.88,waist[1])
    line('#bb753c',unit*.037,waist[0]-w*.93,waist[1],waist[0]+w*.88,waist[1])
    if(cs>=0)pack()
    armSide(-away)
    oval('#842821',a,b+unit*.065,radius*1.42,radius*.48)
    oval('#f45824',a,b+unit*.035,radius*1.46,radius*.44)
    if(cs>=0)ribbon()
    const [hx,hy]=joint(shift,1.603+bob,lean*1.16)
    c.save();c.translate(hx,hy);c.scale(unit*.01,unit*.01)
    c.rotate(sn*.076+sin(phase)*motion*.023)
    oval(edge,0,1,21,21)
    oval('#4d3031',0,2,19,17)
    if(cs<.45){
      oval('#c97844',sn*13,4,14,13)
      oval('#352933',sn*13,2,15,7)
      for(const j of [-1,1])oval('#c5ffff',sn*13+j*6*abs(cs),3,1.8,2.3)
    }
    for(let j=-1;j<=1;j+=2){
      oval(edge,j*17,6,4,8)
      oval('#e7973b',j*17,4,3,5)
    }
    oval(edge,0,-8,37,10)
    oval('#ceb375',0,-10,35,8)
    poly(edge,-36,-9,-18,-19,-6,-27,5,-27,17,-19,36,-9,30,-6,-28,-6)
    poly(grad(-26,-3,'#ffe1a0','#e59938','#bc6326'),-35,-9,-18,-18,-5,-25,5,-25,17,-18,35,-9,28,-6,-6,-4,-28,-6)
    for(let j=-4;j<=4;j++)line('#ffedb661',.85,j*.9,-23,j*7,-7.3-j*j*.13)
    curve('#653327',3,-22,-15,-10,-12,10,-12,22,-15)
    curve('#f7ce67',1.5,-32,-9,-15,-4,15,-4,32,-9)
    oval('#703922',0,-25,5,3)
    line('#57241d',1.7,11,-15,18,-30)
    poly('#e8441a',13,-19,14,-29,23,-36,21,-27,16,-22)
    c.restore()
  }

  function actors(){
    const visible=[]
    for(const o of items){
      const d=o.z-camZ
      if(d>37||d<=2.1)continue
      const [u,v,scale]=project(o.x,o.z)
      const size=scale*o.size
      if(u<-size||u>960+size)continue
      visible.push({o,u,v,size,d})
    }
    const [sx,sy,p]=project(x,z)
    visible.push({o:{type:'hero',x,z},d:arm,u:sx,v:sy,size:p*1.84})
    visible.sort((a,b)=>b.d-a.d)
    // Cast contact shadows first, then paint all silhouettes from back to front.
    for(const {o,u,v,size} of visible){
      const wide=o.type==='hero'?.22:o.type==='islet'?.94:o.type==='border'?.27:.51
      oval(sand?'#591e3b55':'#111e4149',u-size*(sand?.42:.12),v+size*.021,
        size*(wide+(sand?.43:.1)),size*.104,-.055)
    }
    oval('#0814286a',sx,sy+2,p*.384,p*.107)
    for(const {o,u,v,size,d} of visible){
      if(o.type==='hero'){walker();continue}
      c.save()
      if(d>16)c.globalAlpha=clamp(1-(d-16)/21,.07,1)
      // Nearby foliage and spent markers between the lens and walker turn translucent.
      if(d<arm+.02){
        const r=(o.type==='camp'?1.1:o.type==='border'?.43:.96)*size+p*.38
        if(abs(u-sx)<r&&v-size*(o.type==='camp'?3:1.5)<sy){
          c.globalAlpha*=.13+.87*clamp((abs(u-sx)/r-.66)/.34,0,1)
        }
      }
      c.translate(u,v);c.scale(size*.01,size*.01);prop(o)
      c.restore()
    }
    const leg=legs[score]
    if(leg){
      const [a,b]=project(leg.end.x,max(leg.end.z,camZ+.5),2.65)
      if(a<22||a>938||b<50||b>486||leg.end.z<z-.25){
        const d=atan2(z-leg.end.z,leg.end.x-x)
        c.save();c.translate(clamp(a,39,921),leg.end.z<z-.25?478:clamp(b,71,471))
        c.rotate(d);oval('#22213ca3',0,0,20)
        poly(gold,-9,-9,14,0,-9,9,-4,0);c.restore()
      }
    }
  }
  function atmosphere(){
    const d=time-flash
    if(d<.93&&burstAt){
      c.save();c.globalAlpha=1-(d/.93)**2
      const [a,b,s]=project(burstAt.x,burstAt.z,.6+d*1.84)
      halo(a,b,1.5*s,burstAt.type==='spring'?'#53fcff8d':'#ffbf5a9a')
      for(let j=0;j<18;j++){
        const f=j*2.39+time*.55,h=(.18+d*.97)*s
        star(a+sin(f)*h,b+h*cos(f)-s*(j%4)*.17,s*(.033+j%3*.022),j%2?ivory:burstAt.type==='spring'?blue:gold)
      }
      c.restore()
    }
    for(const [a,b,k,w] of pollen){
      const u=((a*1000-time*(city?77:21)*(k+.56)-camX*21)%1000+1000)%1000-15
      const v=((b*560+time*(city?244:sand?6:23)*(k+.61)+z*7)%560+560)%560-8
      if(city)line('#b4e1ff54',.9,u,v,u-4,v+8*k+8)
      else if(ink)oval('#bd3524ad',u,v,2+k*2,1.3,time+w*TAU)
      else if(alpine)oval('#ffffffbc',u,v,.48+k*1.75)
      else line('#ffdf9a7f',1.35,u,v,u+8+6*w,v-1)
    }
    if(!city)for(let i=0;i<5;i++){
      const a=232+i*21+time*7-camX*7,b=79+abs(i-2)*8+4*sin(time*.5)
      const flap=sin(time*5+i)*3
      curve('#22344bb3',1.6,a-8,b+flap,a-5,b+flap,a-2,b,a,b+2,a+2,b,a+4,b+flap,a+8,b+flap)
    }
    if(dash>0&&speed>run){
      for(const [a,b,k] of pollen.slice(0,17)){
        const u=a<.5?a*274:960-(1-a)*274,v=190+b*331
        line('#ffe9ab9c',1.7,u,v,mix(u,480,.06+k*.11),mix(v,174,.06+k*.11))
      }
    }
  }
  function render(ctx){
    c=ctx;c.lineCap=c.lineJoin='round'
    baseY=3.24+ground(x,z)
    const offset=-round(110+camX*7)
    if(typeof OffscreenCanvas!=='undefined'){
      const density=ctx.getTransform().a; if(!skyLayer||skyLayer.width!==Math.round(1180*density)){
        skyLayer=new OffscreenCanvas(Math.round(1180*density),Math.round(284*density))
        c=skyLayer.getContext('2d');c.scale(density,density);c.lineCap=c.lineJoin='round';skyline()
        c=ctx
      }
      c.drawImage(skyLayer,offset,0,1180,284)
    }else{
      c.save();c.translate(offset,0);skyline();c.restore()
    }
    terrainPass()
    actors()
    atmosphere()
    c=null
  }
  function draw(ctx){
    ctx.save()
    render(ctx)
    ctx.restore()
  }
  return {step,draw,snapshot,reset,route:legs}
}
  const runs = [[6,90],[4,105],[5,26],[4,127],[0,56],[8,99],[0,65]]
  const keys = runs.flatMap(([m,n])=>Array(n).fill(m))
  const original = Object.freeze({engine:'traverse',world:'alpine',feel:'flow',pattern:'sweep',seed:171,target:5,difficulty:'normal'})
  const worlds = ['alpine','dusk','neon','ink']
  let cfg,game,replay=false,previous={x:0,z:0},flash=-100,cursor=0,loop=0
  function decode(m){return {left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)}}
  function reset(){
    game=createScene(cfg)
    previous={x:0,z:0}
    flash=-100
    cursor=0
  }
  function step(mask) {
    const a=game.snapshot()
    if(a.status!=='playing')return
    game.step(1/60,decode(mask))
    const b=game.snapshot()
    if(b.score!==a.score){previous=a.next.goal;flash=b.tick}
  }
  function config(data) {
    const c=typeof data==='string'?JSON.parse(data):data
    if(!c||typeof c!=='object'||Array.isArray(c)||Object.keys(c).length!==7||
      c.engine!=='traverse'||c.seed!==171||c.pattern!=='sweep'||c.difficulty!=='normal'||
      !worlds.includes(c.world)||!['flow','snap','weight'].includes(c.feel)||![3,5,7].includes(c.target))throw Error('仅接受已验证的雪峰巡灯配置。')
    return {...original,world:c.world,feel:c.feel,target:c.target}
  }
  function start(data,mode='play'){
    const agreed=config(data)
    if(!['play','handoff','replay','cut'].includes(mode))throw Error('无法识别的开场。')
    if(mode!=='play'&&Object.keys(original).some(k=>original[k]!==agreed[k]))throw Error('原高光仅适用于原版，从头开始可玩改版。')
    cfg=agreed;replay=mode==='replay';loop=0;reset()
    if(mode==='handoff'||mode==='cut'){
      const stop=mode==='handoff'?360:148
      for(let i=0;i<stop;i++)step(keys[cursor++])
    }
    return output()
  }
  function advance(ticks,mask){
    if(!Number.isInteger(ticks)||ticks<0||ticks>12||!Number.isInteger(mask)||mask<0||mask>31)throw Error('无效的操作')
    for(let i=0;i<ticks;i++) {
      if(replay&&cursor===keys.length){reset();loop++}
      step(replay?keys[cursor++]:mask)
    }
    return output()
  }
  function output(){
    const s=game.snapshot(), n=s.next, goal=n?n.goal:previous,refill=n?n.spring:previous
    const rock=n?n.rock:{x:0,z:-500,radius:0}
    const far=game.route[s.score+1]
    const v=[
      s.x,s.z,s.cameraX,s.cameraZ,goal.x,goal.z,refill.x,refill.z,
      rock.x,rock.z,rock.radius,s.score,s.speed,s.travel,s.tick/60,s.yaw,
      worlds.indexOf(cfg.world),s.fuel/s.capacity,s.dash,s.charging,
      previous.x,previous.z,(s.tick-flash)/60,n&&!s.springs[s.score]?1:0,
      960,540,s.status==='playing'?1:0,n?n.near.x:0,
      ...(far?[far.end.x,far.end.z,far.spring.x,far.spring.z,far.mid.x,far.mid.z,far.radius,far.near.x]:[0,0,0,0,0,0,0,0])]
    return {tick:s.tick,score:s.score,target:s.target,status:s.status,hint:s.hint,
      fuel:Math.ceil(s.fuel),blocked:s.blocked,loop:loop,values:v}
  }
  function draw(ctx,w,h){
    ctx.save();ctx.setTransform(w/960,0,0,h/540,0,0)
    try{game.draw(ctx)}finally{ctx.restore()}
  }
  // JavaScriptCore receives a single numeric input mask. Nothing is injected as JS source.
  scope.PocketTrail={original,start,advance,output,draw,
    startJSON:(data,mode)=>JSON.stringify(start(data,mode)),
    frameJSON:(ticks,mask)=>JSON.stringify(advance(ticks,mask))}
})(this)
