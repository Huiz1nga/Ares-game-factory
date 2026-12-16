import {exchange,shock,shear,resonance} from './impact.mjs'
import {combatFX} from './flights.mjs'
import {renderer} from './gpu.mjs'
import {pose as samplePose} from './halcyon.mjs'
import {walker,vehicle,scenery} from './models.mjs'
import {cap,mix,TAU,rng} from '../play/valley.mjs'
import {aura} from '../play/pixel.mjs'
const {sin,cos,round:R,abs,hypot,max,min,PI}=Math
export function scene(world,overlay,lite){
 const {box,render,mark,markEcho}=renderer(world),g=overlay.getContext('2d')
 const cam={x:0,z:0,w:0,h:0,k:0}
 let current=null,W,H,w,h,k
 const pos=(q,y=0)=>[R((q.x-cam.x)*k+w/2),R(((q.z-cam.z)*.6-y*.8)*k+h/2)]
 const rect=(x,y,r,c)=>{g.fillStyle=c;g.fillRect(R(x-r/2),R(y-r/2),max(1,R(r)),max(1,R(r)))}
 const line=(x,y,X,Y,r,c)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=r;g.strokeStyle=c;g.stroke()}
 function draw(s,dt,reduce){
  const {p,t,combo}=s
  const blow=s.strike
  const jolt=blow&&!reduce?Math.exp(-blow.age*(blow.heavy?13:19))*sin(blow.age*(blow.heavy?35:52))*(blow.heavy?.345:.178):0
  const cutX=jolt*(sin(blow?.a||0)+.23*(blow?.side||1)*cos(blow?.a||0))
  const cutZ=jolt*(cos(blow?.a||0)-.23*(blow?.side||1)*sin(blow?.a||0))
  W=innerWidth;H=innerHeight
  h=min(lite?440:540,R((lite?940:1280)*H/W));w=R(h*W/H)
  if(w<h*.84){w=lite?378:480;h=min(1024,R(w*H/W))}
  if(world.width!==w||world.height!==h){
   overlay.width=world.width=w;overlay.height=world.height=h
  }
  const narrow=W/H<1.23
  const opponent=combo?.m||p.cut?.target
  const focus=combo?cap(combo.age*8)*cap((1.26-combo.age)*4):p.cut?cap((p.cut.age+(p.cut.index?.09:0))*14)*cap((p.cut.life-p.cut.age+(p.cut.index<2?.067:0))*10):0
  const hit=combo?cap((combo.age-.43)*10)*cap((.87-combo.age)*5):0
  const zoom=s.showcase?(narrow?2.13:1.84):s.intro?1.115:reduce?1:1+focus*(combo?.108:.064)+hit*.05+cap(s.stop*10)*.052+jolt*.105
  cam.zoom=current===s?mix(cam.zoom,zoom,1-Math.exp(-dt*12)):zoom
  k=min(h/11.63,w/14.5)*cam.zoom
  let q=current===s?1-Math.exp(-dt*10):1
  current=s
  const shake=reduce?0:s.shake
  const drag=opponent?focus*(combo?.43:.24):0
  const trackX=opponent?cap(opponent.x-p.x,-4.3,4.3)*drag:0
  const trackZ=opponent?cap(opponent.z-p.z,-4.3,4.3)*drag:0
  const recoil=reduce||combo?.impact==null?0:sin(cap((combo.age-.526)/.27)*PI*2)*hit*.19
  cam.fx=mix(cam.fx||0,p.x+trackX-(s.showcase&&!narrow?w/k*.164:0)+cap(p.vx*.056,-.82,.82),q)
  cam.fz=mix(cam.fz||0,p.z+trackZ+cap(p.vz*.058,-.92,.92)+(s.intro?.78:s.showcase?(narrow?.74:-.51):0)-p.y*.76,q)
  Object.assign(cam,{w,h,k,x:R((cam.fx+cutX+(recoil?recoil*sin(combo.impact):0)+sin(t*165)*shake*.63)*k)/k,z:R((cam.fz-2.31+cutZ+(recoil?recoil*cos(combo.impact):0)+cos(t*176)*shake*.77)*k*.6)/(k*.6)})
  const visible=(a,r=5)=>abs(a.x-cam.x)<w/k*.5+r&&abs(a.z-cam.z)<h/k*.835+r
  const jets=[]
  for(const a of s.trees)if(visible(a)){
   if(!a.fall&&a.kind==='pine'&&(abs(a.x-p.x)<1.32&&a.z>p.z&&a.z<p.z+4.7||opponent&&abs(a.x-opponent.x)<1.15&&a.z>opponent.z&&a.z<opponent.z+4.4))continue
   scenery(box,a,t,p)
  }
  for(const a of s.wrecks)if(visible(a)){
   if(a.kind==='tank')vehicle(box,a,t,true)
   else{
    box(a.x,.32,a.z,1.25,.61,.87,0x362f30,a.a,.22)
    box(a.x+.27,.5,a.z,.62,.47,.71,0x544a43,a.a,.4)
    box(a.x,.61,a.z-.53,.26,.34,.78,0x191722,a.a,.29)
   }
  }
  for(const v of s.bits)if(visible(v,1))box(v.x,v.y,v.z,v.r,v.r*1.3,v.r*.81,v.rgb,v.a,v.a*.76)
  for(const a of s.fx)if(a.type==='ember'){
   box(a.x,.067,a.z,.65,.126,.72,0x2a2026,a.a)
   if(a.age<2.38)for(let i=0;i<4;i++){
    const f=(a.age*2.8+i*.34)%1
    box(a.x+.33*sin(a.seed+i),.32+f*.66,a.z+.25*cos(i+a.seed),.225*(1-f),.376*(1-f),.192,i%2?0xff8c22:0xffdb72,a.a,0,.22,1)
   }
  }
  mark()
  // Light the actual articulated geometry, even if a simultaneous shot refreshed flash.
  function cast(m){
   const bear=combo?.held?cap((.25-combo.age)*9)*cap(combo.held*11)*(.62+.12*sin(combo.clock*16)):0
   const power=blow?.target===m?cap((1-blow.age/(blow.heavy?.247:.147))*1.68)*(reduce?.36:1):combo?.m===m?max(bear,cap((combo.age-.52)*14)*cap((1.135-combo.age)*6.8))*(reduce?.50:.97):0
   const draw=power?((x,y,z,w,h,d,color,a,q,r,lit,...profile)=>{
    const mixChannel=(n,high)=>R(mix((color>>n)&255,high,power))
    const hot=(mixChannel(16,255)<<16)|(mixChannel(8,blow?.target===m?252:239)<<8)|mixChannel(0,blow?.target===m?232:211)
    box(x,y,z,w,h,d,hot,a,q,r,mix(lit||0,.59,power),...profile)
   }):box
   const pose=power?{...m,flash:0}:m
   if(m.kind==='knight')walker(draw,pose,t,jets)
   else vehicle(draw,pose,t)
  }
  for(const m of s.mobs)if(visible(m))cast(m)
  if(combo?.m.hp<=0&&combo.age<1.07)cast(combo.m)
  if(blow?.breaking&&blow.target!==combo?.m)cast(blow.target)
  const rig=walker(box,p,t,jets)
  if(s.showcase&&p.cut){
   const {trail,hitAt,life,age}=p.cut
   trail.push({start:rig.blade,end:rig.tip,q:age/life})
   if(trail.length>10)trail.shift()
  }
  const negative=!reduce&&combo&&(combo.age<.067||combo.age>=.53&&combo.age<.597)
  cam.dim=combo?cap(combo.age*6)*cap((1.26-combo.age)*3.86)*(reduce?.20:.63):0
  if(!negative&&combo&&combo.age<.524&&combo.echoes.length){
   markEcho()
   // Light comes from the same articulated geometry used for the live mech. Use a
   // sparse subset of poses with staggered decay, leaving the lead foot readable.
   for(let i=0;i<combo.echoes.length;i++){
    const e=combo.echoes[i],age=combo.age-e.born
    const strength=[0,.18,0,.515,.62,0][i]||0
    const life=.197+min(4,i)*.032
    const cover=strength*cap(age/.04)*cap((life-age)/.134)*(reduce?.55:1)
    if(cover<.034)continue
    // As the afterglow disperses, pull the trailing silhouette in behind the
    // leading one. Keep the entire old pose rigid, including the weapon mounts.
    const phase=cap(age/.122),weight=phase*(2-phase)
    const dx=(combo.tx-e.body.x)*weight*(i===1?.236:i===3?.143:.058)
    const dz=(combo.tz-e.body.z)*weight*(i===3?.512:.245)
    samplePose(e.body,e.time,(x,y,z,w,h,d,c,a,b,r,lit,...profile)=>{
     box(x+dx,y,z+dz,w,h,d,c,a,b,r,-cover,...profile)
    })
   }
  }
  render(s,cam,lite,negative)
  g.clearRect(0,0,w,h)
  if(negative){
   let [x,y]=pos(combo.m,1.91),r=rng(172)
   x=mix(w/2,x,.38);y=mix(h/2,y,.38)
   for(let i=0;i<29;i++){
    const a=TAU*(i+r()*.41)/29,d=k*(2.6+r()*3.3)
    line(x+d*cos(a),y+d*sin(a),x+cos(a)*w*2,y+sin(a)*h*2*w/h,r()*1.43+.45,'#eef3ff')
   }
   if(combo.cut){
    const [cx,cy]=pos(combo.m,1.94)
    shear(g,k,cx,cy,combo.age,combo.tilt,line,false)
   }else shield(x,y,combo.a,.49)
   return
  }
  const vignette=g.createRadialGradient(w/2,h/2,h*.27,w/2,h/2,hypot(w,h)*.55)
  vignette.addColorStop(0,'#22152100');vignette.addColorStop(1,'#220f183c')
  g.fillStyle=vignette;g.fillRect(0,0,w,h)
  if(s.showcase){
   const port=[rig.pods[1],rig.cannon,rig.tip,rig.gun,rig.jets[0],rig.shield][s.part]
   const [x,y]=pos(port,port.y),r=Math.max(8,k*.143)
   const dir=x>w*(narrow?.5:.665)?1:-1
   const tx=x+dir*r*2.4,ty=y-r*1.48
   g.strokeStyle='#fff2a4';g.lineWidth=1.5;g.beginPath()
   g.arc(x,y,r,0,PI*2);g.stroke()
   line(x+dir*r*.81,y-r*.58,tx,ty,1.4,'#fff2a4')
   line(tx,ty,tx+dir*r*1.72,ty,1.4,'#fff2a4')
   rect(tx+dir*r*1.72,ty,4,'#ffc444')
  }
  if(combo)resonance(g,pos,k,combo,reduce,line)
  if(combo&&combo.age>.08&&combo.age<.68){
   const [x,y]=pos(combo.m,1.88),u=combo.age
   const random=rng(724)
   g.globalAlpha=sin((u-.08)/.60*PI)*(reduce?.38:.72)
   for(let i=0;i<47;i++){
    const a=random()*TAU,d=k*(.35+u*random()*4.3)
    line(x+sin(a)*d,y+cos(a)*d*.71,x+sin(a)*(d+k*.29),y+cos(a)*(d+k*.29)*.71,1.4,i%3?'#bfffff':'#ffbb43')
   }
   aura(g,x,y,k*1.64,'#8dffff',.97);g.globalAlpha=1
  }
  // Cool exhaust remains behind the soles when the pilot brakes or banks.
  if(p.wash?.length){
   g.save()
   for(const w of p.wash){
    const f=cap((t-w.born)/.207)
    for(const boot of w.ports){
     const [x,y]=pos(boot,boot.y-f*.12)
     const a=(1-f)*w.power*(reduce?.39:.73)
     const r=k*(.26+f*.32)
     aura(g,x,y,r,'#628bf8',a)
     aura(g,x,y,r*.53,'#9ddfff',a*.69)
    }
   }
   g.restore()
  }
  for(const j of jets)if(j.power>.024){
   const [x,y]=pos(j,j.y),r=(.48+j.power*1.36)*k
   const dx=j.dir?j.dir.x*r:-sin(j.a)*r,dy=j.dir?(j.dir.z*.6-j.dir.y*.8)*r:(.49-.6*cos(j.a))*r
   if(j.hot){line(x,y,x+dx,y+dy,k*.16,'#ff5334');aura(g,x,y,r*.56,'#ff5928',.85);continue}
   if(j.power>.57){
    const flow=cap((j.power-.46)*1.68)
    for(let n=1;n<=6;n++){
     const u=n/8+.008*sin(t*41+n)
     aura(g,x+dx*u,y+dy*u,k*(.34+.16*sin(u*PI)+.028*sin(t*34+n)),'#508bfc',flow*(reduce?.145:.255))
    }
   }
   const thrust=cap(j.power*2.35)
   if(j.ankle&&j.power>.1){
    for(let n=0;n<5;n++){
     const u=n*.18
     aura(g,x+u*dx,y+u*dy,k*(.21+u*.29),'#57aaff',thrust*(.64-.43*u))
    }
   }
   line(x,y,x+dx,y+dy,k*.21*thrust,'#4da9ffaf')
   line(x,y,x+dx*.62,y+dy*.62,k*.11*thrust,'#edffff')
   aura(g,x+dx*.21,y+dy*.21,r*.96,'#69bcff',.94)
   for(let i=0;i<20;i++){
    const u=((i*.618+t*4)%1)*1.33
    rect(x+dx*u+sin(i*43)*r*.147*u,y+dy*u+cos(i*9)*r*.18*u,k*.061,'#b1ecff')
   }
  }
  for(const b of s.bolts){
   let [x,y]=pos(b,b.y)
   const c=b.good?'#67eaff':'#ff7329',r=k*(b.good?.075:.148)
   const len=min(b.speed*b.age,b.good?1.084:.61)
   const X=x-sin(b.a)*k*len,Y=y-cos(b.a)*k*len*.6+b.vy*k*.8*len/b.speed
   line(x,y,X,Y,r*1.93,b.good?'#075591aa':'#481f2a')
   line(x,y,X,Y,r,c);rect(x,y,r*1.84,c);rect(x,y,r,'#fffdd7');aura(g,x,y,k*.44,c,.91)
  }
  for(const m of s.mobs){
   let [x,y]=pos(m,m.y+(m.kind==='knight'?4.55:m.kind==='tank'?2.54:1.03))
   if(x<3||x>w-3||y<0||y>h){
    const a=Math.atan2(y-h/2,x-w/2),l=min((w/2-15)/abs(cos(a)),(h/2-41)/abs(sin(a)))
    const X=w/2+cos(a)*l,Y=h/2+sin(a)*l
    for(const c of ['#251826','#ff693d'])for(const i of [-.63,.63])line(X,Y,X-9*cos(a+i),Y-9*sin(a+i),c==='#251826'?6:3,c)
    continue
   }
   if(combo?.m===m&&combo.age>.09&&combo.age<1.04)continue
   let r=k*(m.kind==='knight'?.86:m.kind==='tank'?.63:.38)
   g.fillStyle='#241321';g.fillRect(R(x-r),y-1,R(r*2),5)
   g.fillStyle=m.enraged?'#ff9e25':'#ff5c49';g.fillRect(R(x-r)+1,y,R((r*2-2)*m.hp/m.max),3)
   if(m.alarm){
    let f=1-m.alarm/m.warn
    const [X,Y]=pos(m,m.y+(m.kind==='knight'?1.8:m.kind==='tank'?1.41:0))
    const length=k*(m.kind==='knight'?4.4:9)
    for(let i=0;i<18;i++){
     let u=i/18
     line(X+sin(m.a)*length*u,Y+cos(m.a)*.6*length*u,X+sin(m.a)*length*(u+.031),Y+cos(m.a)*.6*length*(u+.031),f>.63?2:1,f>.63?'#fff2c2':'#8b1925aa')
    }
    rect(x,y-10,8,'#321227');rect(x,y-10,5,f>.63?'#fffbe0':'#ff3420')
    aura(g,X,Y,k*f*.98,'#ff310c',.91)
   }
  }
  for(const a of s.fx){
   let [x,y]=pos(a,a.y),u=a.age/a.life,r=k*a.k,d=a.a,c=cos(d),v=sin(d),random=rng(a.seed)
   g.globalAlpha=cap(3-3*u)
   if(a.type==='dash'){
    const len=k*3.3
    for(let i=0;i<21;i++){
     let l=random()*len*u,dx=(random()-.5)*k*1.6,dy=(random()-.5)*k*1.5
     line(x+dx+v*l,y+dy+c*.6*l,x+dx+v*(l+k*.54),y+dy+c*.6*(l+k*.54),.88,'#d3f6ffae')
    }
   }
   if(a.type==='muzzle')aura(g,x,y,r*.64,'#fffbc3',1)
   if(a.type==='spark'||a.type==='leaves'){
    for(let i=0;i<16;i++){
     let theta=random()*TAU,b=r*random()*1.68*min(1,u*1.6)
     let X=x+cos(theta)*b,Y=y+sin(theta)*b*.71
     line(X,Y,X+cos(theta)*k*.23,Y+sin(theta)*k*.23,random()*2+.69,a.type==='leaves'?'#88b333':i%2?'#fffadb':'#ff8a1c')
    }
   }
   if(a.type==='arc'){
    for(let i=0;i<38;i++){
     let theta=d+(u-.62)*3.31+i*.039,b=abs(r)*(2.23+.53*sin(i*.082))
     line(x+sin(theta)*b,y+cos(theta)*b*.6,x+sin(theta+.043)*b,y+cos(theta+.043)*b*.6,1+5*sin(i*.082),r<0?'#ff6946':'#fffacc')
    }
   }
   if(a.type==='blast'){
    if(!combo||combo.age>1.03||hypot(a.x-combo.m.x,a.z-combo.m.z)>2.14)smoke(g,x,y,r,a.age,random,rect)
   }
   if(a.type==='shield'&&!combo)shield(x,y,d,u)
   if(a.type==='shock')shock(g,pos,k,a,u,reduce,line)
   if(a.type==='rift')rift(g,x,y,r,u,d,random,rect,line)
   g.globalAlpha=1
  }
  if(combo)exchange(g,pos,k,combo,reduce,line)
  combatFX(g,pos,k,s,rig,line,rect,reduce)
  function shield(x,y,d,u){
   const a=Math.atan2(.6*cos(d),sin(d))
   g.save();g.translate(x,y);g.rotate(a)
   for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const l=(i+.5*(j&1))*.54
    if(l*l+j*j*.19>1.62)continue
    g.beginPath()
    for(let n=0;n<6;n++){
     let x=j*.48+.313*cos(n*PI/3),y=l+.313*sin(n*PI/3)
     g.lineTo(k*(1.4+x*.34-y*y*.42),k*y)
    }
    g.closePath();g.strokeStyle='#beffff';g.lineWidth=1.38;g.stroke();g.fillStyle=u<.35?'#a5f3ff62':'#72bfff23';g.fill()
   }
   g.restore()
  }
  if(p.guard>0){let [x,y]=pos(p,p.y+1.96);shield(x,y,p.a,.85)}
  if(p.flash>0&&!reduce){g.strokeStyle='#ff472ebb';g.lineWidth=9;g.strokeRect(0,0,w,h)}
 }
 return {draw,position(p){const [x,y]=pos(p,p.y+2.11);return {x:x*W/w,y:y*H/h}}}
}

// Pre-render stepped, dithered smoke puffs. Every puff has a separate rise time.
const plumes=[0,1,2].map(i=>{
 const c=document.createElement('canvas');c.width=c.height=56
 const v=c.getContext('2d'),r=rng(55+i)
 for(let y=0;y<56;y++)for(let x=0;x<56;x++){
  const d=hypot(x-28,y-28)/27
  const coverage=cap((1-d)*2.4+r()*.29)
  if(d>1||coverage<((x+y)%2?.81:.29))continue
  v.fillStyle=['#231f2b','#372f34','#574543'][i]
  v.fillRect(x,y,1,1)
 }
 return c
})
function smoke(g,x,y,k,t,r,rect){
 g.imageSmoothingEnabled=false
 const f=cap(t*4.4),burn=cap((3.46-t)*1.51)
 for(let j=0;j<39;j++){
  const a=r()*TAU,d=k*r()*1.09*f,u=(t+r()*1.77)%1.77
  const X=x+cos(a)*d+k*u*.56,Y=y+sin(a)*d*.55-u*k*(1.47+r()*.65)
  const w=k*(.47+.84*u)*(.52+r()*.58)
  if(u>t+.19)continue
  g.globalAlpha=cap(1.12-u*.59)*cap(4.45-t)*.91
  g.drawImage(plumes[j%3],R(X-w/2),R(Y-w/2),R(w),R(w))
 }
 g.globalAlpha=burn
 const flare=sin(cap(t*1.48)*PI)
 for(let i=0;i<48;i++){
  const a=r()*TAU,l=k*r()*(.65+flare*1.26),u=(r()+t*1.95)%1
  const X=x+cos(a)*l,Y=y+sin(a)*l*.48-u*k*(.86+flare*.81)
  const size=k*(.22+r()*.51)*(1-u*.53)*(.66+flare*.71)
  rect(X,Y,size,u>.48?'#d84312':'#ff7921')
  rect(X,Y+size*.13,size*.64,u>.53?'#ff8b16':u>.26?'#ffca31':'#fff6a6')
 }
 for(let i=0;i<46;i++){
  let a=r()*TAU,u=(t+r())%1,d=k*u*(.55+2.33*r())
  rect(x+sin(a)*d+k*u*.34,y+cos(a)*d*.57-u*k*1.96,k*(1-u)*.096,i%2?'#ffb726':'#fffcb0')
 }
 aura(g,x,y,k*(1.9+flare),'#ff8221',cap(1.5-t))
 g.globalAlpha=1
}
function rift(g,x,y,k,u,sign,r,rect,line){
 const a=-.56*sign,hw=k*.237*sin(PI*u)**.52
 g.save();g.translate(x,y);g.rotate(a)
 let prev=0
 const edge=[]
 for(let i=-1050;i<=1050;i+=5){
  prev=prev*.82+(r()-.5)*5
  edge.push([i,prev,(.68+r()*.44)*hw])
 }
 for(const [dy,c] of [[-2.1,'#9df7ff'],[2.1,'#ffa8d8'],[0,'#13082b']]){
  g.fillStyle=c;g.beginPath()
  for(let j=0;j<edge.length;j++){
   let [x,y,w]=edge[j];g.lineTo(x,y+dy+w)
  }
  for(let j=edge.length-1;j>=0;j--){
   let [x,y,w]=edge[j];g.lineTo(x,y+dy-w)
  }
  g.closePath();g.fill()
 }
 for(let [i,offset,wd] of edge){
  rect(i,offset+(r()-.5)*wd*1.7,r()*1.88,r()>.52?'#fff6ff':'#8f65c4')
  if(r()>.76){
   let Y=(r()-.5)*k*(.84+u*5.48)
   g.save();g.translate(i,Y);g.rotate(r()*5+u*2)
   const rad=k*(.055+r()*.143)
   g.beginPath();g.moveTo(-rad,0);g.lineTo(rad*.5,-rad*.72);g.lineTo(rad,rad);g.closePath()
   g.lineWidth=1;g.strokeStyle=Y>0?'#ffc8eb':'#b6fbff';g.stroke();g.fillStyle='#acebff36';g.fill();g.restore()
  }
 }
 g.restore()
}
