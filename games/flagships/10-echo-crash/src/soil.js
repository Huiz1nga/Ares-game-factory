import {at,surface,freight,oval} from './course.js'

// World metres. Each crest has a broad entry, rounded lip, and steep run-out.
// The grades and their lateral falloff are continuous across both crossing roads.
const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t))
function smooth(t){return (t=clamp(t))*t*(3-2*t)}
function crest(s,h,point=at){
  const p=point(s)
  return {...p,s,h,sn:Math.sin(p.a),cs:Math.cos(p.a)}
}
export const jumps=[crest(31.5,1.55),crest(194.5,1.91)]
export const dockJumps=[crest(39,.864,freight.at)]
export const raceJumps=[crest(22,1.12,oval.at),crest(oval.length*.5+20,.71,oval.at)]
function lip(x,z,p){
  const dx=x-p.x,dz=z-p.z,u=dx*p.sn-dz*p.cs
  if(u<=-7.5||u>=6.5)return 0
  const v=dx*p.cs+dz*p.sn
  if(Math.abs(v)>=11.2)return 0
  // Optional outside kicker: a narrow high edge lifts only the left wheels.
  const kick=p===jumps[0]?smooth((-v-4.55)/1.67):p===raceJumps[0]?smooth((-v-3.47)/1.38):p===raceJumps[1]?smooth((v-3.26)/1.41)*.75:0
  const high=p.h+.98*kick
  const profile=u<0?Math.pow(1+u/7.5,1.49+.62*kick):1-smooth(u/6.5)
  return high*profile*(1-smooth((Math.abs(v)-7.55)/3.65))
}
export function elevation(x,z,dock=false){
  if(x<=-43||x>=43||z<=-31||z>=94)return 0
  if(dock===2){
    const r=Math.hypot(x,Math.max(0,Math.abs(z-32)-23))
    const bank=smooth((Math.abs(z-32)-8)/23)*smooth((r-16)/5)*(1-smooth((r-37)/5))
    const high=bank*.171*Math.max(0,r-18)
    const ramp=x< -16?lip(x,z,raceJumps[0]):x>16?lip(x,z,raceJumps[1]):0
    return high+ramp-.082*smooth(1-(x*x+(z-32)**2)/100)
  }
  const north=smooth((10-z)/24)*(1-smooth((-z-22)/9))
  const crown=1.18+1.36*smooth(1-Math.abs(x+2)/17)
  const east=smooth((x-12)/14)*smooth((z-31)/18)*(1-smooth((z-53)/18))
  let y=north*crown+east*1.38
  if(dock){if(x< -16&&z>19&&z<40)y+=lip(x,z,dockJumps[0])}
  else if(x<0&&x> -30&&z>5&&z<60)y+=lip(x,z,jumps[0])+lip(x,z,jumps[1])
  // Silt settles at the two shallow fords. The water datum is y = 0.
  const basin=(x*x+(z-32)**2)*.01, oxbow=(x-7)**2*.01+(z-80)**2*.0434
  y-=.087*smooth(1-basin)+.068*smooth(1-oxbow)
  return y*(1-smooth((Math.abs(x)-37)/6))
}

// One soil sample per 12.5 cm. The collision surface stays in full precision;
// the GPU and replay use a signed sub-millimetre texture.
export const scale=8,nx=640,nz=992,x0=-40,z0=-30,bias=44,unit=.00086
const count=nx*nz,cap=1<<20,mask=cap-1
const yieldDepth=[.039,.154,.121,.033]
export class Soil{
  constructor(course){
    this.course=course;this.dock=course?.dock||false
    this.bed=new Float32Array(count)
    this.bytes=new Uint8Array(count).fill(bias)
    // Quantised change journal. No snapshots or copies are made during a race.
    this.cell=new Uint32Array(cap)
    this.time=new Uint32Array(cap)
    this.pair=new Uint16Array(cap)
    this.seq=0;this.latest=0;this.cursor=-1
  }
  sample(x,z){
    const u=(x-x0)*scale,v=(z-z0)*scale
    if(u<0||v<0||u>=nx-1||v>=nz-1)return 0
    const i=u|0,j=v|0,k=i+j*nx,s=u-i,t=v-j,b=this.bed
    return (b[k]*(1-s)+b[k+1]*s)*(1-t)+(b[k+nx]*(1-s)+b[k+nx+1]*s)*t
  }
  depth(x,z){return Math.max(0,this.sample(x,z))}
  height(x,z){return elevation(x,z,this.dock)-this.sample(x,z)}
  press(x,z,load,slip,travel,time){
    if(!(load>0&&travel>0))return
    const u=(x-x0)*scale,v=(z-z0)*scale
    if(u<3||v<3||u>nx-4||v>nz-4)return
    const id=surface(x,z),limit=yieldDepth[id]
    const pressure=Math.min(.58,Math.min(travel,.39)*Math.pow(clamp(load/3550,0,3.1),.81)*(.89+1.48*clamp(Math.abs(slip))))
    if(!(pressure>.0001))return
    const cu=Math.round(u),cv=Math.round(v),tick=Math.round(time*120)
    this.latest=tick
    for(let j=cv-2;j<=cv+2;j++)for(let i=cu-2;i<=cu+2;i++){
      const r=(i-u)**2+(j-v)**2
      if(r>=6.24)continue
      const k=j*nx+i,old=this.bed[k]
      let val
      if(r<3.13){
        const kernel=1-r/3.13
        val=old+pressure*kernel*kernel*Math.max(0,limit-old)
      }else{
        if(old>.004)continue
        const kernel=1-((r-4.63)/1.6)**2
        val=old-.37*pressure*kernel*Math.max(0,.194*limit+old)
      }
      this.bed[k]=val
      const now=Math.round(val/unit)+bias,prev=this.bytes[k]
      if(now===prev)continue
      this.bytes[k]=now
      const a=this.seq++&mask
      this.cell[a]=k;this.time[a]=tick;this.pair[a]=(prev<<8)|now
    }
  }
  raster(t){
    const tick=Math.round(t*120)
    if(tick>=this.latest){this.cursor=-1;return this.bytes}
    if(this.cursor<0||this.cursor<this.seq-cap){
      this.rewind=this.bytes.slice()
      this.cursor=this.seq
    }
    while(this.cursor>Math.max(0,this.seq-cap)){
      const i=(this.cursor-1)&mask
      if(this.time[i]<=tick)break
      this.rewind[this.cell[i]]=this.pair[i]>>8;this.cursor--
    }
    while(this.cursor<this.seq){
      const i=this.cursor&mask
      if(this.time[i]>tick)break
      this.rewind[this.cell[i]]=this.pair[i]&255;this.cursor++
    }
    return this.rewind
  }
}

