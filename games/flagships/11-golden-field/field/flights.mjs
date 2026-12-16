import {cap,mix,TAU,rng} from '../play/valley.mjs'
import {aura} from '../play/pixel.mjs'
const {sin,cos,min,max,abs,round}=Math
export function combatFX(g,pos,k,s,rig,line,rect,reduce){
 const {p,t}=s
 const at=q=>pos(q,q.y)
 const disk=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,max(.01,r),0,TAU);g.fill()}
 const core=(x,y,r,c,light='#fffce1')=>{
  aura(g,x,y,r*4,c,reduce?.49:.94)
  disk(x,y,r,c);disk(x,y,r*.57,light)
  line(x-r*1.63,y,x+r*1.63,y,1.5,light)
 }
 const [eyeX,eyeY]=at(rig.eye)
 if(cos(p.a)>.09)aura(g,eyeX,eyeY,k*.25,'#3cdaff',.79)
 if(p.brace){
  const [x,y]=at(rig.cannon),q=cap(1-p.focus/.345)
  core(x,y,(.042+.178*q)*k,'#31ccff')
  for(let i=0;i<14;i++){
   const a=i*2.7+t*4,l=((i*.456-q*.89+1)%1)*k*.82
   line(x+cos(a)*l,y+sin(a)*l,x+cos(a)*l*.72,y+sin(a)*l*.72,1.6,'#d3fdff')
  }
 }
 const cut=p.cut
 if(cut&&cut.trail.length>1){
  const heavy=cut.index===2
  const path=cut.trail
  const beat=cut.age/cut.life-cut.hitAt
  if(p.y<.34&&beat>-.155&&beat<.458){
   g.save()
   g.lineCap='round'
   // Short foreshortened wake under the cut. Follow the blade through the grain
   // while skipping the section hidden by the legs on the far side.
   for(let j=1;j<path.length;j++){
    const a=path[j-1].furrow,b=path[j].furrow
    if(!a||!b||path[j].q<cut.hitAt-.165||path[j].q>cut.hitAt+.188)continue
    const dx=b.x-p.x,dz=b.z-p.z
    if(dz<-.44&&abs(dx)<.91)continue
    const alpha=cap(1-abs(path[j].q-cut.hitAt)*4.4)*cap(1.24-beat*2.9)
    g.globalAlpha=alpha*(reduce?.38:.94)
    for(let i=0;i<4;i++){
     const d=1-i*.054
     const [x,y]=pos({x:mix(p.x,a.x,d),z:mix(p.z,a.z,d)},a.y-i*.071)
     const [X,Y]=pos({x:mix(p.x,b.x,d),z:mix(p.z,b.z,d)},b.y-i*.071)
     if(!i)line(x,y,X,Y,k*.23,'#ffbc493f')
     line(x,y,X,Y,i===0?2.18:.94,i===0?'#fffddb':i===2?'#ffbb49c6':'#ffe7aab6')
    }
   }
   g.restore()
  }
  for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j],q=j/path.length
   const fade=cap(1-abs(b.q-cut.hitAt)*2.71)*(.27+.73*q)*cap(1-(cut.age/cut.life-cut.hitAt-.201)*5)
   if(fade<.02)continue
   let [x,y]=at(a.end),[X,Y]=at(b.end),[ax,ay]=at(a.start),[bx,by]=at(b.start)
   g.globalAlpha=fade
   g.fillStyle=heavy?'#84eaff63':'#ffb95142'
   g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineTo(bx,by);g.lineTo(ax,ay);g.closePath();g.fill()
   g.lineCap='round'
   for(const [w,c]of [[.286,heavy?'#42afff4f':'#ff8c2d48'],[.126,heavy?'#53c3ffa9':'#ff973abc'],[.044,'#ffffdb']])line(x,y,X,Y,w*k,c)
   g.lineCap='butt'
   // Split the blade wake into fine filaments, tied to the sampled tip trajectory.
   for(let l=1;l<4;l++){
    const width=-l*.034
    line(mix(x,ax,width),mix(y,ay,width),mix(X,bx,width),mix(Y,by,width),1,l===1?'#fff5bdd1':'#ffda7a75')
   }
   for(let l of [.046,.12,.205,.32])line(mix(x,ax,l),mix(y,ay,l),mix(X,bx,l),mix(Y,by,l),1,'#ffffe1')
  }
  g.globalAlpha=1
  const [x,y]=at(rig.tip),[a,b]=at(rig.blade)
  line(a,b,x,y,.045*k,'#fff5c6')
  aura(g,x,y,k*.49,'#ff9d31',.59)
 }
 // The point of contact stays in world space. Sparks cut across the blade's travel
 // during the freeze, then scatter in the direction of the struck armour.
 if(s.strike){
  const b=s.strike,[x,y]=at(b.spot),u=cap(b.age/b.life)
  const reach=k*(b.heavy?1.82:1.14),rand=rng(b.side>0?404:889)
  const a=Math.atan2(.6*cos(b.a),sin(b.a))+(b.heavy?.57:-.56*b.side)
  const intensity=(reduce?.46:.93)*(1-u)**1.4
  const [cx,cy]=pos(b.target,b.target.kind==='knight'?1.85:b.target.kind==='tank'?1.07:b.target.y)
  // Flakes fly tangentially as the blade bites. The longest jets exit at the far edge.
  g.save()
  const dir=Math.atan2(.6*cos(b.a),sin(b.a))
  for(let i=0;i<(b.heavy?33:18);i++){
   const v=rand(),f=cap(u*1.32-.16*rand()),ang=dir+(i%2?1:-1)*(.29+rand()*1.43)
   const distance=k*(.52+(b.heavy?3.26:2.09)*v*(1-(1-f)**3))
   const dx=cos(ang),dy=sin(ang)*.79
   const X=cx+dx*distance,Y=cy+dy*distance+k*f*(f-.73)
   const thin=k*(.047+.091*v)*(1-f)
   g.globalAlpha=intensity*cap(f*11)*.91
   line(X,Y,X-dx*thin*3,Y-dy*thin*3,thin*.39,i%3?'#ffce62':'#a0efff')
   rect(X,Y,thin*.74,'#ffffd3')
  }
  g.restore()
  g.save();g.translate(x,y);g.rotate(a)
  g.globalAlpha=intensity
  const sharp=reach*(.65+.88*sin(Math.PI*u**.56))
  for(const side of [-1,1]){
   const r=sharp*(side<0?.68:1)*side
   for(const [w,col] of [[.188,'#ff87253f'],[.088,'#ffcf57b8'],[.038,'#fffbe7']]){
    g.fillStyle=col;g.beginPath();g.moveTo(-.034*r,-w*reach);g.lineTo(r,0);g.lineTo(-.034*r,w*reach);g.fill()
   }
  }
  for(let j=0;j<(b.heavy?41:25);j++){
   const f=cap(u*1.37-rand()*.21),theta=(rand()-.5)*2.43+(j%3?0:Math.PI)
   const length=reach*(.32+rand()*1.61)*(1-(1-f)**3)
   const X=length*cos(theta),Y=length*sin(theta)
   const size=(.033+rand()*.078)*k*(1-f)
   const hot=rand()>.32
   if(f<.02||f>=1)continue
   g.globalAlpha=intensity*(.53+rand()*.47)
   const width=.084+.21*rand()
   line(X,Y,X*(1-width),Y*(1-width),size*.65,hot?'#ffcf69':'#b8edff')
   rect(X,Y,size,hot?'#fff4b1':'#c2f6ff')
  }
  g.restore()
 }
 const painted=new Set()
 for(const b of s.missiles){
  const [x,y]=at(b),trail=b.trail
  for(let j=1;j<trail.length;j++){
   let [A,B]=at(trail[j-1]),[C,D]=at(trail[j]),v=j/trail.length
   g.globalAlpha=v*.71
   line(A,B,C,D,k*(.062+.052*v),'#59332e')
   disk(A+cos(j*2.72+t*3)*2,B,k*(.057+.144*(1-v)),'#585053')
   if(v>.46)line(A,B,C,D,k*.039,v>.8?'#ffba4d':'#eee6d6')
  }
  g.globalAlpha=1
  let [A,B]=at(trail[max(0,trail.length-3)])
  line(A,B,x,y,k*.106,'#192134')
  line(mix(A,x,.46),mix(B,y,.46),x,y,k*.069,'#fffedd')
  core(A,B,k*.108,'#ff7a27')
  if(painted.has(b.target)||b.target.hp<=0)continue
  painted.add(b.target)
  const [cx,cy]=pos(b.target,b.target.kind==='knight'?1.91:b.target.kind==='tank'?1.16:b.target.y)
  const radius=(.77+.29*(1-b.age/b.duration))*k
  for(let i of [-1,1])for(let j of [-1,1]){
   const X=cx+i*radius,Y=cy+j*radius*.76
   line(X,Y,X-i*radius*.24,Y,2,'#fff4c1')
   line(X,Y,X,Y-j*radius*.24,2,'#ffc454')
  }
 }
 for(const e of s.fx){
  const u=cap(e.age/e.life),r=e.k*k,random=rng(e.seed),[x,y]=at(e)
  if(e.type==='pulse'||e.type==='ignition'){
   const [X,Y]=e.type==='pulse'?at(rig.gun):[x,y]
   core(X,Y,r*.226*(1-u),e.type==='pulse'?'#57dbff':'#ff8229')
  }
  if(e.type==='lance'){
   if(!p.kick)continue
   let [a,b]=at(rig.cannon),[X,Y]=at(e.end)
   g.globalAlpha=1-u**1.47
   for(let [w,c] of [[.62,'#3f70ef55'],[.323,'#28c9ffb5'],[.152,'#efffff']])line(a,b,X,Y,max(1,r*w*(1-u*.73)),c)
   for(let i=0;i<20;i++){
    const f=((i*.77+u*2)%1),l=r*(.076+.11*random())
    const px=mix(a,X,f),py=mix(b,Y,f)
    if(i%3===0)aura(g,px,py,r*.59,'#4da3ff',.48)
    rect(px+l*sin(i),py+l*cos(i),1.6,'#ddffff')
   }
   core(a,b,k*.245*(1-u),'#52cdff')
   g.globalAlpha=1
  }
  if(e.type==='contact'||e.type==='detonate'){
   const steel=e.type==='contact',R=r*(steel?1:1.12)
   const f=1-(1-u)**3,energy=cap(1.18-u*1.27)
   g.globalAlpha=energy
   if(!steel){
    for(let i=0;i<16;i++){
     const a=i*2.399,d=R*random()*f*.996,j=R*(.14+.31*random())*(1-u*.59)
     const X=x+d*cos(a),Y=y+d*sin(a)*.76-u*R*.69
     for(const [sz,c] of [[1,'#bf3514'],[.83,'#f6751b'],[.6,'#ffbc27'],[.39,'#fff2a8']]){
      const side=sz*j
      g.fillStyle=c
      for(let n=-3;n<=3;n++){
       const w=round(side*[.53,.81,.93,1,.93,.81,.54][n+3])
       g.fillRect(round(X)-w,round(Y+side*n*.294),w*2,Math.ceil(side*.302))
      }
     }
    }
    if(u<.58){
     const [gx,gy]=pos(e)
     g.beginPath();g.ellipse(gx,gy,R*f*1.91,R*f*1.13,0,.3,5.85)
     g.strokeStyle='#ffe9b688';g.lineWidth=3*(1-u);g.stroke()
    }
   }
   for(let i=0;i<(steel?31:51);i++){
    const a=random()*TAU,l=R*(.27+random()**1.42*(steel?1.44:2.05))*f,z=l*(.58+random()*.38)
    const dx=cos(a),dy=sin(a)*.86+u*.29
    line(x+z*dx,y+z*dy,x+dx*l,y+dy*l,random()*2+.38,i%3?'#fff5ce':steel?'#44dfff':'#ff8815')
   }
   const q=(1-u)*(reduce?.68:1)
   aura(g,x,y,R*(steel?1.16:2.6),steel?'#ffde92':'#ff7521',q)
   core(x,y,R*(steel?.157:.348)*q,'#ffdf59')
   if(steel){
    for(let a of [-.69,.88]){
     const d=q*R*.73
     line(x-cos(a)*d,y-sin(a)*d,x+cos(a)*d,y+sin(a)*d,max(.9,q*3),'#fffdd7')
    }
   }
   g.globalAlpha=1
  }
  if(e.type==='straw'){
   const [X,Y]=pos(e,.25)
   g.globalAlpha=cap(1.43-1.47*u)
   for(let j=0;j<(e.k>.7?11:5);j++){
    const sign=j%2?1:-1,a=e.a+sign*(1.09+random()*1.79)
    const l=.23*k+r*(.28+random()*1.42)*u*(2-u)
    const dx=sin(a)*l+u*u*k*.91,dy=cos(a)*l*.6-r*(.42+random())*sin(Math.PI*u)
    const v=a+u*(random()-.45)*13
    line(X+dx,Y+dy,X+dx+sin(v)*k*.12,Y+dy+cos(v)*k*.09,1.41,j%3?'#ffe99d':'#af762c')
   }
   g.globalAlpha=1
  }
  if(e.type==='chaff'||e.type==='dash'){
   g.globalAlpha=cap(2-2*u)
   const [X,Y]=pos(e)
   for(let j=0;j<31;j++){
    const a=random()*TAU,l=(.5+random()*2.24)*r*min(1,u*1.76),v=random()*r*1.19
    const x=X+cos(a)*l,y=Y+sin(a)*l*.63-sin(3.14*u)*v
    line(x,y,x+sin(a+8*u)*4,y+cos(a+8*u)*5,1.45,j%3?'#fff1a0':'#bd7f29')
   }
   g.globalAlpha=1
  }
 }
}
