// Crimson Kite is a sparring pilot with a visible three-move rhythm.
// It picks a direction and then commits to it. There is no tracking during the last cue.
const cap=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const unit=(x,z)=>{const r=Math.hypot(x,z)||1;return [x/r,z/r]}
export function prepareRival(a){
  Object.assign(a,{cd:1.27,move:'fan',dash:0,last:0,recoil:0,vx:0,vz:0,hop:0,fly:.56,side:1,
    vx0:0,vz0:0,stage2:false,alert:0,wallFlash:0,dashWait:.71,combo:0,guardBreak:0})
}
export function think(a,s,dt,{event,launch,chord}){
  const p=s.hero
  for(const k of ['flash','wallFlash','stun','dash','recoil','hop','guardBreak'])a[k]=Math.max(0,a[k]-dt)
  a.age+=dt
  const d=Math.hypot(p.x-a.x,p.z-a.z),[dx,dz]=unit(p.x-a.x,p.z-a.z)
  a.dx=dx;a.dz=dz
  const active=a.stun<=0
  if(a.alert>0){
    if(a.move==='lance'&&a.alert>.76){a.tx=dx;a.tz=dz}
    a.alert=Math.max(0,a.alert-dt*(active?1:.60))
    if(!a.alert){
      a.recoil=.19
      if(a.move==='lance')chord(a)
      else launch(a)
      a.cycle++
      a.cd=a.stage2?.92:1.28
      a.side*=-1
      a.dashWait=a.move==='fan'?.48:.24
      if(a.cycle%3===2&&a.hp>115){
        a.aegis=true
        event('mantle',{x:a.x,z:a.z,kind:'rival'})
      }
    }
  }else if(active){
    a.cd-=dt;a.dashWait-=dt
    if(a.dashWait<=0&&a.cd>.28){
      const [vx,vz]=unit(-dz*a.side+dx*(d>10?.69:d<6?-.74:0),dx*a.side+dz*(d>10?.69:d<6?-.74:0))
      a.vx0=16.6*vx;a.vz0=16.6*vz;a.dash=.192;a.hop=.48;a.dashWait=40
      event('rivalDash',{x:a.x,z:a.z,vec:[vx,vz]})
    }
    if(a.cd<=0&&d<15){
      a.move=['fan','lance','sweep','lance'][a.cycle%4]
      a.warn=(a.move==='lance'?1.21:a.move==='sweep'?.85:.72)*(a.stage2?.91:1)
      a.alert=a.warn
      a.tx=dx;a.tz=dz
      event('windup',{x:a.x,z:a.z,kind:'rival',move:a.move})
    }
  }
  const approach=cap((d-(a.stage2?6.41:7.21))*1.36,-4.58,5.22)
  const drift=a.side*(a.stage2?2.49:1.83)
  const factor=active?(a.alert?.075:1):.15
  const wantX=(dx*approach-dz*drift)*factor,wantZ=(dz*approach+dx*drift)*factor
  if(a.dash>0){a.vx=a.vx0;a.vz=a.vz0}
  else{a.vx+=(wantX-a.vx)*.21;a.vz+=(wantZ-a.vz)*.21}
  if(d<4.1){a.vx-=dx*(4.1-d)*1.24;a.vz-=dz*(4.1-d)*1.24}
  a.x+=(a.vx+a.impX)*dt;a.z+=(a.vz+a.impZ)*dt
  a.impX*=.87;a.impZ*=.87
  const distance=Math.hypot(a.x,a.z)
  if(distance>16.4){
    a.x*=16.4/distance;a.z*=16.4/distance
    if(a.dash>0){a.dash=0;a.side*=-1}
  }
}
