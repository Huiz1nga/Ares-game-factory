// Original 2-D impact animation. Layered lobes cool from a white core to red
// embers and purple ash. The sprites are generated once, with no downloaded art.
import {cap,rng,TAU} from './valley.mjs'
import {sheet,oval,dot,line,R} from './pixel.mjs'
const palette=['#171d32','#27243a','#453249','#673c4c','#812e2a','#b93622','#ed501b','#ff7620','#ffab26','#ffda4c','#fff496','#fffcdc']
const smoke=['#242035','#2d253c','#383044','#463a4b','#584c57','#665865','#7d6971','#967c78','#ca8061','#ef713e','#ff9f47']
function grain(seed){
  const r=rng(seed),map=Float32Array.from({length:128*128},()=>r()-.5)
  return (x,y)=>{
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,m=(j&127)*128,n=((j+1)&127)*128
    const a=i&127,b=(i+1)&127
    return (1-v)*((1-u)*map[m+a]+u*map[m+b])+v*((1-u)*map[n+a]+u*map[n+b])
  }
}
function fireSheet(){
  const n=grain(43),w=36,h=47,images=[]
  for(let frame=0;frame<20;frame++){
    const c=sheet(w,h)
    const t=frame*TAU/20
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=(h-y)/h,v=(x-w*.5)/(.5*w),curl=Math.sin(t*2+u*12)
      const b=n(x*.176+Math.sin(t)*1.7,y*.17+Math.cos(t)*2.28)
      const d=n(x*.29+Math.sin(t+u)*.92,y*.375+Math.cos(t+u)*2.23)
      const r=Math.abs(v+u*(.19*curl-.225))
      const val=1.05-u*1.17-r*.81+b*.62+d*.29+.12*Math.cos(13.*v+t*2+u*3)
      if(val<.041||y>h-1-R(r*6))continue
      c.fillStyle=palette[Math.floor(cap(val*12+3,3,11))]
      c.fillRect(x,y,1,1)
    }
    images.push(c.canvas)
  }
  return images
}
function bursts(seed){
  const rand=rng(seed),frames=[],N=104,n=grain(seed*19+31)
  const lobes=Array.from({length:12},(_,i)=>{
    const a=i*2.389+rand()*.42,l=i===0?0:9+rand()*21
    return {dx:Math.sin(a)*l,dz:Math.cos(a)*l*.86,r:i===0?23:8+rand()*12.6,begin:rand()*.138,end:.59+rand()*.47,y:4+rand()*16,spin:rand()*6.28}
  })
  for(let frame=0;frame<25;frame++){
    const c=sheet(N),q=frame/24,z=Math.sin(q*Math.PI*.58),m=Math.min(1,q*5.9+.08)
    const intensity=new Int8Array(N*N);intensity.fill(-1)
    for(const [i,o]of lobes.entries()){
      const u=(q-o.begin)/(o.end-o.begin)
      if(i&&u<0||u>=1)continue
      const x0=N*.5+o.dx*m+z*2+Math.sin(q*8+o.spin)*3
      const y0=N*.558+o.dz*m*.78-q*o.y
      const r=o.r*cap(.07+u*5.2,0,1)*(1-.89*Math.max(0,u-.3))
      if(r<1)continue
      for(let j=Math.max(0,Math.floor(y0-r-3));j<Math.min(N,Math.ceil(y0+r+3));j++)
      for(let k=Math.max(0,Math.floor(x0-r-3));k<Math.min(N,Math.ceil(x0+r+3));k++){
        const a=(k-x0)/r,b=(j-y0)/r
        const fr=n(k*.183+q*2.8,j*.157+q*3.7)+.51*n(k*.416-q*3,j*.462+q*5.2)
        const shell=1-a*a-b*b+.45*fr
        if(shell<=0)continue
        const hot=3.1+Math.min(1,shell)*4.7+(1-q*2.29)*7.55+fr*1.91-(a+b)*.9
        const v=j*N+k
        intensity[v]=Math.max(intensity[v],Math.floor(cap(hot,0,11)))
      }
    }
    for(let j=1;j<N-1;j++)for(let k=1;k<N-1;k++){
      const v=j*N+k,I=intensity[v]
      if(I<0){
        if(intensity[v-1]+intensity[v+1]+intensity[v-N]+intensity[v+N]<-3)continue
        c.fillStyle=q<.14?'#ff631d':'#1e1a2d'
      }else c.fillStyle=palette[I]
      c.fillRect(k,j,1,1)
    }
    if(frame<=2){
      const m=frame===0?8:frame===1?20:16
      for(let j=0;j<8;j++){
        const a=j*TAU/8+.39
        line(c,52,58,52+Math.sin(a)*m*1.6,58+Math.cos(a)*m*1.4,'#fffddd',2)
      }
      oval(c,52,57,m,m*.78,'#fffde1')
    }
    frames.push(c.canvas)
  }
  return frames
}
function soot(which){
  const r=rng(which+482),n=grain(41),c=sheet(32)
  const values=new Int8Array(1024);values.fill(-1)
  for(let i=0;i<12;i++){
    const d=i*TAU/12,a=i===0?0:4+r()*5,b=i===0?11:3+r()*5.1
    const x0=16+Math.cos(d)*a,y0=16+Math.sin(d)*a
    for(let y=1;y<31;y++)for(let x=1;x<31;x++){
      const u=(x-x0)/b,v=(y-y0)/b,q=1-u*u-v*v
      if(q<0)continue
      const val=R(2.31+q*1.82-u-v+n(x*.34,y*.56)*1.74)
      values[y*32+x]=Math.max(values[y*32+x],val)
    }
  }
  for(let y=1;y<31;y++)for(let x=1;x<31;x++){
    const i=x+32*y
    if(values[i]<0)continue
    const lit=which>2?Math.max(0,y-16)*.29:0
    dot(c,x,y,1,smoke[R(cap(values[i]+lit-.94,0,10))])
  }
  return c.canvas
}
export function atlas(lite){
  const blasts=[bursts(56),bursts(7819)],haze=Array.from({length:6},(_,i)=>soot(i)),flame=fireSheet()
  function image(c,p,x,y,size,k=1){
    c.drawImage(p,R(x-size/2),R(y-size*k*.5),R(size),R(size*k))
  }
  return {
    burst(c,x,y,size,age,seed){
      const n=Math.floor(age*35)
      if(n<0||n>24)return
      const a=blasts[Math.abs(seed)%2][n],op=c.globalAlpha
      if(n>=12)c.globalAlpha=op*cap((24-n)/12)
      image(c,a,x,y-size*.088,size)
      c.globalAlpha=op
    },
    plume(c,x,y,scale,t,seed,age,dying){
      const alpha=c.globalAlpha
      c.globalAlpha*=dying
      const ticks=Math.floor(t*18+seed*23)
      const layers=lite?6:9
      for(let j=layers-1;j>=0;j--){
        const z=(j+((ticks%4)/4))/layers
        if(z>age*1.21)continue
        const x1=x+(Math.sin(t*4.6+z*13+seed)*3+z*(13+6*Math.sin(seed)))*scale
        const y1=y-scale*(14+z*54)
        c.globalAlpha=alpha*dying*(1-z*.64)
        const frame=(Math.floor(ticks/4)-j+12)%3+(z<.35?3:0)
        image(c,haze[frame],x1,y1,(17+23*z)*scale)
      }
      c.globalAlpha=alpha*dying
      image(c,flame[ticks%20],x,y-scale*13,29*scale,1.31)
      c.globalAlpha=alpha
    }
  }
}
