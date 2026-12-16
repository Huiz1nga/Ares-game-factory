import {cap,rng,TAU} from './valley.mjs'
export const R=Math.round
export function sheet(w,h=w){
  const c=document.createElement('canvas');c.width=w;c.height=h
  const g=c.getContext('2d');g.imageSmoothingEnabled=false
  return g
}
export function dot(c,x,y,r,col){
  if(col)c.fillStyle=col
  r=Math.max(1,R(r))
  c.fillRect(R(x-r*.5),R(y-r*.5),r,r)
}
export function line(c,x,y,X,Y,col,r=1){
  c.fillStyle=col
  const dx=X-x,dy=Y-y,n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))))
  const w=Math.max(1,R(r)),half=w>>1
  for(let i=0;i<=n;i++)c.fillRect(R(x+dx*i/n)-half,R(y+dy*i/n)-half,w,w)
}
export function oval(c,x,y,a,b,color){
  c.fillStyle=color
  const h=Math.max(.5,b),hi=Math.floor(y+h)
  for(let j=Math.ceil(y-h);j<=hi;j++){
    const width=a*Math.sqrt(Math.max(0,1-((j-y)/h)**2)),i=R(x-width)
    c.fillRect(i,j,Math.max(1,R(x+width)-i),1)
  }
}
export function ring(c,x,y,a,b,color,r=1,step=1,start=0,end=TAU,offset=0){
  const n=Math.max(8,Math.ceil((end-start)*Math.max(a,b)*.96))
  const w=Math.max(1,R(r)),m=w>>1
  c.fillStyle=color
  for(let i=0;i<=n;i++){
    if(step>1&&((i+offset)%step)>step*.61)continue
    const t=start+(end-start)*i/n
    c.fillRect(R(x+Math.cos(t)*a)-m,R(y+Math.sin(t)*b)-m,w,w)
  }
}
export function alpha(c,amount,draw){
  const a=c.globalAlpha;c.globalAlpha=a*cap(amount);draw();c.globalAlpha=a
}
const cache=new Map()
function glowMap(color){
  if(cache.has(color))return cache.get(color)
  const p=sheet(65)
  p.fillStyle=color
  for(let x=0;x<65;x++)for(let y=0;y<65;y++){
    const d=Math.hypot(x-32,y-32)/32
    if(d>=1)continue
    p.globalAlpha=(1-d)**2.5;p.fillRect(x,y,1,1)
  }
  cache.set(color,p.canvas)
  return p.canvas
}
export function aura(c,x,y,size,col,opacity=.56){
  if(size<1||opacity<=0)return
  const before=c.globalCompositeOperation,a=c.globalAlpha
  c.globalCompositeOperation='lighter';c.globalAlpha=a*cap(opacity)
  c.drawImage(glowMap(col),R(x-size),R(y-size),R(size*2),R(size*2))
  c.globalCompositeOperation=before;c.globalAlpha=a
}
const shadow=sheet(100,64)
for(let y=0;y<64;y++)for(let x=0;x<100;x++){
  const v=Math.hypot((x-49)/49,(y-31)/31)
  if(v>1)continue
  const f=cap((1-v)*2.7)
  shadow.fillStyle=((x+y)&1)?'#04193c':'#102639'
  shadow.globalAlpha=cap(f*(.78+(((x^y)&1)?.32:-.11)));shadow.fillRect(x,y,1,1)
}
export function shade(c,x,y,w,h,a){
  const prev=c.globalAlpha
  c.globalAlpha=prev*cap(a);c.drawImage(shadow.canvas,R(x-w*.5),R(y-h*.5),R(w),R(h));c.globalAlpha=prev
}
export function sparkle(c,x,y,r,col){
  const n=R(r)
  if(!n)return
  c.fillStyle=col;c.fillRect(R(x)-n,R(y),n*2+1,1);c.fillRect(R(x),R(y)-n,1,n*2+1)
  if(n>3)dot(c,x+.5,y+.5,3,col)
}
export function sprinkle(c,at,k,seed=1){
  const r=rng(seed)
  for(let i=0;i<17;i++)dot(c,at.x+(r()-.5)*k,at.y+(r()-.5)*k*.8,1,r()<.5?'#fbe385':'#ffddae')
}
