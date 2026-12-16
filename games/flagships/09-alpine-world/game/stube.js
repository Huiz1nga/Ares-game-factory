// Arolla dining room. Local metres from finished floor, chalet +Z faces snow.
// All parts are assembled once. A single draw is shared across the two lights,
// window irradiance, kiln glaze, brass, wool and the satin timber finish.
import * as T from './three.module.min.js'
const {sin,cos,PI,abs,pow,max,min}=Math, tau=PI*2
const TIMBER=0,OILED=1,BRASS=2,GLAZE=3,WOOL=4,RUG=5,LIGHT=6,SHADE=7,PRINT=8,LEAF=10,BOOK=11,DRAPE=12
const beam=0x694434,oak=0xaa7351,walnut=0x644133,bronze=0xad8044,brass=0xd7a153,iron=0x302624,
 hot=0xffbd6b,ruby=0x772828,ivory=0xeedec4
const vector=(...p)=>new T.Vector3(...p)
export function diningRoom({group,grain,shade},x,y,z,yaw){
 const xyz=[],tint=[],tex=[],tag=[],indices=[],normals=[],fine=[]
 let detail=false
 let seed=504
 function random(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
 const q=new T.Quaternion(),e=new T.Euler(),world=new T.Matrix4(),normal=new T.Matrix3()
 const pos=vector(),nrm=vector(),col=new T.Color()
 function piece(g,x,y,z,c,k=TIMBER,rx=0,ry=0,rz=0,mul=1,w=1,h=1,d=1){
   const offset=xyz.length/3,attrib=g.attributes,p=attrib.position,uv=attrib.uv
   world.compose(pos.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),nrm.set(w,h,d))
   normal.getNormalMatrix(world)
   col.setHex(c).multiplyScalar(mul)
   const shift=random()*3,shiftY=random()*3
   for(let i=0;i<p.count;i++){
     pos.fromBufferAttribute(p,i).applyMatrix4(world)
     nrm.fromBufferAttribute(attrib.normal,i).applyNormalMatrix(normal)
     xyz.push(pos.x,pos.y,pos.z);normals.push(nrm.x,nrm.y,nrm.z)
     tint.push(col.r,col.g,col.b)
     if(k===TIMBER||k===OILED){
       const a=p.getX(i)*w,b=p.getY(i)*h,f=p.getZ(i)*d
       if(h>w&&h>d)tex.push(b*.68+shift,(a+f)*1.85+shiftY)
       else if(d>w)tex.push(f*.71+shift,(b+a)*1.77+shiftY)
       else tex.push(a*.69+shift,(b+f)*1.81+shiftY)
     }else tex.push(uv?.getX(i)||0,uv?.getY(i)||0)
     tag.push(k)
   }
   const list=detail?fine:indices
   if(g.index)for(const i of g.index.array)list.push(i+offset)
   else for(let i=0;i<p.count;i++)list.push(i+offset)
 }
 const box=new T.BoxGeometry()
 const board=(a,b,f,w,h,d,c=oak,k=TIMBER,rx=0,ry=0,rz=0,m=1)=>piece(box,a,b,f,c,k,rx,ry,rz,m,w,h,d)
 function grid(nx,ny,fn){
   const p=[],uv=[],i=[]
   for(let j=0;j<=ny;j++)for(let l=0;l<=nx;l++){
     p.push(...fn(l/nx,j/ny));uv.push(l/nx,j/ny)
     if(j&&l){
       const a=j*(nx+1)+l
       i.push(a-nx-2,a-nx-1,a,a-nx-2,a,a-1)
     }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(i);g.computeVertexNormals()
   return g
 }
 function turn(a,b,f,profile,c,k=OILED,seg=18,rx=0,ry=0,rz=0,m=1){
   const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),seg)
   piece(g,a,b,f,c,k,rx,ry,rz,m);g.dispose()
 }
 function rod(from,to,r,c,k=BRASS,r2=r,seg=7){
   const delta=vector(...to).sub(vector(...from)),length=delta.length(),mid=vector(...from).addScaledVector(delta,.5)
   const g=new T.CylinderGeometry(r2,r,length,seg)
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vector(0,1,0),delta.normalize()))
   piece(g,mid.x,mid.y,mid.z,c,k);g.dispose()
 }
 function pipe(path,r,c,k=BRASS,steps=12,sides=6){
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>vector(...p))),steps,r,sides)
   piece(g,0,0,0,c,k);g.dispose()
 }
 const globe=new T.SphereGeometry(1,10,6),bead=new T.SphereGeometry(1,6,4)
 function ball(a,b,f,w,h,d,c,k=GLAZE,m=1,rx=0,ry=0,rz=0){
   piece(w<.036?bead:globe,a,b,f,c,k,rx,ry,rz,m,w,h,d)
 }
 function rim(a,b,f,r,t,c,k=BRASS,seg=28){
   const g=new T.TorusGeometry(r,t,5,seg)
   piece(g,a,b,f,c,k,PI*.5);g.dispose()
 }
 // Mill eased corners into the boards. A perimeter with two radii and a
 // quarter-round fillet at each edge preserves a wide flat polished face.
 function eased(a,b,f,w,h,d,corner,bevel,c,k=OILED,ry=0,rx=0,rz=0){
   const seg=corner>.015?4:2,N=4*(seg+1),v=[],idx=[]
   const rings=[[bevel,-h/2],[.25*bevel,-h/2+bevel*.293],[0,-h/2+bevel],[0,h/2-bevel],[.25*bevel,h/2-bevel*.293],[bevel,h/2]]
   for(let j=0;j<rings.length;j++){
     const [inset,y]=rings[j]
     for(let s=0;s<4;s++)for(let i=0;i<=seg;i++){
       const t=.5*PI*(s+i/seg),r=corner-inset
       v.push((s===0||s===3?1:-1)*(w/2-corner)+r*cos(t),y,(s<2?1:-1)*(d/2-corner)+r*sin(t))
       if(j){
         const k=s*(seg+1)+i,p=(j-1)*N+k,q=(j-1)*N+(k+1)%N
         idx.push(p,p+N,q,q,p+N,q+N)
       }
     }
   }
   for(let i=1;i<N-1;i++)idx.push(0,i,i+1,5*N,5*N+i+1,5*N+i)
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals()
   for(const j of [0,5])for(let i=0;i<N;i++)g.attributes.normal.setXYZ(j*N+i,0,j===0?-1:1,0)
   piece(g,a,b,f,c,k,rx,ry,rz);g.dispose()
 }
 // Raised, seam-pinched wool with shallow wrinkles at the buttons.
 function cushion(a,b,f,w,h,d,c,ry=0,rx=0,rz=0){
   const sp=(x,p)=>Math.sign(x)*pow(abs(x),p)
   const g=grid(26,12,(u,v)=>{
     const t=(v-.5)*PI,X=sp(sin(tau*u),.43)*sp(cos(t),.45),Z=sp(cos(tau*u),.43)*sp(cos(t),.45)
     const pin=.027*cos(4*PI*v)+.019*sin(u*35)*sin(v*11)*cos(t)
     const Y=sp(sin(t),.58)*(1.013-.115*X**2*Z**2+pin-.041*cos(X*7)*cos(Z*6))
     return [w*.5*X,h*.5*Y,d*.5*Z]
   })
   piece(g,a,b,f,c,WOOL,rx,ry,rz);g.dispose()
 }
 // Larch boards. The planks actually turn the corner and join the ceiling.
 board(2.05,1.17,.545,4.11,2.4,.13,0x38211a)
 board(4.087,1.19,1.986,.119,2.49,2.87,0x422c20)
 board(2.06,-.062,1.988,4.163,.114,2.975,0x553a2c)
 board(2.1,2.446,1.97,4.21,.138,2.967,0x43291f)
 for(let j=0;j<12;j++){
   const h=.102+j*.203
   board(2.04,h,.64,4.118,.199,.062,j<4?0x845239:0xb47d55,TIMBER,0,0,0,.77+random()*.45)
   board(3.99,h,2.024,.072,.199,2.847,j<4?walnut:0x996b4d,TIMBER,0,0,0,.8+random()*.31)
   board(2.075,2.344,.685+j*.243,4.18,.06,.24,0xa26a4a,TIMBER,0,0,0,.73+random()*.45)
   board(2.05,-.021,.67+j*.247,4.21,.042,.244,0x896450,TIMBER,0,0,0,.73+random()*.44)
 }
 for(const [h,H] of [[.077,.153],[.798,.079],[.853,.034],[2.188,.123]]){
   board(2.06,h,.702,4.18,H,.093,walnut,OILED)
   board(3.919,h,2.021,.097,H,2.94,walnut,OILED)
 }
 for(const a of [.23,2.454,3.813]){
   eased(a,1.147,.761,.136,2.307,.138,.014,.008,beam)
   board(a,2.224,1.97,.172,.188,2.84,beam)
 }
 // Mountain print in a stepped walnut and brass frame.
 const ax=1.335,by=1.504
 board(ax,by,.694,1.36,.879,.072,walnut)
 board(ax,by,.738,1.297,.815,.029,0xdbd2b7,BOOK)
 board(ax,by,.755,1.116,.651,.006,0xffffff,PRINT)
 for(const s of [-1,1]){
   board(ax+s*.657,by,.755,.047,.868,.067,beam,OILED)
   board(ax,by+s*.414,.755,1.351,.045,.067,beam,OILED)
   board(ax+s*.625,by,.773,.012,.808,.013,bronze,BRASS)
   board(ax,by+s*.388,.773,1.258,.013,.012,bronze,BRASS)
 }
 // Fixed window seat with a wool pad and loose cushions.
 board(1.341,.187,1.015,1.962,.37,.658,0x694230,OILED)
 eased(1.34,.371,1.037,2.011,.066,.733,.041,.012,oak)
 cushion(1.331,.446,1.044,1.914,.129,.686,0x6f826f)
 for(const [a,w,c,r] of [[.781,.497,0x8e3c34,.12],[1.117,.441,0xd7a15a,-.194],[1.89,.56,0x325252,.126]])cushion(a,.707,1.04,w,.536,.237,c,.12,-.27,r)
 // Sideboard and library.
 const cx=3.128
 board(cx,1.008,.742,1.156,1.97,.107,0x3f2921)
 for(const s of [-1,1]){
   board(cx+s*.556,1.008,.934,.067,1.979,.452,walnut)
   board(cx+s*.556,1.008,1.162,.081,1.97,.027,oak)
   board(cx+s*.257,.336,.947,.511,.625,.435,beam)
   board(cx+s*.257,.349,1.171,.489,.56,.031,0x865636,OILED)
   board(cx+s*.257,.349,1.188,.414,.486,.014,walnut,OILED)
   board(cx+s*.257,.349,1.197,.381,.45,.012,0x996645,OILED)
   ball(cx+s*.074,.351,1.219,.021,.021,.021,bronze,BRASS)
 }
 for(let i=0;i<5;i++){
   const h=.681+i*.327
   board(cx,h,.967,1.17,.041,.465,oak,OILED)
   if(i===4)break
   let a=cx-.503
   const c=[0x934736,0x2d5957,0xcc934d,0xbd6748,0x545444,0xd5c09e,0x444252]
   for(let j=0;j<10;j++){
     const w=.035+.043*random(),ht=.145+.112*random(),f=1.045+random()*.039
     if(a+w>cx+.145)break
     const ink=c[Math.floor(random()*c.length)]
     board(a+w*.5,h+.022+ht*.5,f,w,ht,.174,ink,BOOK)
     board(a+w*.5,h+.022+ht*.78,f+.09,w*.94,.006,.009,brass,BRASS)
     if(j%2)board(a+w*.5,h+.022+ht*.72,f+.09,w*.94,.004,.009,brass,BRASS)
     a+=w+.005
   }
   if(i===2){
     turn(cx+.33,h+.021,1.039,[[.054,0],[.081,.044],[.084,.081],[.041,.152],[.031,.187],[.034,.199],[.027,.199]],0x8e9e8f,GLAZE)
   }else for(let j=0;j<3;j++){
      const a=cx+.321+random()*.039
      board(a,h+.046+j*.055,1.038,.243,.044,.193,ivory,BOOK)
      for(let s of [-1,1])board(a,h+.046+j*.055+s*.0215,1.038,.253,.006,.214,c[(i+j+1)%c.length],BOOK)
   }
 }
 eased(cx,2.005,.965,1.281,.085,.535,.027,.015,0x8f5c3a)
 board(cx,2.062,.968,1.302,.034,.557,walnut)

 // Turned-leg trestle table. Runner follows its edge onto the apron.
 const tx=1.755,tz=2.256,top=.821
 for(const i of [-1,1]){
   for(const j of [-1,1]){
     turn(tx+i*.706,0,tz+j*.322,[[.035,0],[.044,.037],[.028,.063],[.049,.123],[.037,.186],[.041,.202],[.036,.211],[.044,.481],[.061,.521],[.036,.589],[.057,.628],[.057,.765]],walnut,OILED,10)
   }
   board(tx+i*.703,.68,tz,.086,.153,.652,walnut)
   board(tx,.68,tz+i*.321,1.405,.155,.087,0x835031)
 }
 eased(tx,.751,tz,1.76,.054,.862,.055,.014,0x7a492e)
 eased(tx,.792,tz,1.829,.058,.933,.074,.013,0xad7754)
 const cloth=grid(16,30,(u,v)=>{
   const l=v*1.585-.7925,drip=max(0,abs(l)-.445),c=min(1,drip/.043)
   const zz=.445+.027*sin(1.571*c)+.016*drip*sin(u*29)+.045*drip
   return [tx+(u-.5)*.417,top+.005+.0012*cos(u*15)-.026*(1-cos(1.571*c))-max(0,drip-.043)+.021*drip*sin(u*24+v*11),tz+Math.sign(l)*(drip?zz:abs(l))]
 })
 piece(cloth,0,0,0,ruby,RUG);cloth.dispose()
 for(const j of [-1,1])for(let i=0;i<20;i++){
   const a=tx-.189+i*.02
   rod([a,.495+.005*sin(i*1.49),tz+j*(.488+.0055*sin((i*.02+.02)*69.54))],[a+.007*sin(i),.446+.029*random(),tz+j*.491],.0039,i%2?ivory:ruby,WOOL,.006,4)
 }
 // Curved bentwood chairs, mortised stretchers and upholstered seats.
 for(const s of [-1,1]){
   const x=tx+s*1.006,z=tz+(s===1?.382:-.407)
   for(const j of [-1,1]){
     for(const l of [-1,1])rod([x+l*.207,.002,z+j*.188],[x+l*.165,.424,z+j*.155],.019,walnut,OILED,.029)
     rod([x-.188,.194,z+j*.166],[x+.188,.194,z+j*.166],.012,walnut,OILED)
   }
   eased(x,.422,z,.476,.078,.479,.081,.021,beam)
   cushion(x,.491,z,.465,.101,.461,s>0?0x3e6463:0xb44634)
   pipe([[x+s*.187,.391,z-.187],[x+s*.218,.698,z-.219],[x+s*.284,1.03,z-.201],[x+s*.301,1.117,z],[x+s*.284,1.03,z+.201],[x+s*.218,.698,z+.219],[x+s*.187,.391,z+.187]],.027,0x704532,OILED,34,9)
   for(let j=-2;j<=2;j++){
     const a=x+s*.238,f=z+j*.066
     pipe([[a-s*.057,.442,f],[a-s*.031,.705,f+j*.009],[a+s*.035,.934,f+j*.011],[a+s*(.061-abs(j)*.003),1.118-j*j*.011,f+j*.009]],.012,0x965d3d,OILED,8,6)
   }
   eased(x+s*.239,.736,z,.047,.078,.436,.014,.01,0x805039,0,0,-s*.182)
 }
 // Linen pendant, spun copper cap, braided cord and opal bulb.
 const lx=1.796,ly=1.801,lz=2.276
 rod([lx,ly+.118,lz],[lx,2.324,lz],.009,iron)
 turn(lx,2.26,lz,[[0,0],[.045,0],[.049,.029],[.088,.031],[.096,.063]],bronze,BRASS)
 turn(lx,ly,lz,[[.057,.098],[.066,.131],[.034,.169],[.03,.211],[.011,.222]],bronze,BRASS)
 const shadeG=grid(120,2,(u,v)=>{
   const r=.276-.152*v+.004*cos(u*60*PI)
   return [r*sin(tau*u),v*.282-.154,r*cos(tau*u)]
 })
 piece(shadeG,lx,ly,lz,0xffbe70,SHADE,0,0,0,2.92);shadeG.dispose()
 rim(lx,ly-.154,lz,.276,.006,bronze);rim(lx,ly+.128,lz,.124,.005,bronze)
 turn(lx,ly-.16,lz,[[0,-.031],[.137,-.021],[.238,0],[.252,.022]],0xffdf99,LIGHT,30,0,0,0,6.8)
 // Brass reading lamp on a small cabinet.
 const ax2=3.416,az2=1.864
 board(ax2,.369,az2,.605,.741,.49,0x604432,OILED)
 eased(ax2,.755,az2,.656,.071,.549,.038,.011,oak)
 turn(ax2,.791,az2,[[.106,0],[.113,.022],[.076,.048],[.025,.057],[.013,.423],[.038,.431],[.041,.47]],bronze,BRASS)
 turn(ax2,1.321,az2,[[.204,-.104],[.118,.101]],0xffc46e,SHADE,38,0,0,0,3.86)
 rim(ax2,1.217,az2,.204,.005,bronze)
 ball(ax2,1.229,az2,.102,.051,.102,hot,LIGHT,6)
 // Hand-thrown double-walled mugs with dark chocolate, handles and gold line.
 for(const j of [0,1]){
   const x=tx+(j?.231:-.514),z=tz+(j?-.162:.103),y=top+.0005
   const tone=j?0xdbdace:0x285968
   turn(x,y,z,[[0,0],[.059,0],[.101,.009],[.112,.018],[.113,.022],[.104,.023],[.063,.011],[0,.011]],tone,GLAZE,32)
   rim(x,y+.021,z,.109,.002,brass,BRASS)
   turn(x,y+.011,z,[[.001,0],[.048,0],[.053,.006],[.057,.019],[.065,.111],[.065,.128],[.063,.132],[.06,.132],[.059,.125],[.055,.108],[.048,.018],[0,.009]],tone,GLAZE,32)
   rim(x,y+.138,z,.0647,.002,brass,BRASS)
   rim(x,y+.048,z,.059,.0017,ivory,GLAZE)
   turn(x,y+.131,z,[[0,-.006],[.059,-.006],[.058,0],[0,0]],0x4a2917,GLAZE,24)
   const r=j?1:-1
   pipe([[x+r*.056,y+.118,z],[x+r*.094,y+.121,z],[x+r*.103,y+.09,z],[x+r*.087,y+.06,z],[x+r*.051,y+.043,z]],.008,tone,GLAZE,16,8)
   detail=true
   for(let i=0;i<3;i++)ball(x+.028*cos(i*3.87),y+.131,z+.024*sin(i*3.87),.013,.011,.013,0xf9e0b0,BOOK)
   const golden=0xdab56c
   rod([x-.076,y+.015,z+.054],[x+.113,y+.022,z+.101],.0032,golden,BRASS,.005)
   ball(x-.074,y+.018,z+.054,.024,.004,.014,golden,BRASS,1,0,-.277)
   detail=false
 }
 // Evergreen boughs, berries and a hammered brass candleholder.
 const px=tx+.567,pz=tz+.115
 turn(px,top,pz,[[.06,0],[.081,.012],[.095,.08],[.08,.161],[.04,.204],[.039,.225],[.044,.231],[.038,.231]],0x708b72,GLAZE,24)
 rim(px,top+.222,pz,.041,.003,bronze)
 for(let i=0;i<11;i++){
   detail=i>4
   const t=i*2.4,dx=sin(t),dz=cos(t),x=px+dx*(.087+i*.009),y=top+.566-.016*i,z=pz+dz*(.078+i*.009)
   rod([px,top+.175,pz],[x,y,z],.0045,0x3d3922,TIMBER,.002,4)
   for(let j=0;j<6;j++){
     const k=.931-j*.066,a=x*k+px*(1-k),b=y*k+(top+.175)*(1-k),f=z*k+pz*(1-k),side=j%2?1:-1
     ball(a+.027*dz*side,b,f-.027*dx*side,.013,.008,.057,j%2?0x1e5335:0x507333,LEAF,1,-.424,t+side*1.035)
   }
   if(i%2===0)for(let j=0;j<4;j++)ball(x+.019*cos(j*1.61),y+.014*sin(j*2.244),z+.018*sin(j*1.61),.012,.013,.012,ruby,GLAZE)
 }
 detail=false
 for(const [x,z,h] of [[1.712,2.147,.152],[1.839,2.341,.087]]){
   const y=top+.007
   turn(x,y,z,[[.056,0],[.059,.019],[.048,.029],[.043,.053],[.044,.07],[.04,.069]],brass,BRASS,18)
   turn(x,y+.055,z,[[.034,0],[.036,h],[0,h]],0xffe9bb,BOOK,18)
   ball(x,y+h+.084,z,.012,.036,.011,hot,LIGHT,8)
 }
  // On the return wall a pendulum clock is backlit by the side lamp.
 {
   const az=2.262,ah=1.727
   board(3.872,ah-.026,az,.158,.479,.385,walnut,OILED)
   board(3.799,ah-.008,az,.052,.398,.439,0x71442c,OILED)
   board(3.761,ah-.223,az,.187,.038,.487,bronze,OILED)
   board(3.761,ah-.259,az,.161,.038,.426,walnut,OILED)
   for(let j of [-1,1]){
     board(3.84,ah+.247,az+j*.134,.351,.059,.334,beam,OILED,j*.498)
     board(3.831,ah+.279,az+j*.134,.366,.018,.345,0x875235,OILED,j*.498)
     rod([3.756,ah-.25,az+j*.132],[3.756,ah-.55+j*.069,az+j*.132],.002,brass)
     turn(3.756,ah-.635+j*.069,az+j*.132,[[.003,0],[.022,.029],[.025,.081],[.012,.121],[.004,.133]],bronze,BRASS,10)
   }
   rod([3.77,ah-.218,az],[3.77,ah-.672,az],.009,bronze)
   turn(3.75,ah-.614,az,[[0,-.019],[.054,-.016],[.071,0],[.053,.018],[0,.021]],brass,BRASS,24,0,0,PI*.5)
   turn(3.762,ah,az,[[0,0],[.158,0],[.169,.008],[.165,.031],[.144,.038],[.14,.018]],bronze,BRASS,38,0,0,PI*.5)
   turn(3.738,ah,az,[[0,0],[.142,0],[.142,.003],[0,.003]],0xe9d7b1,BOOK,38,0,0,PI*.5)
   detail=true
   for(let j=0;j<12;j++){
     const t=j*PI/6
     board(3.732,ah+.116*cos(t),az+.116*sin(t),.003,j%3?.019:.031,.008,iron,OILED,t)
   }
   rod([3.728,ah,az],[3.728,ah+.049,az-.056],.007,iron,BRASS,.004)
   rod([3.726,ah,az],[3.726,ah+.055,az+.094],.006,iron,BRASS,.001)
   ball(3.716,ah,az,.012,.013,.013,brass,BRASS)
 }
 detail=false
 // Pleated lining and a two-strand cord. Opposite faces share the same folds.
 for(const room of [1,-1])for(const s of [-1,1]){
   const x=room*1.819+s*1.345,z=3.256
   const pleat=grid(38,13,(u,v)=>{
      const phase=8.3*PI*u+.93*sin(3.4*v+u)+.6*s
      const fold=cos(phase)+.229*cos(phase*2.03+.58)
      const pinch=1.-.611*pow(max(0.,sin(PI*v+.094)),2.)
      const wide=.531*pinch+.044*sin(PI*v)
      return [x-s*u*wide,.577+v*1.758+.016*cos(phase+.21)*pow(1.-v,3),z+.055*pinch*fold-.039*cos(3.14*v+.431)]
   })
   piece(pleat,0,0,0,0xffddab,DRAPE);pleat.dispose()
   detail=true
   for(let j of [-1,1])pipe([[x+.034*s,1.373+j*.009,z],[x-.089*s,1.334+j*.009,z-.073],[x-.214*s,1.312+j*.009,z-.057],[x-.264*s,1.347+j*.009,z],[x-.226*s,1.355+j*.009,z+.048],[x-.081*s,1.368+j*.009,z+.063],[x+.033*s,1.389+j*.009,z+.041]],.008,0x9c5831,WOOL,22)
   for(let j=0;j<2;j++){
     const h=1.181+j*.073,dx=x-s*(.232-j*.035)
     rod([x-.249*s,1.335,z+.035],[dx,h,z+.065],.0049,0xb48344,WOOL)
     ball(dx,h,z+.065,.02,.021,.02,bronze,BRASS)
     turn(dx,h-.107,z+.065,[[.024,0],[.019,.058],[.014,.081],[.019,.092]],0xca9844,WOOL)
   }
   detail=false
 }

 // Join all materials. Every rigid and soft furnishing keeps its own UVs.
 const mesh=new T.BufferGeometry()
 for(const [key,data,size] of [['position',xyz,3],['color',tint,3],['normal',normals,3],['uv',tex,2],['finish',tag,1]]){
   mesh.setAttribute(key,new T.Float32BufferAttribute(data,size))
 }
 mesh.setIndex(indices.concat(fine));mesh.computeBoundingSphere()
 const material=roomFinish(grain,shade)
 const model=new T.Mesh(mesh,material)
 model.position.set(x,y,z);model.rotation.y=yaw;model.name='Seven Pass / Arolla stube'
 const full=mesh.index.count,reduced=indices.length,eye=new T.Vector3()
 // Only render the extra stems, tassels and hands when inspecting the facade.
 model.onBeforeRender=(renderer,scene,camera)=>{
   eye.copy(mesh.boundingSphere.center).applyMatrix4(model.matrixWorld)
   mesh.setDrawRange(0,eye.distanceToSquared(camera.position)<196?full:reduced)
 }
 group.add(model)
 box.dispose();globe.dispose();bead.dispose()
}

function roomFinish(grain,shade){
 const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
 m.onBeforeCompile=s=>{
   s.uniforms.larch={value:grain}
   s.uniforms.lampTint={value:shade}
   const io='varying vec3 siteP;varying vec3 siteN;varying vec3 siteV;varying vec2 stubeUV;varying float surf;\n'
   s.vertexShader=io+'attribute float finish;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    siteP=position;siteN=normal;stubeUV=uv;surf=finish;
    siteV=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix)-position;`)
   s.fragmentShader=io+roomShading+'\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight=stube(outgoingLight);
    #include <opaque_fragment>`)
 }
 return m
}
const roomShading=`
uniform sampler2D larch;
uniform vec3 lampTint;
float keyShadow(vec3 p,vec3 lamp,vec2 centre,float radius,float height){
  vec2 L=lamp.xz-centre;
  vec2 P=p.xz-centre;
  vec2 dir=L-P;
  float t=clamp(-dot(P,dir)/(.0001+dot(dir,dir)),0.,clamp((height+.82-p.y)/max(.001,lamp.y-p.y),0.,1.));
  float occ=1.-smoothstep(radius*.59,radius*1.4+.164*t,length(P+t*dir));
  float lift=exp(-max(0.,length(P)-radius)*32.);
  return (1.-.74*occ)*(1.-.699*lift);
}
float geo(vec2 q,vec2 w){return length(max(abs(q)-w,0.));}
vec3 alpenglow(vec2 uv){
  vec2 st=uv;
  vec3 paint=mix(vec3(.89,.621,.354),vec3(.189,.321,.476),smoothstep(.42,1.,uv.y));
  float sun=1.-smoothstep(.064,.071,length((st-vec2(.328,.739))*vec2(1.72,1.)));
  paint=mix(paint,vec3(1.,.843,.55),sun);
  float n=texture2D(larch,st*vec2(.94,.73)).g;
  for(int j=0;j<4;j++){
    float v=float(j);
    float x=st.x+.639*v;
    float crest=.574-.096*v+.114*sin(14.1*x)+.076*sin(27.31*x+.15)+.037*sin(51.*x)+.025*sin(126.*x)+n*.087;
    float snow=smoothstep(.56-.004*v,.604-.004*v,st.y+.121*n+.056*sin(st.x*39.+st.y*11.));
    vec3 color=mix(vec3(.186,.284,.347),vec3(.029,.061,.079),v*.317);
    color=mix(color,vec3(.987,.831,.62),snow);
    paint=mix(paint,color,1.-smoothstep(crest-.018,crest+.011,st.y));
  }
  return paint*(.76+.42*n);
}
float finishMask(float i){return 1.-step(.49,abs(i-surf));}
vec3 stube(vec3 base){
 vec3 p=siteP,v=normalize(siteV),N=normalize(siteN)*(gl_FrontFacing?1.:-1.);
 vec2 uv=stubeUV;
 float wood=finishMask(0.)+finishMask(1.),metal=finishMask(2.),glaze=finishMask(3.),cloth=finishMask(4.)+finishMask(5.),lamp=finishMask(6.),shade=finishMask(7.);
 vec4 grain=texture2D(larch,uv);
 vec4 patina=texture2D(larch,uv*vec2(1.516,1.896));
 vec4 noise=texture2D(larch,vec2(p.y*3.6+p.x*2.03,p.z*3.31+p.x*2.54));
 float fiber=grain.r+.5*patina.r+.29*grain.b-.9;
 float mark=clamp(1.-grain.a,0.,1.);
 float hide=.43*noise.g+.51*noise.b;
 float relief=wood*(fiber-mark*.33)+(.38*cloth+.13*metal+.077*glaze)*hide;
 vec3 u=dFdx(p),t=dFdy(p),tx=cross(t,N),ty=cross(N,u);
 float det=dot(tx,u);
 N=normalize((.000000001+abs(det))*N-(dFdx(relief)*tx+dFdy(relief)*ty)*sign(det)*.00121);
 float varnish=finishMask(1.);
 float gloss=clamp(.81-varnish*.38-glaze*.62-metal*.51+.154*fiber*wood+.117*hide-.14*grain.b,.116,.98);
 if(wood>.5){
   base*=max(.21,1.+.85*fiber-.57*mark+.34*(grain.g-.52));
   base+=vec3(.079,.043,.024)*smoothstep(.149,.392,fiber);
 }
 if(surf>7.5&&surf<8.5)base=alpenglow(uv);
 if(surf>4.5&&surf<5.5){
   vec2 h=abs(uv-.5);
   float w=abs(h.x-.415);
   vec2 rpt=abs(fract(vec2(uv.x*3.,uv.y*11.))-.5)*2.;
   float dia=abs(rpt.x+rpt.y-.845);
   float stripe=min(abs(w-.042),abs(w-.016));
   float needle=min(min(stripe*7.,dia),abs(h.y-.416)*7.);
   base=mix(base,vec3(.992,.754,.397),1.-smoothstep(.042,.093,needle));
 }
 if(cloth>.5){
   base*=.58+.83*hide;
   base+=vec3(.098,.061,.042)*pow(max(0.,1.-abs(dot(N,v))),2.);
 }
  if(finishMask(12.)>.5){
   float weave=sin(uv.x*426.)*sin(uv.y*1059.);
   float tie=1.-smoothstep(.963,.991,uv.x);
   float hem=1.-smoothstep(.005,.013,abs(uv.y-.084));
   float through=abs(dot(N,normalize(vec3(p.x>0.?1.795:-1.795,1.654,2.276)-p)));
   float pleat=.49+.543*through+.061*weave+.129*noise.g;
   float visible=smoothstep(3.59,4.223,p.z+siteV.z);
   vec3 side=mix(vec3(.115,.134,.178),vec3(1.438,.879,.473),visible);
   vec3 scatter=vec3(.454,.318,.18)*(.31+.69*through)*(.53+.47*uv.x);
   return base*pleat*(side+scatter)*(1.-.42*hem)*(.68+.32*tie);
 }
 if(cloth>.5&&surf<4.5){
   vec2 wool=p.xy*vec2(81.,86.)+p.z*vec2(18.,13.);
   float stitch=cos(wool.x*6.283)*sin(wool.y*6.283);
   base*=1.+.15*stitch*(1.-smoothstep(.1,.92,length(fwidth(wool))));
   if(p.z<1.255&&p.y>.526&&p.x<2.193){
     vec2 q=abs(fract((p.xy-vec2(.748,.733))*4.46+.5)-.5);
     float a=max(q.x,q.y),b=min(q.x,q.y);
     float motif=min(abs(a-.238)+max(0.,b-.073),abs(.654-a-b));
     float needle=(1.-smoothstep(.012,.039,motif))*smoothstep(.16,.18,a);
     base=mix(base,vec3(.979,.741,.493),needle*.377);
   }
 }
 if(shade>.5){
   float fold=.712+.179*cos(uv.x*188.)+.16*grain.g;
   float hot=1.-.523*smoothstep(.09,.99,uv.y);
   return base*fold*hot+vec3(.451,.178,.061);
 }
 if(lamp>.5)return base*(.73+.319*max(0.,dot(N,v)));
 vec3 bulb=vec3(1.796,1.654,2.276),side=vec3(3.416,1.292,1.864);
 vec3 A=bulb-p,B=side-p;
 float d=dot(A,A),e=dot(B,B);
 vec3 win=vec3(1.713,1.383,3.53)-p;
 vec3 L=normalize(A),W=normalize(win),R=reflect(-v,N);
 float rim=clamp(dot(N,v),.01,1.);
 float fres=(.042+.688*pow(1.-rim,5.))*(.153+wood*.38+varnish*.351+glaze*.76+metal*.298);
 float closeWall=1.-smoothstep(.668,.817,p.z);
 float shelf=1.-smoothstep(.032,.22,geo(p.xy-vec2(3.127,1.011),vec2(.567,1.018)));
 float a=1.-.81*shelf*closeWall;
 a*=1.-.88*exp(-max(0.,geo(p.xy-vec2(1.335,1.504),vec2(.686,.435)))*19.)*(1.-smoothstep(.678,.723,p.z));
 a*=1.-.51*exp(-abs(p.z-.668)*8.)*(1.-closeWall);
 a*=1.-.61*exp(-abs(p.x-3.953)*7.);
 a*=1.-.59*exp(-abs(p.y-2.316)*5.);
 a*=1.-.66*exp(-abs(p.y)*4.);
 float top=1.-smoothstep(.008,.026,abs(p.y-.823));
 float desk=exp(-geo(p.xz-vec2(1.755,2.256),vec2(.831,.393))*6.);
 float shadeDesk=1.-.88*desk*(1.-smoothstep(.689,.748,p.y));
 a*=shadeDesk;
 float contact=keyShadow(p,bulb,vec2(1.241,2.359),.068,.144)*keyShadow(p,bulb,vec2(1.986,2.094),.068,.144)*keyShadow(p,bulb,vec2(2.322,2.371),.099,.404);
 contact*=keyShadow(p,bulb,vec2(1.712,2.147),.044,.201)*keyShadow(p,bulb,vec2(1.839,2.341),.044,.142);
 a*=mix(1.,contact,top*desk);
 if(shelf>.5&&p.z<1.147&&p.y>.687&&p.y<1.972)a*=.36+.64*smoothstep(.861,1.094,p.z);
  // Furniture and the woodwork block one another's bounce paths.
 float wall=1.-smoothstep(.684,.851,p.z);
 float paneled=1.-smoothstep(.05,.225,abs(p.x-3.961));
 float shadowClock=exp(-geo(p.yz-vec2(1.704,2.268),vec2(.247,.199))*9.);
 a*=1.-.785*paneled*shadowClock*smoothstep(3.829,3.934,p.x);
 a*=1.-.642*wall*exp(-abs(p.y-.799)*9.);
 a*=1.-.74*exp(-abs(p.z-1.065)*6.)*exp(-abs(p.y-.443)*16.)*(1.-smoothstep(1.955,2.413,p.x));
 a*=1.-.618*smoothstep(2.141,2.33,p.y)*exp(-abs(p.x-2.451)*10.)*step(2.277,p.y);
 a*=1.-.512*exp(-abs(p.z-.717)*9.)*(1.-smoothstep(.868,1.074,p.y));
 if(p.y<.43){
   for(int j=0;j<2;j++){
     vec2 toe=abs(p.xz-vec2(j==0?.749:2.761,j==0?1.849:2.638))-vec2(.207,.188);
     a*=1.-.86*exp(-(length(toe)+p.y)*16.);
   }
 }
 if(p.y<1.978&&p.y>.632&&p.x>2.548&&p.x<3.719&&p.z<1.163){
   float seam=abs(fract((p.y-.68)/.327+.5)-.5)*.327;
   a*=1.-.73*exp(-seam*22.);
   a*=1.-.61*exp(-abs(abs(p.x-3.128)-.522)*19.);
 }
 if(p.y<.842&&p.y>.793&&p.x<2.732&&p.z>1.684){
    vec2 mark=abs(p.xz-vec2(1.755,2.256));
    a*=1.-.331*exp(-abs(mark.x-.209)*95.);
 }

 a=max(.053,a);float day=1.-clamp((lampTint.r-1.24)*5.55,0.,1.);
 vec3 cold=mix(vec3(.11,.163,.336),vec3(.179,.359,.64),day);
 float window=.275+max(0.,dot(N,W));
 float pane=1./(.295+dot(win,win)*.47);
 vec3 sky=cold*pane*window;
 float spot=.44+.732*smoothstep(-.18,.84,L.y);
 vec3 warm=vec3(1.,.544,.247);
 vec3 bounce=vec3(.132,.087,.054)*(.826+.201*N.y);
 vec3 main=warm*(.117+.92*max(0.,dot(N,L)))*spot*1.763/(.223+d);
 vec3 lamp2=vec3(1.,.551,.228)*(.081+.87*max(0.,dot(N,normalize(B))))*.541/(.092+e);
 vec3 light=bounce+main+lamp2+sky;
 light+=vec3(1.,.462,.122)*(.028/(.024+dot(p-vec3(1.712,1.068,2.147),p-vec3(1.712,1.068,2.147))));
 // Grazing folds retain the cool window edge.
 if(surf>4.5&&surf<5.5)light*=.754;
 float rough=gloss*gloss;
 float hotSpot=pow(max(0.,dot(N,normalize(v+L))),2./rough);
 vec3 reflection=warm*hotSpot*1.34/(.088+d)/(.077+rough);
 reflection+=warm*pow(max(0.,dot(R,normalize(B))),.88/rough)*.96/(.14+e);
 float dPane=(3.501-p.z)/max(.01,R.z);
 vec2 uvPane=p.xy+R.xy*dPane-vec2(1.813,1.413);
 float halo=.018+rough*1.41;
 float rect=geo(uvPane,vec2(1.268,.749));
 float panes=1.-smoothstep(.014,.014+halo,rect);
 vec2 muntin=abs(fract(uvPane/vec2(.662,.748)+.5)-.5);
 panes*=smoothstep(.002,.081,min(muntin.x,muntin.y)+rough*.47);
 reflection+=cold*panes*(3.46-.96*rough)*step(0.,R.z);
 reflection+=vec3(.39,.15,.064)*max(0.,R.y)*.38;
 float diff=(1.-.481*metal);
 vec3 outColor=(base*light*diff+reflection*mix(vec3(fres),base*.716,metal)*(.215+.933*(1.-gloss)))*max(.077,a);
 float outside=smoothstep(3.596,5.041,p.z+siteV.z);
 return outColor*mix(vec3(1.),vec3(2.01,1.351,1.041),outside);
}`

