// Original relief drawing, projected from the coordinates used by the ride.
// The narrow course is magnified laterally. Remote ridges are illustrative.
import {sections,centre,baseY,terrain,goals,names,END,TAKE,LAND,fade,clamp} from './src/course.js'
const {abs,cos,sin,floor,sqrt,round,min,max,exp}=Math
const W=780,H=540,dx=546/END,dy=352/END,dz=1.45,det=dx*dz+2.1*dy
const point=(d,u=0)=>{const x=u+centre(d);return [111+d*dx+2.1*x,80+d*dy-dz*x]}
const count=n=>names.reduce((q,_,i)=>q+((n>>i)&1),0)
export const stampCount=count
let paper
function relief(){
 const surface=document.createElement('canvas')
 const w=surface.width=W,h=surface.height=H,ctx=surface.getContext('2d')
 const image=ctx.createImageData(w,h),p=image.data
 const heights=new Float32Array(w*h),ridge=new Float32Array(w*h),mask=new Float32Array(w*h)
 const field=(x,y)=>sin(x*.063+y*.021+1.1*sin(x*.021))*.42+sin(y*.048+x*.020+.64*cos(y*.033))*.39+sin(x*.026-y*.031)*.34
 // Use stable per-pixel grain and contour intervals. No terrain generation
 // randomness is shared with the course, the rider, or replay selection.
 let seed=7349
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
 for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++,i++){
    const u=k-111,v=j-80
    const d=(u*dz+2.1*v)/det,x=(u*dy-dx*v)/det,a=abs(x-centre(d))
    const distant=fade(a,19,102),ratio=fade(a,12,26)
    const f=field(k,j)
    const detail=field(k*2.87,j*3.2),n=f+.23*detail+.081*field(k*8,j*9)
    const high=1.14-abs(n)-.4*abs(detail)
    // Real terrain profile along the traversable strip, including ice gorge.
    const hill=a<27?terrain(x,d):baseY(d)
    const geography=baseY(d)+min(127,a)*.63*(1.42+high)+max(0,high)*38+22*detail
    heights[i]=hill*(1-ratio)+geography*ratio+rand()*.74
    ridge[i]=distant*(.66+.38*high)
    const ice=fade(d,1070,1127)*(1-fade(d,1460,1514))
    const fir=fade(d,219,345)*(1-fade(d,657,756))
    mask[i]=ice*(1-distant)-fir*(1-distant)*(.5+.5*rand())
 }
 for(let j=0,i=0;j<h;j++)for(let k=0;k<w;k++,i++){
   const a=heights[i],x=a-heights[k?i-1:i],y=a-heights[j?i-w:i]
   const light=(.72*x+.48*y+2.8)/sqrt(x*x+y*y+14)
   const snow=clamp(.35+.50*light+.18*ridge[i]-(.19*(a< -386?1:0))+(rand()-.5)*.085)
   const v=snow*snow,abyss=max(0,mask[i]),forest=max(0,-mask[i])
   const contour=+(floor(a/24)!==floor((a-x)/24)||floor(a/24)!==floor((a-y)/24))
   const low=1-.32*abyss-.66*forest
   const edge=clamp(min(k,j,w-k,h-j)/108)
   const tone=(.54+.46*edge)*(1-.18*contour)
   p[i*4]=tone*(8+146*v*low)
   p[i*4+1]=tone*(29+157*v*low+28*abyss+4*forest)
   p[i*4+2]=tone*(53+160*v*low+38*abyss-7*forest)
   p[i*4+3]=255
 }
 ctx.putImageData(image,0,0)
 ctx.strokeStyle='#cef5ff1f';ctx.lineWidth=1
 for(let i=26;i<w;i+=62){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,h);ctx.stroke()}
 for(let i=18;i<h;i+=62){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(w,i);ctx.stroke()}
 return surface
}
function trail(g,a,b,color,width=6,u=0,dashes=[]){
 g.beginPath();g.lineWidth=width;g.strokeStyle=color;g.lineJoin=g.lineCap='round';g.setLineDash(dashes)
 const m=Math.ceil((b-a)/5)
 for(let i=0;i<=m;i++){
   const t=i/m,d=a+t*(b-a)
   const q=point(d,u*sin(Math.PI*t))
   if(i===0)g.moveTo(...q);else g.lineTo(...q)
 }
 g.stroke();g.setLineDash([])
}
function annotate(g,x,y,txt,sz=17,side='left',colour='#fff'){
 g.font='bold '+sz+'px Inter,Microsoft YaHei,sans-serif';g.textAlign=side
 g.shadowBlur=6;g.shadowColor='#071732';g.shadowOffsetY=1;g.fillStyle=colour
 g.fillText(txt,x,y);g.shadowBlur=0;g.shadowOffsetY=0
}
function draw(canvas,zone){
 const g=canvas.getContext('2d')
 if(!paper)paper=relief()
 g.drawImage(paper,0,0)
 trail(g,0,END,'#081c36dc',13)
 trail(g,0,END,'#eefaff88',4)
 for(const [a,b] of [[377,552],[803,977]]){
    for(const side of [-1,1]){trail(g,a,b,'#031b2bcc',7,side*6.1);trail(g,a,b,sections[zone]>a?'#abbcd5':'#faffc2',3,side*6.1)}
 }
 if(sections[zone]<TAKE)trail(g,sections[zone],TAKE,'#eaff4e',6)
 if(sections[zone]<LAND)trail(g,TAKE,LAND,'#5ae6ff',7,0,[9,9])
 trail(g,LAND,END,'#eaff4e',6)
 const [ax,ay]=point(END)
 g.save();g.translate(ax,ay);g.strokeStyle='#07192e';g.lineWidth=9;g.beginPath();g.moveTo(0,1);g.lineTo(0,-39);g.stroke();g.strokeStyle='#fff';g.lineWidth=4;g.stroke()
 for(let j=0;j<3;j++)for(let i=0;i<5;i++){g.fillStyle=(i+j)%2?'#11253a':'#fff';g.fillRect(2+i*6,-39+j*6,6.2,6.2)}
 g.restore()
 annotate(g,35,40,'N  ↗',18);annotate(g,745,47,'ALPINE LINE   /   07',19,'right')
 annotate(g,36,490,'↘  雪道',22,'left','#eaff4e');annotate(g,36,520,'⇢  翼装',22,'left','#6debff')
 annotate(g,746,508,'终点  /  3,307 M',19,'right')
 for(let i=0;i<5;i++){
  const [x,y]=point(sections[i]),offx=[26,30,31,33,-25][i],offy=[-25,-20,-24,-23,42][i]
  annotate(g,x+offx,y+offy,names[i],23,i===4?'right':'left',i===zone?'#edff64':'#fff')
 }
}
export function mountainMap({initial,earned,go,back}){
 const root=document.createElement('div')
 root.className='alpine-map'
 const pinplate=document.createElement('div')
 pinplate.className='relief'
 const layer=document.createElement('canvas')
 layer.width=W;layer.height=H;layer.setAttribute('aria-label','雪山路线图，黄线滑行，蓝虚线翼装。')
 pinplate.append(layer)
 const waypoints=document.createElement('div')
 waypoints.className='stations'
 const rows=[],pins=[]
 let zone=initial
 const heading=document.createElement('p')
 heading.className='atlas-title'
 const more=document.createElement('div')
 more.className='atlas-actions'
 const confirm=document.createElement('button')
 confirm.className='primary'
 const cancel=document.createElement('button')
 cancel.className='atlas-back';cancel.textContent='返回'
 confirm.onclick=()=>go(zone);cancel.onclick=back
 more.append(cancel,confirm)
 const selectZone=i=>{
   zone=i
   draw(layer,i)
   for(let j=0;j<5;j++)for(const b of [pins[j],rows[j]])b.setAttribute('aria-pressed',String(i===j))
   heading.textContent=(i===3?'翼装起飞 · 落雪换回装备':names[i]+'  ·  '+(END-sections[i])+' m')+'　/　已打卡 '+count(earned)+' / 5'
   confirm.textContent='从'+['雪顶','林海','公园','冰谷','山麓'][i]+'出发　↗'
 }
 for(const [i,name] of names.entries()){
   const [x,y]=point(sections[i]),done=!!(earned&(1<<i)),num='0'+(i+1)
   const pin=document.createElement('button')
   pin.dataset.pin=i;pin.textContent=done?'✓':num;pin.style.left=x/W*100+'%';pin.style.top=y/H*100+'%'
   pin.setAttribute('aria-label',name+'出发点')
   const choice=document.createElement('button');choice.dataset.drop=i
   choice.innerHTML='<b>'+num+'</b><strong>'+name+'</strong><small>'+goals[i]+'</small><span>'+(done?'✓ 已打卡':round(3840+baseY(sections[i])).toLocaleString('en-US')+' m')+'</span>'
   choice.className='station'+(done?' earned':'')
   pin.onclick=choice.onclick=()=>selectZone(i)
   pinplate.append(pin);waypoints.append(choice);rows.push(choice);pins.push(pin)
 }
 root.append(pinplate,waypoints,heading,more);selectZone(initial)
 return root
}
