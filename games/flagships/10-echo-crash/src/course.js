// Silt Circuit. Positive s follows the two lobes, in metres, from the west grid.
const samples=2048, tau=2*Math.PI, line=[]
let dist=0
for(let i=0;i<=samples;i++){
  const t=-Math.PI*.25+i*tau/samples
  const x=28*Math.sin(2*t),z=32-51*Math.sin(t)
  if(i)dist+=Math.hypot(x-line[i-1].x,z-line[i-1].z)
  line.push({s:dist,x,z,t})
}
export const length=dist,halfWidth=8.5
export const wrap=s=>((s%length)+length)%length
export const signed=s=>wrap(s+length*.5)-length*.5
export function at(s,lateral=0){
  const d=wrap(s)
  let l=0,h=samples
  while(l+1<h){const i=l+h>>1;if(line[i].s<d)l=i;else h=i}
  const t=line[l].t+(d-line[l].s)/(line[h].s-line[l].s)*tau/samples
  const a=Math.atan2(56*Math.cos(2*t),51*Math.cos(t))
  return {x:28*Math.sin(t*2)+Math.cos(a)*lateral,z:32-51*Math.sin(t)+Math.sin(a)*lateral,a}
}
export const walls=[]
const n=Math.round(length/1.3)
for(const side of [-halfWidth,halfWidth])for(let i=0;i<n;i++){
  const s=i*length/n, p=at(s,side),q=at(s+length/n,side)
  const x=(q.x+p.x)/2,z=(q.z+p.z)/2
  if(line.some((r,j)=>j%4===0&&Math.abs(signed(r.s-s))>21&&(r.x-x)**2+(r.z-z)**2<halfWidth**2))continue
  walls.push([p.x,p.z,q.x,q.z])
}
export function surface(x,z){
  const wet=(x+1.45*Math.sin(z*.39))**2/100+(z-32)**2/81
  const pool=(x-7)**2/100+(z-80)**2/23.04
  if(wet<1||pool<1)return 2
  if(z<4+1.8*Math.sin(x*.48))return 3
  if(wet<2.8||z>71+1.7*Math.sin(x*.39)||(x< -21&&z<26))return 1
  return 0
}
export const names=['压实土','黏泥','积水','碎石']


// The freight loop is a separate, arc-length parametrised circuit. The west
// straight gives heavy vehicles room to accelerate, the east hairpins fold
// back into the low-water channel. The two circuits can coexist in tests.
export const basin={at,wrap,signed,length,walls,halfWidth}
function freightLoop(){
 const arc=[],rails=[]
 const control=[[-28,68],[-28,48],[-28,24],[-28,7],[-28,-9],[-19,-18],[-3,-18],
   [17,-18],[28,-14],[28,2],[28,19],[2,13],[2,32],[2,50],[27,44],[27,63],
   [27,79],[14,83],[-2,83],[-18,83],[-28,82],[-28,68]]
 let len=0
 for(let j=0;j+3<control.length;j+=3){
   const [a,b,c,d]=control.slice(j,j+4)
   for(let i=j?1:0;i<=256;i++){
     const t=i/256,r=1-t
     const xyz=k=>a[k]*r*r*r+3*b[k]*r*r*t+3*c[k]*r*t*t+d[k]*t*t*t
     const x=xyz(0),z=xyz(1),v=arc.at(-1)
     if(v)len+=Math.hypot(x-v.x,z-v.z)
     arc.push({s:len,x,z})
   }
 }
 const wrap=s=>((s%len)+len)%len, signed=s=>wrap(s+len*.5)-len*.5
 const xy=d=>{
    let l=0,h=arc.length-1
    while(h-l>1){const i=l+h>>1;if(arc[i].s<d)l=i;else h=i}
    const p=arc[l],q=arc[h],k=(d-p.s)/(q.s-p.s)
    return {x:p.x+k*(q.x-p.x),z:p.z+k*(q.z-p.z)}
 }
 function point(s,l=0){
    const p=xy(wrap(s)),a0=xy(wrap(s-1.25)),a1=xy(wrap(s+1.25))
    const a=Math.atan2(a1.x-a0.x,a0.z-a1.z)
    return {x:p.x+l*Math.cos(a),z:p.z+l*Math.sin(a),a}
 }
 const hw=7.45,n=Math.ceil(len/1.26)
 for(const side of [-hw,hw])for(let i=0;i<n;i++){
    const a=point(i*len/n,side),b=point((i+1)*len/n,side)
    if(Math.hypot(a.x-b.x,a.z-b.z)>.035)rails.push([a.x,a.z,b.x,b.z])
 }
 return {at:point,wrap,signed,length:len,walls:rails,halfWidth:hw,dock:true}
}
export const freight=freightLoop()

// The east and west straights are tangent to two banked 28 m turns.
// The timing line is on the west straight and the car points north.
function speedway(){
 const radius=28,straight=46,arc=Math.PI*radius,length=2*(straight+arc),halfWidth=8.35
 const wrap=s=>((s%length)+length)%length,signed=s=>wrap(s+length*.5)-length*.5
 const at=(d,side=0)=>{
   const s=wrap(d+5)
   const half=s>=straight+arc
   const u=half?s-straight-arc:s
   const a=Math.max(0,(u-straight)/radius)
   const x=-(radius-side)*Math.cos(a)
   const z=u<straight?55-u:9-(radius-side)*Math.sin(a)
   return half?{x:-x,z:64-z,a:a+Math.PI}:{x,z,a}
 }
 const walls=[],count=Math.ceil(length/1.65)
 for(const side of [-halfWidth,halfWidth])for(let i=0;i<count;i++){
   const p=at(i*length/count,side),q=at((i+1)*length/count,side)
   walls.push([p.x,p.z,q.x,q.z])
 }
 return {at,length,halfWidth,walls,dock:2,wrap,signed}
}
export const oval=speedway()
