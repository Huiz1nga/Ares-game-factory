// Actor centres, in world units. Depth is foreshortened by the fixed battle camera.
// Keep room for both torsos. Hands and the blade can enter the other actor's guard.
const {abs,sin,cos,hypot,min,max,PI,atan2}=Math
export const clearance=(m,nz)=>m.kind==='knight'?2.93+.49*nz*nz:m.kind==='tank'?2.35:1.22
const bound=(v,n)=>max(-n,min(n,v))
function split(p,m,share,glide){
 const x=p.x-m.x,z=p.z-m.z,L=hypot(x,z)
 if(L>3.44)return
 const ux=L>.00001?x/L:sin(m.a),uz=L>.00001?z/L:cos(m.a)
 const push=clearance(m,uz)-L
 if(push<=0)return
 const ax=p.x,bz=p.z
 // A boost slides around armour. Distribute blocked motion to the other body at walls.
 const slip=glide&&m.kind==='knight'?min(.17,push*.85)*(p.vx*uz-p.vz*ux<0?-1:1):0
 p.x=bound(ax+ux*push*share+uz*slip,22)
 p.z=bound(bz+uz*push*share-ux*slip,17)
 m.x=bound(m.x-(ux*push-(p.x-ax)+uz*slip),22)
 m.z=bound(m.z-(uz*push-(p.z-bz)-ux*slip),17)
 const need=clearance(m,uz)-(p.x-m.x)*ux-(p.z-m.z)*uz
 if(need>1e-6){
  p.x=bound(p.x+ux*need,22);p.z=bound(p.z+uz*need,17)
 }
}
export function space(s,after){
 const p=s.p,actor=s.combo?.m
 for(let pass=0;pass<(after?4:1);pass++){
  for(const m of s.mobs)if(m.hp>0&&m!==actor){
   const share=s.combo&&s.combo.age<.61?.02:after?.17:p.dash?.46:p.cut?.78:.61
   split(p,m,share,!pass&&!after&&p.dash>0)
  }
  if(actor&&s.combo.age<1.1)split(p,actor,.42,false)
  else if(actor&&actor.hp>0)split(p,actor,.38,false)
 }
}
// Pick the path using the actual incoming direction. Prefer the far side of the
// foe, and rotate the landing along the boundary if the ideal arc leaves the field.
export function reversal(p,m){
 const a=atan2(m.x-p.x,m.z-p.z),theta=a+PI,sign=sin(theta)>=0?1:-1
 const r=hypot(m.x-p.x,m.z-p.z)
 const desired=atan2(-sign*max(.83,abs(sin(a))),cos(a)*.58)
 let delta=atan2(sin(desired-theta),cos(desired-theta))
 if(delta*sign<0)delta+=sign*2*PI
 const cx=m.x,cz=m.z
 let best=Infinity,travel=delta
 for(const spin of [delta,delta-sign*2*PI]){
  for(let f of [1,.91,.78,.63,.46,.31]){
   const d=spin*f
   let score=(1-f)*3.2+(spin===delta?0:.76)
   for(let j=1;j<=13;j++){
    const t=j/13,beta=theta+d*t
    const radius=r+(3.04-r)*t+(.14+.86*max(0,cos(beta))+.446*max(0,-cos(beta))**4)*sin(PI*t)
    score+=max(0,abs(cx+sin(beta)*radius)-22,abs(cz+cos(beta)*radius)-17)*.85
   }
   if(score<best){best=score;travel=d}
  }
 }
 const end=theta+travel
 return {age:0,m,a,x:p.x,z:p.z,r,theta,travel,cx,cz,sign:Math.sign(travel),
  tx:bound(cx+sin(end)*3.04,22),tz:bound(cz+cos(end)*3.04,17)}
}
export function vault(p,c,f){
 const beta=c.theta+c.travel*f,arc=sin(PI*f)
 const r=c.r+(3.04-c.r)*f+(.14+.86*max(0,cos(beta))+.446*max(0,-cos(beta))**4)*arc
 p.x=bound(c.cx+sin(beta)*r,22);p.z=bound(c.cz+cos(beta)*r,17)
 // Skim with the inside boot down. Turn into the strike as the outside boot brakes.
 p.a=beta-PI+.37*arc*c.sign
 p.y=.069*arc*max(0,min(1,1-1.36*cos(beta)))
 p.slide=arc;p.inside=c.sign
 p.skateX=cos(beta)*c.sign;p.skateZ=-sin(beta)*c.sign
 p.vx=p.vz=0
}
