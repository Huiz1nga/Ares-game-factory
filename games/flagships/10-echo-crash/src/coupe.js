import * as T from 'three'
import {Kit,mat,V} from './geo.js'
// All panels share the same body coordinate system as the contact and dent solver.
const gold=mat(0xff980b,.242,.34),edge=mat(0xe57b08,.267,.39),shell=mat(0x1a1c1e,.31,.44)
const gloss=mat(0x0f1216,.18,.54),glass=mat(0x18232c,.075,.69),tire=mat(0x0d1012,.76,.01)
const black=mat(0x05070a,.61),dark=mat(0x15171b,.51,.21),silver=mat(0x879198,.29,.79)
const lens=mat(0x760108,.134,.32,.23),led=mat(0xff0010,.21,.1,5.8),light=mat(0xfff7e9,.17,.18,4.85)
const mix=(a,b,u)=>a+(b-a)*u,clamp=x=>Math.min(1,Math.max(x,0))
const curve=x=>clamp(x)**2*(3-2*clamp(x))
const arch=z=>Math.abs(Math.abs(z)-1.39)
const bulge=z=>Math.exp(-((arch(z)/.571)**2))
function width(z){return .946+(.096+.036*curve(z))*bulge(z)-.112*curve((Math.abs(z)-1.76)/.58)-.036*curve((z-1.53)/.67)}
function belt(z){return .844+.052*bulge(z)-.225*curve((-z-1.37)/1.07)+.02*curve(z-1)}
function deck(x,z){
 const t=Math.abs(x)/width(z),c=curve((-z-.75)/.71),r=curve((z-.6)/1.12)
 return belt(z)+.035*(1-t*t)+.015*curve((t-.58)*10)-.079*curve((t-.815)*5.6)
   -c*(.064*(1-curve((t-.38)*4)))+.012*r*Math.cos(x*4)-.036*curve((z-1.86)/.4)*curve((t-.71)*4)
}
function surface(k,nu,nv,fn,m){
  let last
  for(let j=0;j<=nv;j++){
    const v=j/nv,row=[]
    for(let i=0;i<=nu;i++){
      const u=i/nu,e=.00012
      const p=fn(u,v),du=V(...fn(Math.min(1,u+e),v)).sub(V(...fn(Math.max(0,u-e),v)))
      const dv=V(...fn(u,Math.min(1,v+e))).sub(V(...fn(u,Math.max(0,v-e))))
      const n=du.cross(dv).normalize().toArray()
      row.push([p,n])
      if(i&&j)for(const [pt,normal] of [last[i-1],last[i],row[i],last[i-1],row[i],row[i-1]])k.point(pt,normal,m)
    }
    last=row
  }
}
function strip(k,a,b,c){
  for(let i=1;i<a.length;i++)k.quad(a[i-1],a[i],b[i],b[i-1],c)
}
function piece(k,points,coat){
  const [a,b,c,d]=points
  k.quad(a,b,c,d,coat)
}
export function coupe(){
 const k=new Kit()
 for(const s of [-1,1]){
   const face=(points,m)=>piece(k,points.map(([x,y,z])=>[s*x,y,z]),m)
   const beam=(a,b,w,d,c)=>k.beam([s*a[0],...a.slice(1)],[s*b[0],...b.slice(1)],w,d,c)
   const band=(a,b,m)=>strip(k,a.map(([x,y,z])=>[s*x,y,z]),b.map(([x,y,z])=>[s*x,y,z]),m)
   // Hood, crown line and the rolled tops of the rear quarters.
   surface(k,23,60,(u,v)=>{
     const z=mix(-2.246,2.227,v),x=u*width(z)
     return [x*s,deck(x,z),z]
   },gold)
   // Door skin. Lower profile follows the tyre opening, not a black disc.
   const rows=z=>{
     const g=arch(z),f=bulge(z),w=width(z),y=deck(w,z)
     const lo=g<.414?.355+Math.sqrt(.414**2-g**2):.157
     const y0=Math.min(y-.018,lo),p=clamp((y-.39)/.48)
     const x=w-.046+.054*f-.114*curve((z-1.61)/.44)
     return [[w,y,z],[w+.009,mix(y,y0,.087),z],[w+.002,mix(y,y0,.155),z],
      [x+.021,mix(y,y0,.66),z],[x+.015,mix(y,y0,.745),z],[x+.035,mix(y,y0,.835),z],
      [x+.015-p*.006,y0,z],[.704,y0-.019,z],[.61,.142,z]]
   }
   const slices=[-2.246,-2.16,-2.08,-1.97,-1.87,-1.805,-.975,-.84,-.68,-.5,-.25,0,.18,.41,.64,.82,.975,1.805,1.88,1.99,2.08,2.16,2.227]
   for(const ax of [-1.39,1.39])for(let i=0;i<=36;i++)slices.push(ax+.41399*Math.cos(i*Math.PI/36))
   slices.sort((a,b)=>a-b)
   for(let a=1;a<slices.length;a++){
     const first=rows(slices[a-1]),next=rows(slices[a])
     for(let j=0;j<first.length-1;j++)band(first.slice(j,j+2),next.slice(j,j+2),[gold,gold,gold,edge,gold,edge,dark,black][j])
   }
   for(const z of [-1.39,1.39]){
     surface(k,6,36,(u,v)=>{
       const a=v*Math.PI,d=.393+u*.035,t=z+Math.cos(a)*d
       return [s*(width(t)+.012+Math.sin(u*Math.PI)*.015-.049*curve((t-1.585)/.18)),.355+Math.sin(a)*d,t]
     },gold)
     surface(k,2,32,(u,v)=>{
       const a=v*Math.PI,t=z+.396*Math.cos(a)
       return [s*mix(width(t)+.012,.655,u),.355+Math.sin(a)*.396,t]
     },tire)
   }
   k.box(s*.866,.155,.012,.155,.091,2.02,shell)
   k.box(s*.945,.194,.014,.021,.025,1.898,edge)
   // Shut lines, intake and flush pull.
   for(const z of [-.838,.61]){
     let prev
     for(const [x,y,t] of rows(z).slice(0,7)){
       const q=[x+.003,y,t]
       if(prev)beam(prev,q,.006,.006,dark)
       prev=q
     }
   }
   k.box(.964*s,.704,.393,.019,.037,.211,edge)
   k.box(.974*s,.704,.393,.009,.021,.184,gloss)
   face([[.99,.7,-.922],[.981,.688,-.842],[.947,.292,-.865],[.96,.271,-.899]],black)
   for(let i=0;i<6;i++){
     const z=1.148+i*.081,x=.811+.022*i/5
     face([[x-.072,deck(x-.072,z)+.005,z],[x+.073,deck(x+.073,z)+.006,z],
       [x+.07,deck(x+.07,z+.046)+.004,z+.046],[x-.075,deck(x-.075,z+.046)+.004,z+.046]],gloss)
     beam([x-.076,deck(x-.076,z)+.009,z],[x+.071,deck(x+.071,z)+.008,z],.012,.011,edge)
   }
   // One continuous curved fastback with rubber gaskets outlining each pane.
   const cabin=[[-1.043,.883,.773],[-.294,1.196,.672],[-.125,1.246,.647],[.575,1.274,.644],[.801,1.249,.65],[1.894,.925,.69]]
   function pane(i,u,v){
     const a=cabin[i],b=cabin[i+1],z=mix(a[0],b[0],v),w=mix(a[2],b[2],v)
     const y=mix(a[1],b[1],v)-(i===4?.061:.043)*u*u+Math.sin(v*Math.PI)*(.008+i*.002)
     return [s*u*w,y,z]
   }
   for(let i=0;i<5;i++){
     const window=i===0||i===4,ratio=i===4?.795:.888
     if(window){
       surface(k,15,12,(u,v)=>pane(i,u*ratio,v),glass)
       surface(k,2,10,(u,v)=>pane(i,ratio+.012*u,v),gloss)
       surface(k,4,10,(u,v)=>pane(i,mix(ratio+.012,1,u),v),gold)
     } else surface(k,18,5,(u,v)=>pane(i,u,v),gold)
     const side=(u,v)=>{
       const [x,y,z]=pane(i,1,v)
       const w=.825-.064*curve((z-.91)/.87)
       return [s*mix(w,s*x,u),mix(deck(w,z)-.042,y,u),z]
     }
     const b=i===4?.18:1
     if(i===4)surface(k,7,9,(u,v)=>side(u,b+(1-b)*v),gold)
     surface(k,6,7,(u,v)=>side(u,b*v),glass)
     surface(k,1,7,(u,v)=>side(.966+u*.034,b*v),shell)
   }
   beam([.817,.851,-1.016],[.675,1.156,-.296],.046,.045,gold)
   beam([.84,.865,.375],[.642,1.224,.382],.05,.071,gloss)
   beam([.822,.875,1.084],[.651,1.206,.834],.032,.153,gold)
   beam([.801,.858,-.66],[1.066,.939,-.684],.062,.062,shell)
   const pod=new T.SphereGeometry(1,20,10)
   k.solid(pod,[1.043*s,.962,-.698],[.126,.062,.088],gold)
   k.solid(pod,[1.048*s,.959,-.657],[.109,.051,.059],gloss)
   // Tail assembly: an inset black trapezoid, a six-sided bumper, then two thin red blades per side.
   const L=2.227,W=width(L)
   const crown=Array.from({length:17},(_,i)=>[W*i/16,deck(W*i/16,L),L])
   const upper=crown.map(([x])=>[.747*x/W,.827-.009*(x/W)**4,2.272-.022*(x/W)**2])
   const lower=upper.map(([x])=>[x*1.078,.562+.01*x,2.278-.016*x*x])
   const shoulder=lower.map(([x])=>[.778*x/.805,.481+.023*curve((x-.59)*4),2.318-.07*(x/.808)**3])
   const trim=lower.map(([x])=>[x*.876,.393-.162*curve((x-.526)*4.25)-.054*(1-curve((x-.142)*14)),2.289-.065*(x/.808)**2])
   band(crown,upper,gold)
   band(upper,lower,gloss);band(lower,shoulder,gold);band(shoulder,trim,edge)
   band(trim,trim.map(([x])=>[x,.154,2.233]),shell)
   const side=rows(L)
   band([upper.at(-1),lower.at(-1),shoulder.at(-1),trim.at(-1)], [side[0],side[2],side[3],side[6]],gold)
   for(let i=0;i<2;i++){
     const y=.755-i*.076,x=.31+.038*i
     for(const [w,h,d,m] of [[.028,.033,2.282,shell],[.018,.024,2.285,lens],[0,.011,2.289,led]]){
       const end=.71+i*.011
       face([[x-w,y+h,d],[end+w,y+h,d-.009],[end+w+.01,y-h,d-.009],[x+.027-w,y-h,d]],m)
     }
   }
   k.box(s*.329,.931,2.116,.66,.048,.161,gloss,[-.085,0,0])
   k.box(s*.329,.953,2.18,.661,.012,.028,shell)
   face([[.651,.953,2.194],[.715,.928,2.134],[.675,.897,2.052],[.65,.898,2.105]],gloss)
   for(const x of [.195,.388,.59])k.box(x*s,.262,2.231,.017,.231,.165,lipColor,[.29,0,0])
   beam([.196,.349,2.304],[.637,.354,2.299],.015,.02,lipColor)
   beam([.644,.354,2.298],[.739,.196,2.251],.021,.023,lipColor)
   // Front clips under the hood. Panel relief follows the headlamp taper.
   const front=Array.from({length:18},(_,i)=>{const x=width(-2.246)*i/17;return [x,deck(x,-2.246),-2.246]})
   const seam=front.map(([x])=>[x,.432+.051*x,-2.26+.025*x*x])
   band(front,seam,gold)
   band(seam,seam.map(([x])=>[x*.948,.166,-2.224]),shell)
   face([[.345,.563,-2.271],[.827,.654,-2.272],[.795,.479,-2.272],[.423,.452,-2.276]],gloss)
   for(let i=0;i<2;i++){
     const y=.545-.049*i
     face([[.41+.035*i,y,-2.277],[.791,y+.067-i*.026,-2.277],[.781,y+.051-i*.026,-2.277],[.438+.035*i,y-.017,-2.277]],light)
   }
   beam([.46,.449,-2.273],[.618,.186,-2.271],.071,.067,gold)
   beam([.837,.478,-2.225],[.81,.19,-2.22],.102,.092,gold)
   k.box(s*.454,.145,-2.249,.909,.045,.135,shell)
 }
 k.box(0,.251,0,1.414,.194,4.29,black)
 for(const z of [-1.39,1.39])k.box(0,.376,z,1.87,.126,.152,black)
 for(let j=0;j<5;j++)k.box(0,.215+.042*j,-2.267,1.54,.009,.026,lipColor)
 for(let j=-7;j<=7;j++)k.box(.102*j,.292,-2.264,.009,.19,.018,shell)
 for(const x of [-.028,.028])k.box(x,.736,2.284,.041,.01,.008,badge)
 for(const x of [-.045,-.011,.036])k.box(x,.707,2.284,.009,.064,.008,badge,[0,0,x>0?-.32:0])
 k.box(-.028,.679,2.284,.038,.009,.008,badge)
 return k.geometry()
}
const lipColor=mat(0x383939,.35,.53),badge=mat(0xdfdcd7,.35,.25,.31)
