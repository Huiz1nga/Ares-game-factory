import {facadeProbe} from './lift.js'
import {diningRoom} from './stube.js'
// Seven Pass. Permanent world-space lots. Local +Z = entrance, Y = up.
// Static pieces share solid, interior and glass batches per street block.
import * as T from './three.module.min.js'
import {sites,centre,baseY,terrain} from './src/course.js'
const {PI,sin,cos,abs,min,max}=Math
const ink=0x281b1c,oak=0x794025,honey=0xb46b37,cut=0x945028,
 iron=0x47515b,tin=0x80919c,ice=0xc2d6e7,snow=0xf6f6fa,cream=0xffe4ab
function seed(s){
 return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)
}
function texture(low){
 // Periodic wood/granite tile. R traces early/latewood with ray flecks, G is
 // mica and grain in stone, B is dry fibrous height detail, A is knot mask.
 const n=low?256:512,a=new Uint8Array(n*n*4),rand=seed(691)
 const tile=new Float32Array(128*128)
 for(let i=0;i<tile.length;i++)tile[i]=rand()-.5
 function noise(x,y,f,g=f){
   x*=f;y*=g
   const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
   const a=i&(f-1),b=(i+1)&(f-1),c=(j&(g-1))<<7,d=((j+1)&(g-1))<<7
   return ((1-u)*tile[a+c]+u*tile[b+c])*(1-v)+((1-u)*tile[a+d]+u*tile[b+d])*v
 }
 const clamp=v=>max(0,min(255,Math.round(v)))
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const u=j/n,v=i/n,k=(i*n+j)*4
   const dx=(abs(u-.4)-.18)*6,dy=(v-(u<.4?.39:.78))*11
   const knot=Math.sqrt(dx*dx+dy*dy),warp=max(0,1-knot)
   const w=v+.038*noise(u,v,4)+.007*noise(u,v,16)+.038*warp*dy
   const ridge=sin(w*191+3.9*noise(u,w,8,16)+.68*sin(w*48))
   const streak=noise(u,w,4,128),fine=noise(u,w,64,128)
   const grain=noise(u,v,128),fleck=rand()-.5
   a[k]=clamp(139+49*noise(u,w,8,16)+14*ridge+65*streak+48*fine+30*fleck-86*max(0,ridge-.7)**.5)
   a[k+1]=clamp(128+88*noise(u,v,8)+50*noise(u,v,32)+103*grain+95*fleck+(fleck>.415?51:0))
   a[k+2]=clamp(126+82*fleck+62*streak+64*fine)
   a[k+3]=clamp(255*(1-warp**2*(1.04+.55*sin(knot*51))))
 }
 const tex=new T.DataTexture(a,n,n)
 tex.wrapT=tex.wrapS=T.RepeatWrapping;tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=8;tex.needsUpdate=true
 return tex
}

function batch(group,mat,lit,glass){
 const layers=[mat,lit,glass].map(material=>({material,p:[],c:[],uv:[],room:[],home:[],i:[]}))
 const anchor=new T.Matrix4(),anchorPt=new T.Vector3(),warmPos=new T.Vector3()
 let active=false
 function home(on){active=on;if(on)anchor.copy(world).invert()}
 const pose=new T.Object3D(),world=new T.Matrix4(),local=new T.Object3D(),m=new T.Matrix4()
 const cube=new T.BoxGeometry(),bead=new T.SphereGeometry(1,6,3),pin=new T.ConeGeometry(1,1,6)
 const col=new T.Color(),point=new T.Vector3()
 function frame(x,y,z,k,yaw){
   pose.position.set(x,y,z);pose.scale.setScalar(k);pose.rotation.set(0,yaw,0);pose.updateMatrix();world.copy(pose.matrix)
 }
 let loc=null
 const room=(a,b,c)=>{loc=a==null?null:[a,b,c]}
 function add(geo,x,y,z,w,h,l,t,rx=0,ry=0,rz=0,grain=0,shade=1){
   // Material tags: 1/4 longitudinal and vertical timber, 2 granite,
   // 3 direct lamp emission, 5 interior surfaces, 6 glazing.
   const layer=layers[grain===3||grain===5?1:grain===6?2:0],{p,c,uv,i}=layer
   const offset=p.length/3
   local.position.set(x,y,z);local.rotation.set(rx,ry,rz,'YXZ');local.scale.set(w,h,l)
   local.updateMatrix();m.multiplyMatrices(world,local.matrix)
   col.setHex(t).multiplyScalar(shade)
   const pos=geo.attributes.position
   for(let k=0;k<pos.count;k++){
     point.fromBufferAttribute(pos,k).applyMatrix4(m)
     p.push(point.x,point.y,point.z);c.push(col.r,col.g,col.b)
     if(layer===layers[2]){uv.push(pos.getX(k)+.5,pos.getY(k)+.5);continue}
     if(layer===layers[0]){
       if(grain===2&&geo.userData.stone){
         // Darken recessed edges of dressed stone, independently of orientation.
         const occlusion=k<8?.243:k<16?.555:1.06
         c[c.length-1]*=occlusion;c[c.length-2]*=occlusion;c[c.length-3]*=occlusion
       }
       if(active){
         anchorPt.copy(point).applyMatrix4(anchor)
         layer.room.push(anchorPt.x,anchorPt.y,anchorPt.z)
       }else layer.room.push(0,-40,0)
     }
     if(layer===layers[1]){
       anchorPt.copy(point).applyMatrix4(anchor)
       layer.home.push(anchorPt.x,anchorPt.y,anchorPt.z,t===0xffac43||t===0xffb351?1:0)
      if(grain===5&&loc){
       warmPos.fromArray(loc).applyMatrix4(world)
       layer.room.push(point.x-warmPos.x,point.y-warmPos.y,point.z-warmPos.z)
      } else layer.room.push(0,0,100)
     }
     const a=pos.getX(k)*w,b=pos.getY(k)*h,f=pos.getZ(k)*l
     // Metric UVs. A negative island tags stone without another material.
     if(active&&grain===0&&(t===snow||t===0xf4f4f8)){
        uv.push(96+(anchorPt.x+anchorPt.y*.296)*.768,(anchorPt.z+anchorPt.y)*.882)
      }else if(active&&grain===0&&(t===iron||t===tin||t===0x53403a)){
        uv.push(128+(anchorPt.x+anchorPt.y*.37)*2.15,(anchorPt.z+anchorPt.y)*2.382)
      }else if(grain===1){
        const end=w<l&&abs(geo.attributes.normal.getZ(k))>.5
        if(end)uv.push(64+a,b)
        else uv.push(16+((w>l?a+x:f+z)+(w>l?z:x)*1.497)*.42,(b+(w>l?f:a)+y*1.74)*1.15)
      }
     else if(grain===2)uv.push(-20+(a+x+f+z)*.82,(b+y)*.92)
     else if(grain===4)uv.push(10+(b+y)*.36,(a+x+f+z)*.74)
     else uv.push(0,0)
   }
   if(geo.index){for(const j of geo.index.array)i.push(offset+j)}
   else for(let j=0;j<pos.count;j++)i.push(offset+j)
 }
 const box=(...args)=>add(cube,...args)
 const log=(x,y,z,w,h,l,t=oak,rot=0,shade=1)=>box(x,y,z,w,h,l,t,0,0,rot,h>w&&h>l?4:1,shade)
 const stone=(x,y,z,w,h,l,t,shade=1)=>box(x,y,z,w,h,l,t,0,0,0,2,shade)
 const lamp=(x,y,z,w,h,l,t,shade=1)=>box(x,y,z,w,h,l,t,0,0,0,3,shade)
 const ball=(...args)=>add(bead,...args)
 const taper=(...args)=>add(pin,...args)
 function end(name){
   for(const {material,p,c,uv,room,home,i} of layers)if(p.length){
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.Float32BufferAttribute(p,3))
     g.setAttribute('color',new T.Float32BufferAttribute(c,3))
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
     if(home.length)g.setAttribute("interior",new T.Float32BufferAttribute(home,4))
     if(room.length)g.setAttribute("toLamp",new T.Float32BufferAttribute(room,3))
     g.setIndex(i);g.computeVertexNormals();g.computeBoundingSphere()
     const model=new T.Mesh(g,material);model.castShadow=model.receiveShadow=material===mat
     model.name=name+(material===mat?'':material===glass?' • glazing':' • tungsten');group.add(model)
   }
   cube.dispose();bead.dispose();pin.dispose()
 }
 return {box,log,ball,taper,stone,lamp,frame,add,room,home,end,group,grain:mat.userData.grain,shade:lit.color}
}
// Chipped coursed granite and the slotted joinery are built once per house.
// The table lamps light a second, static batch behind real apertures.
function lodge(b,site,hero,low){
 const [q,u,v,k,yaw,type]=site,rand=seed(1007+q)
 const {box,log,ball,taper,stone,lamp,frame,add,room}=b
 const x=centre(q)+u,y=baseY(q)+v,z=-q
 const wood=[0xb76832,0x834632,0xb0693e][type],gold=0xc88346,shadow=0x3e2119,trim=0x9f582f
 const e=type===2?3.84:4.3,r=type===1?4.14:3.51
 const H=5.01,A=e+.93,L=r+1.23,S=type===2?.56:.455,R=H+e*S
 const angle=Math.atan(S),len=Math.hypot(A,A*S)
 const face=(a=0)=>frame(x,y,z,k,yaw+a)
 face()
 b.home(true)
 const pipe=new T.CylinderGeometry(.5,.5,1,8)
 const mesh=(p,i)=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(i);g.computeVertexNormals();return g
 }
 function ashlar(){
   const p=[],i=[],a=.041+.098*rand(),c=.089+.125*rand()
   const ring=[[-.5,-.5+c],[-.5+a,-.5],[.5-a,-.5],[.5,-.5+c],[.5,.5-c],[.5-a,.5],[-.5+a,.5],[-.5,.5-c]]
   const slope=((rand()-.5)*.13)
   // Each front shell has splintered corners and a distinct cleavage plane.
   // Keep the mortar joins mostly flush with the back of the wall.
   for(const [k,h] of [[1,-.5],[.988,.281],[.879,.493]]){
     for(const [u,v] of ring)p.push(u*k+.061*(rand()-.5),v*k+.092*(rand()-.5)+slope*u,h+.192*(rand()-.5))
   }
   for(let d=0;d<2;d++)for(let j=0;j<8;j++){
     const a=d*8+j,b=d*8+(j+1)%8
     i.push(a,b,b+8,a,b+8,a+8)
   }
   p.push(.28*(rand()-.5),.21*(rand()-.5),.417+rand()*.163)
   for(let j=0;j<8;j++)i.push(24,16+j,16+(j+1)%8)
   const g=mesh(p,i);g.userData.stone=true;return g
 }
 const blocks=Array.from({length:hero?9:4},ashlar)
 function coursed(w,f,h,rows){
   const top=h
   stone(0,h-2.43,f-.087,w*2,4.83,.295,0x51463b)
   for(let i=0;i<rows;i++){
     const dy=(i%2?.207:.303)+rand()*.113
     let a=-w
     while(a<w-.01){
       const l=w-a,dx=l<.78?l:min(l,((i%2&&a===-w)?.25:.36)+.39*rand())
       const tint=[0x8f8177,0x9e9392,0xb8b1a2,0x887b72,0xb09d8c][Math.floor(rand()*5)]
       if(((hero||q>209&&!low)&&h> -.962)&&i<9)add(blocks[Math.floor(rand()*blocks.length)],a+dx/2,h-dy/2,f+.064,dx-.007,dy-.006,.218+.104*rand(),tint,0,0,.054*(rand()-.5),2,(i?.99:.84)*(.919+rand()*.514))
       else stone(a+dx/2,h-dy/2,f+.072,dx-.022,dy-.026,.225+.053*rand(),tint,.83+rand()*.27)
       a+=dx
     }
     h-=dy
   }
   stone(0,top+.025,f+.113,2*w+.21,.086,.367,0x6d5d4e)
   box(0,top+.087,f+.186,2*w+.26,.077,.271,snow)
 }
 // One continuous blanket with wind-sculpted scallops, soft rolled edges
 // and a variable overhang. No interpenetrating balls along the fascia.
 function blanket(){
   const half=A+.14,D=L+.12,n=hero?36:11,m=hero?28:9,p=[],i=[]
   for(let a=0;a<=n;a++)for(let j=0;j<=m;j++){
     const X=half*(2*a/n-1),Z=D*(2*j/m-1)
     const d=min(half-abs(X),D-abs(Z)),wind=sin(X*3.7+2.7*Z)+.44*cos(11*Z-1.3*X)+.7*sin(8*X-1.5*Z)
     const drift=.078*wind+.041*sin(1.69*X-1.91*Z)+.018*rand()
     const Y=R-S*abs(X)+.806+drift*1.147-.109*max(0,1-2*d)
     p.push(X,Y,Z)
     if(a&&j){
       const k=a*(m+1)+j
       i.push(k-m-2,k-m-1,k,k-m-2,k,k-1)
     }
   }
   const ring=[]
   for(let j=0;j<m;j++)ring.push(j)
   for(let a=0;a<n;a++)ring.push(a*(m+1)+m)
   for(let j=m;j>0;j--)ring.push(n*(m+1)+j)
   for(let a=n;a>0;a--)ring.push(a*(m+1))
   let prev=ring
   for(const [delta,h] of [[.125,.455],[.099,.211],[-.119,.093]]){
     const next=[]
     for(const j of ring){
       const X=p[3*j],Z=p[3*j+2],bulge=delta+.084*(rand()-.5)+.028*sin(X*5+Z*4)
       next.push(p.length/3)
       p.push(X+(abs(X)>half-.01?Math.sign(X)*bulge:0),R-S*abs(X)+h+.075*sin(X*5.2+Z*3.3)+.057*rand(),Z+(abs(Z)>D-.01?Math.sign(Z)*bulge:0))
     }
     for(let j=0;j<next.length;j++){
       const l=(j+1)%next.length
       i.push(prev[j],next[j],next[l],prev[j],next[l],prev[l])
     }
     prev=next
   }
   const g=mesh(p,i)
   add(g,0,0,0,1,1,1,0xf4f4f8,0,0,0,0,1.129);g.dispose()
 }
 blanket()
 for(const s of [-1,1]){
   const xm=s*A/2,ym=R-A*S/2
   log(xm,ym,0,len+.109,.299,2*L,shadow,-s*angle)
   box(xm,ym+.146,0,len+.19,.099,2*L+.176,0x374450,0,0,-s*angle)
   if(hero)for(let j=0;j<15;j++){
     const a=(j+.5)*A/15
     log(s*a,R-a*S-.153,0,len/15-.018,.071,2*L,wood,-s*angle,.43+.27*rand())
   }
   add(pipe,s*(A+.063),R-A*S-.094,0,.18,L*2+.12,.18,0x4a4440,PI/2)
   for(let j=0;j<9;j+=hero?1:2){
     const f=L*(j/4-1)
     log(s*(A-.65),R-A*S-.296,f,.99,.18,.151,wood,-s*angle,.84)
     if(hero){
       box(s*(A+.075),R-A*S-.11,f,.171,.217,.04,tin)
       if(rand()<.7)for(let t=0;t<3;t++){
          const h=.12+rand()*.44
          taper(s*(A+.095),R-A*S-h*.5-.113,f+.071*t,.029,h,.03,0xb7c6d4,PI)
       }
     }
   }
 }
 const gable=new T.Shape();gable.moveTo(-e,0);gable.lineTo(e,0);gable.lineTo(0,R-H);gable.closePath()
 const top=new T.ExtrudeGeometry(gable,{depth:2*r,bevelEnabled:false})
 add(top,0,H,-r,1,1,1,shadow,0,0,0,1);top.dispose()
 log(0,.273,0,e*2,.184,r*2,shadow)
 log(0,2.96,0,e*2,.278,r*2,shadow)

 // Recessed rooms. Chairs, sideboard, books and pendant shades sit on
 // separate depth planes. Every lit face carries a vector to its own lamp.
 const inside=(a,h,f,w,l,d,t,j=1)=>box(a,h,f,w,l,d,t,0,0,0,5,j)
 const bulb=(a,h,f,w,l,d,t,j)=>ball(a,h,f,w,l,d,t,0,0,0,3,j)
 const lampShade=new T.CylinderGeometry(.122,.224,.272,hero?24:8)
 const roomWidth=e*.612,centreX=e*.423
 for(const floor of [0,1]){
   const J=floor?3.071:.36
   for(const s of [-1,1]){
     const a=s*centreX,f=r-.916-.26*rand(),lampX=a+(floor?.21:s===1?-.334:.417)*s,lampY=J+(floor?1.31:1.803)
     const rear=.51+(s===1?.013:0)
     if(hero&&!floor&&s>0){
       diningRoom(b,x,y+.425,z,yaw)
       // Preserve the sequence that seeds the facade, masonry and curtains.
       for(let j=0;j<24;j++)rand()
       continue
     }
     room(lampX,lampY,f)
     inside(a,J+(floor?1.03:1.27),rear,e-.01,floor?2.1:2.65,.14,0xe79f63,s===1?1.364:1.018)
     inside(s*(e*.5),floor?J+.03:.391,r*.46,e-.015,.065,r+.2,0xb2703f)
     if(hero){
       if(!floor)inside(s*(e-.191),J+1.272,1.99,.119,2.58,2.981,0xd28755,1.61)
       for(let j=0;j<6;j++)inside(s*(e*.5),J+.062,1.04+j*.442,e-.052,.023,.024,0x674329)
       inside(s*(e*.5),J+(floor?1.966:2.441),1.946,e-.011,.161,2.814,0xc3824d)
       inside(s*(e*.5),J+.162,3.081,e-.011,.186,.175,0x6f3b26)
     }
     if(hero){
       for(let i=0;i<9;i++)inside(a,J+.31+i*.299,rear+.075,e-.04,.017,.047,0x934f28)
       for(const dir of [-1,1]){
         inside(a+dir*1.43,J+1.18,rear+.136,.161,2.39,.187,0x60391d)
         inside(a+dir*1.43,J+(floor?1.9:2.36),1.88,.14,.22,3.15,0x875d36)
       }
       const p=a-s*.16,H=J+(floor?1.05:s===1?1.57:1.727)
       inside(p,H,rear+.137,.935,.786,.089,0x644239)
       inside(p,H,rear+.191,.832,.68,.042,0xffd49c,2.4)
       inside(p,H,rear+.222,.705,.55,.024,0x8e7a6b,1.6)
       inside(p,H-.127,rear+.249,.706,.276,.019,0x624433)
       if(!floor){
         const shade=[0x937358,0x6f5140,0x4d3729]
         for(let j=0;j<3;j++){
           const pth=new T.Shape()
           pth.moveTo(-.352,-.273)
           for(let t=0;t<=24;t++){
             const cs=sin(t*.538+j*3.825+s*.452)+.382*cos(t*1.53+2.14*j)
             pth.lineTo(.704*t/24-.352,(.112-.022*j)*cs-.084*j+.055)
           }
           pth.lineTo(.352,-.273);pth.closePath()
           const layer=new T.ShapeGeometry(pth)
           add(layer,p,H,rear+.272+.005*j,1,1,1,shade[j],0,0,0,5)
           layer.dispose()
         }
         for(let j=0;j<8;j++)taper(p-.277+j*.08,H-.168,rear+.299,.034,.054+.137*Math.abs(sin(j*8)),.014,0x392d23,0,0,0,5)
       }
       const cabinetX=a+s*.948
       inside(cabinetX,J+.86,rear+.173,.968,1.736,.269,0x884623)
       for(let j=0;j<4;j++){
         inside(cabinetX,J+.48+.342*j,rear+.364,.96,.045,.38,0xc4844a)
         for(let n=0;n<6;n++){
           const h=.121+.121*rand()
           const book=cabinetX+.09*n-.32,spine=rear+.433+.029*sin(n+j)
           inside(book,J+.51+h*.5+.342*j,spine,.084,h,.185,[0x743623,0xd7a271,0x596245,0x75462b][(n+j)%4])
           if(!floor&&n%2)inside(book,J+.51+h*.719+.342*j,spine+.095,.084,.026,.011,0xe7c58c)
           if(!floor&&!n){
             for(let i=0;i<3;i++)inside(cabinetX+.29,J+.539+i*.055+.342*j,rear+.45,.234,.047,.198,i%2?0x875c30:0xc69654)
           }
         }
       }
     }
     const t=a+(s===1?-.125:.364),F=r-1.203
     inside(t,J+.852,F,1.55,.12,.779,0x9d603a)
     if(hero){
       inside(t,J+.804,F,1.506,.196,.723,0x78442b)
       inside(t,J+.874,F,1.565,.048,.791,0xc6844f)
     }
     for(const dir of [-1,1]){
       inside(t+dir*.607,J+.42,F,.098,.842,.493,0x603017)
       const chairX=t+dir*.735,chairZ=F+(dir===s?.456:-.414)
       inside(chairX,J+.536,chairZ,.47,.14,.509,0x824934)
       if(hero&&!floor){
         for(let j=-2;j<=2;j++)inside(chairX+dir*.18,J+.781,chairZ+j*.093,.051,.7,j%2?.059:.042,0x743e23)
         for(const h of [.731,1.145])inside(chairX+dir*.188,J+h,chairZ,.088,.104,.473,0xa16538)
         inside(chairX,J+.612,chairZ,.463,.057,.498,0xa07658)
       }else inside(chairX+dir*.18,J+.783,chairZ,.094,.758,.442,0x946848)
     }
     if(hero){
       inside(t,J+.925,F,.464,.014,.808,s===1?0x75322a:0x47605b,1.27)
       if(!floor)for(const edge of [-1,1]){
         inside(t,J+.819,F+.401*edge,.466,.219,.016,s===1?0x853324:0x466356)
         for(let j=0;j<6;j++)inside(t-.191+j*.076,J+.694,F+.399*edge,.019,.049,.021,0x9c6a38)
         for(let j=0;j<3;j++)inside(t,J+.935,F+(.349-j*.034)*edge,.44,.007,.009,0xdeb586)
       }
       for(const side of [-1,1]){
         inside(t+side*.205,J+.934,F,.017,.014,.81,0xffcf8b)
         for(const r of [-1,1])for(const z of [-1,1]){
           inside(t+side*.735+r*.178,J+.284,F+(side===s?.456:-.414)+z*.189,.053,.562,.052,0x985938)
         }
       }
     }
     if(hero&&!floor&&s<0)for(let j=0;j<3;j++){
       const h=.118+.105*rand(),a=t-.32+.139*j
       add(pipe,a,J+.907+h*.5,F+.201,.079,h,.078,0xf7c789,0,0,0,5,1.8)
       bulb(a,J+.921+h,F+.201,.022,.055,.022,0xffbd47,4)
     }
     const ceiling=J+(floor?2:2.53)
     inside(lampX,(ceiling+lampY)/2,f,.016,ceiling-lampY,.016,0x392112)
     if(hero&&!floor){
       for(const [h,w,l] of [[-.142,.461,.018],[.138,.246,.016],[.171,.074,.046],[.204,.045,.042]]){
         add(pipe,lampX,lampY+h,f,w,l,w,0x765239,0,0,0,5,.23)
       }
     }
     add(lampShade,lampX,lampY,f,1,1,1,0xffac43,0,0,0,3,s===1?3.94:4.31)
     bulb(lampX,lampY-.111,f,.117,.095,.11,0xffdf98,5.77)
     if(hero){
       const l=a+s*1.119
       inside(l,J+1.031,F-.488,.041,.515,.041,0x79492b)
       inside(l,J+.519,F-.488,.435,.421,.354,0x89512b)
       inside(l,J+.755,F-.488,.469,.062,.378,0xc6915a)
       add(lampShade,l,J+1.346,F-.488,.69,.78,.69,0xffb351,0,0,0,3,2.61)
       bulb(l,J+1.254,F-.488,.078,.048,.08,0xffdf98,4.15)
     }
   }
 }
 room()
 // Pleated curtains are tented away from the glazing. The hem and tie
 // move sideways in depth, keeping each room distinct in an oblique view.
 function drape(a,h,f,w,l,dir){
   const p=[],idx=[],nx=hero?16:5,ny=hero?8:3
   const phase=rand(),span=w*(.156+.068*rand())
   for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
     const u=i/nx,v=j/ny,fold=cos(u*PI*7+phase),tie=1-.49*sin(PI*v)
     p.push(-w*.51+u*span*tie,(v-.5)*(l+.144)+.014*fold,.068*fold+.106*sin(PI*v))
     if(i&&j){
       const k=i*(ny+1)+j
       idx.push(k-ny-2,k-1,k,k-ny-2,k,k-ny-1)
     }
   }
   if(dir>0)idx.reverse()
   const g=mesh(p,idx)
   room(a,h,f+1.123)
   add(g,a,h,f-.349,-dir,1,1,0xffd9ab,0,0,0,5,1.38)
   room();g.dispose()
   log(a+dir*w*.454,h-.056,f-.212,w*.143,.047,.096,0x733428)
 }
 function windowAt(a,h,f,w,l,on){
   // Recessed jambs, stepped lintel and sill, crystal clear outer sash.
   for(const s of [-1,1]){
     log(a+s*(w+.088)*.5,h,f,.13,l+.213,.367,trim,0,.762)
     log(a,h+s*(l+.08)*.5,f+.027,w+.31,.125,.366,trim,0,.78)
     if(hero){
       log(a+s*(w+.183)*.5,h,f+.223,.062,l+.12,.048,gold)
       log(a,h+s*(l+.129)*.5,f+.208,w+.326,.061,.08,gold)
     }
     if(hero&&h<2&&w>1.8){rand();rand()}else if(on)drape(a,h,f,w,l,s)
   }
   if(!on)box(a,h,f-.186,w+.08,l+.04,.07,0x263b4b)
   const bars=w>1.65?4:2
   for(let i=1;i<bars;i++)log(a+w*(i/bars-.5),h,f+.094,i*2===bars?.067:.044,l,.091,trim)
   log(a,h+.01,f+.093,w,.055,.083,trim)
   if(hero){
      log(a,h+l*.273,f+.091,w,.036,.071,trim)
      for(const s of [-1,1]){
        log(a+s*.039,h,f+.147,.012,l,.021,gold,0,1.17)
        log(a,h+.01+s*.026,f+.142,w,.011,.03,gold,0,1.031)
        for(const dh of [-.294,.241])ball(a+s*w*.543,h+l*dh,f+.211,.021,.021,.018,iron)
      }
    }
   if(!low)box(a,h,f+.028,w,l,.011,0xffffff,0,0,0,6)
   box(a,h-l*.5-.021,f+.296,w+.315,.058,.181,snow)
   if(hero&&w>1.5)snowBank(a,h-l*.5+.011,f+.297,w+.302,.089,.103,Array.from({length:15},rand))
 }
 // A rolled snow lip follows the window and the balcony. The ends turn
 // below the sill, so no backface opens up from a low viewpoint.
 function snowBank(a,h,f,width,radius,height,seeds){
   const p=[],idx=[],n=Math.ceil(width*14),m=9
   for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
     const t=i/n,x=t*2-1,b=j*PI/m
     const bump=.196*sin(9*t+seeds[1])+.131*sin(23*t+seeds[6]*6)+.081*cos(39*t+seeds[4])+.057*sin(i*1.31)
     const amp=max(.062,1.+bump-abs(x)**12*.912)
     p.push(x*width*.5,height*(sin(b)*amp-.174+seeds[i%15]*.106),radius*cos(b)*(.823+.284*amp)+.008*sin(i*.367))
     if(i&&j){
        const k=i*(m+1)+j
        idx.push(k-m-2,k,k-m-1,k-m-2,k-1,k)
     }
   }
   const g=mesh(p,idx)
   add(g,a,h,f,1,1,1,snow);g.dispose()
 }

 for(let i=0;i<4;i++){
   face(i*PI/2)
   const front=i===0,g=i%2===0,side=!g,w=g?e:r,f=g?r:e
   const depth=hero||front,base=front?.803:side?1.94:1.17
   coursed(w+.055,f,base,hero?Math.ceil((1.88+base)/.307):q>209?(low?8:Math.ceil((2.03+base)/.30)):front?5:4)
   log(0,base+.154,f,2*w+.29,.172,.327,shadow)
   if(hero&&front){
     snowBank(0,base+.111,f+.207,2*w+.151,.139,.074,Array.from({length:30},rand))
   }
   const openings=[]
   if(front){
     for(const s of [-1,1])openings.push([s*centreX,1.86,roomWidth,1.554,true])
     for(let j=-1;j<=1;j++)openings.push([j*1.527,4.115,1.304,1.527,true])
   }else if(side){
     openings.push([(i===1?-1:1)*r*.516,4.057,1.297,1.394,true])
     openings.push([(i===1?1:-1)*r*.516,4.057,1.299,1.394,false])
   }else for(const s of [-1,1])openings.push([s*w*.445,3.96,1.274,1.36,false])
   const edges=[base+.194,H,2.97]
   for(const [,h,,l] of openings)edges.push(h-l/2,h+l/2)
   edges.sort((a,b)=>a-b)
   for(let j=1;j<edges.length;j++){
     const minH=edges[j-1],height=edges[j]-minH
     if(height<.018)continue
     const mid=minH+height*.5
     const n=depth?Math.round(height/.25)||1:1
     const gaps=openings.filter(([,h,,l])=>abs(mid-h)<l*.5)
     gaps.sort((a,b)=>a[0]-b[0])
     for(let row=0;row<n;row++){
       const h=minH+(row+.5)*height/n,l=height/n
       const edge=w+(((j+row)&1)?.252:.112)
       const boards=(a,b)=>{
         if(b-a<.01)return
         const tint=(.84+.39*rand())*(h>H-.43?.48:h>H-1?.77:h>2.49&&h<3.2?.66:1)
         log(.5*(a+b),h,f-.028,b-a,l+.001,.261,wood,0,tint)
         if(depth&&l>.141){
           log(.5*(a+b),h-.5*l+.01,f+.107,b-a,.017,.028,shadow,0,.71)
           if(hero)log(.5*(a+b),h+.5*l-.024,f+.11,b-a,.027,.038,gold,0,tint*.634)
         }
       }
       let a=-edge
       for(const [u,,w] of gaps){boards(a,u-w/2);a=u+w/2}
       boards(a,edge)
     }
   }
   for(const [a,h,width,height,on] of openings)windowAt(a,h,f,width,height,on)
   for(const s of [-1,1]){
     const a=s*(w-.319)
     log(a,(H+base)/2,f+.171,.233,H-base,.246,trim)
     if(hero)for(let j=0;j<5;j++){
       const h=base+.36+j*(H-base-.67)/4
       ball(a,h,f+.299,.041,.041,.019,0x423733)
     }
     log(a,(H+base)/2,f+.308,.102,H-base,.035,gold,0,.67)
     if(g){
       log(s*A/2,R-A*S/2-.016,L+.056,len+.144,.244,.141,trim,-s*angle)
       log(s*A/2,R-A*S/2+.056,L+.147,len+.14,.054,.054,gold,-s*angle)
       for(let j=1;j<=3;j++){
         const a=A*j/4,h=R-a*S-.328
         log(s*a,h,r+.602,.268,.341,1.537,wood)
         log(s*a,h-.187,r+.47,.213,.106,1.004,trim)
         if(hero){
           add(pipe,s*a,h,r+1.378,.112,.021,.112,tin,PI/2)
           add(pipe,s*a,h,r+1.407,.078,.055,.078,iron,PI/2)
           box(s*a,h,r+1.435,.056,.009,.007,ink,0,0,s*.471)
           box(s*a,h,r+1.237,.278,.347,.064,iron)
           for(const t of [-1,1])ball(s*a+t*.068,h-.162,r+1.241,.016,.012,.017,tin)
           box(s*a,h-.49,r+.524,.137,1.124,.189,trim,.77,0,0,4)
         }
       }
     }
   }
   log(0,2.931,f+.153,w*2+.247,.248,.363,trim)
   log(0,3.057,f+.217,w*2+.312,.076,.345,gold,0,.879)
   if(g){
     for(let j=0;j<8;j++){
       const h=(j+.5)*(R-H)/8
       log(0,H+h,f+.051,2*e*(1-j/8),(R-H)/8-.021,.173,wood,0,.61+.232*rand())
     }
     log(0,H+.071,f+.132,e*2,.176,.229,trim)
     log(0,H+(R-H)*.45,f+.164,.209,(R-H)*.93,.228,cut)
     for(const s of [-1,1])log(s*e*.287,H+(R-H)*.255,f+.153,.188,(R-H)*.751,.246,cut,-s*.81)
     log(0,R-.32,L-.394,.306,.397,1.247,trim)
     if(hero){
        add(pipe,0,R-.32,L+.232,.133,.033,.133,tin,PI/2)
        add(pipe,0,R-.32,L+.264,.083,.047,.083,iron,PI/2)
        box(0,R-.32,L+.291,.058,.011,.009,ink,0,0,.71)
      }
   }else{
     for(let j=-2;j<=2;j++){
       const a=j*w*.413
       log(a,3.522,f+.171,.211,2.762,.191,wood)
       box(a,4.354,f+.587,.166,1.227,.184,trim,.667,0,0,4)
     }
   }
 }
 face()
 // Raised joists, iron fasteners and pierced Swiss balusters.
 const span=e*.71,F=r+1.426
 log(0,2.961,r+.745,span*2+.213,.181,1.497,wood)
 log(0,2.981,F+.038,span*2+.302,.239,.218,trim)
 for(const h of [3.136,3.988])log(0,h,F,span*2+.256,.121,.189,gold)
 box(0,4.07,F,span*2+.29,.072,.215,snow)
 if(hero)snowBank(0,4.107,F,span*2+.282,.112,.079,Array.from({length:15},seed(q*6)))
 for(let j=-3;j<=3;j++){
   const a=span*j/3
   log(a,2.758,r+.845,.18,.249,1.624,trim)
   if(hero)ball(a,2.763,r+1.666,.042,.042,.023,0x4a3b31)
   if(abs(j)===3)box(a,2.271,r+.693,.169,1.353,.175,trim,.922,0,0,4)
 }
 const railShape=new T.Shape()
 railShape.moveTo(-.482,0)
 const contour=[[.482,0],[.482,.154],[.235,.283],[.345,.369],[.18,.521],[.444,.758],[.482,.814],[.482,1]]
 for(const [u,h] of contour)railShape.lineTo(u,h)
 for(const [u,h] of contour.slice().reverse())railShape.lineTo(-u,h)
 railShape.closePath()
 const rail=new T.ExtrudeGeometry(railShape,{depth:.087,bevelEnabled:false})
 const count=hero?26:low?11:19
 for(let j=0;j<count;j++){
   const a=span*((j+.5)/count*2-1),dx=2*span/count
   add(rail,a,3.16,F-.052,dx,.816,1,wood,0,0,0,4,.79+rand()*.47)
   if(hero){
     ball(a,2.98,F+.146,.031,.031,.019,iron)
     for(const h of [3.139,3.919])ball(a,h,F+.11,.019,.019,.019,iron)
   }
 }
 for(const s of [-1,1]){
   log(s*span,3.527,F,.196,1.174,.197,wood)
   for(const h of [3.136,3.988])log(s*span,h,r+.775,.141,.143,1.32,gold)
   for(let j=0;j<4;j++)log(s*span,3.51,r+.348+.282*j,.096,.822,.136,trim)
 }
 // The two shutter leaves are folded back against the front boards. Each
 // has working clearance from the frame, a pintle and a pair of straps.
 if(hero){
   const detail=seed(283312)
   // A battered course of coping stones turns the wall into the deep granite
   // reveals on either side. One exposed joint under each shutter.
   for(let j=-6;j<=6;j++){
     const x=j*.678
     add(blocks[(j+11)%9],x,.805,r+.268,.682,.145,.258,0x8c8178,0,0,.014*sin(j*12.6),2,.81+.37*detail())
     box(x,.889,r+.283,.682,.037,.222,snow)
   }
   snowBank(0,.898,r+.261,8.883,.141,.057,Array.from({length:15},detail))
   for(const s of [-1,1]){
      let h=.876
      const x=s*(e-.167)
      stone(x,-.868,r+.181,.627,3.443,.141,0x4f453e,.86)
      for(let j=0;j<10;j++){
        const t=.253+.137*detail()
        add(blocks[(j*2+1)%9],x,h-.5*t,r+.189,.76-.13*(j%2),t,.422,0x96867a,0,0,.024*sin(j*17.3),2,1.07+.34*detail())
        h-=t
      }
      snowBank(x,.856,r+.257,.74,.156,.075,Array.from({length:15},detail))
   }
   for(const s of [-1,1]){
     const a=s*(centreX+roomWidth*.5+.412)
     for(let j=-1;j<=1;j++)log(a+.134*j,1.86,r+.184,.128,1.7,.084,0x70402a,0,.76+.3*detail())
     for(const side of [-1,1]){
       const h=1.86+.606*side
       log(a,h,r+.236,.417,.088,.047,oak)
       box(a-s*.046,h,r+.269,.366,.044,.028,iron)
       add(pipe,a-s*.238,h,r+.253,.049,.175,.049,iron)
       for(const t of [-1,1])ball(a+.108*t,h,r+.286,.016,.016,.01,tin)
     }
     box(a,1.855,r+.23,.056,1.268,.038,oak,0,0,-.254*s,4)
     // Slip-in copper caps and forged straps. Exposed beam ends are rough.
     for(let j=1;j<=3;j++){
       const a=A*j/4,h=R-a*S-.328
       log(s*a,h+.034,r+1.425,.293,.326,.043,oak,0,.78)
       box(s*a,h-.023,r+1.453,.082,.332,.025,0x53403a)
       for(const t of [-1,1])ball(s*a,h+t*.077,r+1.48,.022,.022,.012,iron)
       log(s*a,h-.225,r+1.029,.212,.114,.527,oak)
       log(s*a,h-.342,r+.853,.171,.127,.324,oak)
     }
     // Small icicles on the downwind end of the eaves, not a uniform comb.
     for(const edge of [1.59,3.21,4.86]){
       const start=edge+(detail()-.5)*.51
       for(let j=0;j<3;j++){
         const a=start+.042*j,f=L+.11+.019*detail(),h=.092+detail()**2*.369
         taper(s*a,R-a*S+.133-h*.5,f,.017+.016*detail(),h,.023,0xcad8e9,PI)
       }
     }
   }
   // Floor timbers are returned around the exposed ends of the cantilever.
   // Successive corbels taper into the wall, directly beneath the posts.
   for(let j=-2;j<=2;j++){
     const a=span*j/2
     log(a,3.541,F+.106,.136,.936,.129,trim,0,.87)
     for(const [h,w] of [[3.848,.182],[3.898,.226],[3.262,.203],[3.206,.239]])
       log(a,h,F+.111,w,.058,.154,oak,0,1.26)
     box(a,3.091,F+.162,.148,.255,.057,0x53403a)
     for(const h of [3.031,3.146])ball(a,h,F+.199,.021,.021,.014,tin)
   }
   for(let j=-3;j<=3;j++){
     const a=span*j/3
     log(a,2.656,r+.826,.247,.071,1.42,oak)
     log(a,2.576,r+.777,.191,.106,1.134,trim,0,.68)
     if(j===0||abs(j)===3){
       log(a,2.443,r+.58,.145,.165,.61,oak)
       box(a,2.194,r+.622,.128,1.138,.141,oak,.785,0,0,4)
       log(a,1.893,r+.254,.168,.632,.177,oak)
       for(const t of [-1,1])ball(a,1.902+t*.181,r+.347,.03,.03,.025,iron)
     }
   }
   log(0,2.902,F+.144,2*span+.216,.04,.042,gold,0,.833)
   box(0,2.842,F+.119,2*span+.277,.037,.091,0x53403a)
   for(let j=-3;j<=3;j++){
     const a=span*j/3
     log(a,2.753,r+1.653,.208,.233,.072,oak)
     ball(a,2.75,r+1.696,.035,.035,.027,iron)
   }
 }
 // Store wood beneath the uphill eave. Stack along Z, ends facing the
 // downhill lane. The split-bark shells and growth rings share the beam atlas.
 if(!low&&(hero||q===534)){
   const side=hero?-1:1,depth=hero?.43:.71
   const px=side*(e+.673),pz=hero?2.21:.81
   const floor=hero?.017:-.966
   const woodpile=seed(q+726)
   const count=hero?7:10
   const footW=count*.226
   for(const s of [-1,1]){
     log(px+side*.217*s,floor-.095,pz,.103,.162,footW+.26,0x522712)
     log(px,floor+.55,pz+s*(footW*.5+.024),.125,1.141,.097,oak)
     // Each foot follows the slope. The woodpile stays clear of meltwater.
     for(const t of [-1,1]){
       const u=px+side*.207*t,v=pz+s*(footW*.5-.079)
       const foot=min(floor-.281,(terrain(x+k*(cos(yaw)*u+sin(yaw)*v),q+k*(sin(yaw)*u-cos(yaw)*v))-y)/k-.394)
       log(u,(floor+foot)*.5-.058,v,.138,floor-foot-.089,.146,oak)
     }
   }
   for(let i=0;i<5;i++)for(let j=0;j<count-i%2;j++){
     const radius=.189+.043*woodpile(),h=floor+.102+i*.19+.029*woodpile()
     const z=pz+(j+.5*(i%2)-.5*(count-1))*.226,l=depth+.17*woodpile()
     add(pipe,px,h,z,radius,l,radius,0x422010,0,0,PI/2,1,.794+.514*woodpile())
     add(pipe,px+side*(l/2+.004),h,z,radius*.826,.018,radius*.831,0xb47843,0,0,PI/2,1,.66+.69*woodpile())
   }
   log(px,floor+1.159,pz,depth+.393,.105,footW+.41,oak,-side*.095)
   box(px,floor+1.217,pz,depth+.415,.066,footW+.435,snow,0,0,-side*.095)
   if(hero){
     const bank=seed(7184)
     const p=[],idx=[],n=12,m=18
     for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
       const a=2*i/n-1,b=2*j/m-1
       const h=.067+.039*sin(4.81*b+a)+.018*cos(6.1*a-3*b)+.029*bank()
       const edge=1.-max(abs(a),abs(b))**6
       p.push(a*(depth+.42)*.5,floor+1.216+h*edge+a*.013*side,b*(footW+.449)*.5)
       if(i&&j){
         const k=i*(m+1)+j
         idx.push(k-m-2,k-m-1,k,k-m-2,k,k-1)
       }
     }
     const drift=mesh(p,idx);add(drift,px,0,pz,1,1,1,snow);drift.dispose()
   }
 }
 // Slim enamel drainpipes, end clamps and a bronze porch fitting project
 // from the corners. Neither glows as a solid square in grazing light.
 if(hero||q===534||q===213)for(const s of [-1,1]){
   const a=s*(e+.361)
   const end=r+.116
   const drainFoot=min(-.08,(terrain(x+k*(cos(yaw)*a+sin(yaw)*end),q+k*(sin(yaw)*a-cos(yaw)*end))-y)/k+.04)
   const foot=max(-2.23,drainFoot)
   add(pipe,a,(4.456+foot)/2,end,.121,4.456-foot,.121,0x53403a)
   add(pipe,a,foot+.139,end+.107,.121,.316,.121,0x53403a,-.831)
   const lip=s*(A+.051),ox=lip-a
   add(pipe,.5*(a+lip),4.483,end,.122,Math.hypot(ox,.316),.122,0x53403a,0,0,-s*1.167)
   for(const h of [.41,1.624,3.17,4.22]){
     add(pipe,a,h,end,.16,.047,.16,iron)
     box(a-s*.107,h,end,.203,.061,.053,tin)
   }
   const h=1.98,px=(e-.43)*s,pz=r+.496
   box(px,h,r+.304,.178,.401,.14,iron)
   box(px,h+.21,pz-.112,.063,.063,.361,iron)
   add(pipe,px,h,pz,.19,.332,.19,0xffc569,0,0,0,3,2.61)
   add(pipe,px,h-.19,pz,.271,.076,.271,0x53403a)
   taper(px,h+.233,pz,.201,.195,.201,0x53403a)
   for(const edge of [-1,1])box(px+.081*edge,h,pz+.044,.022,.368,.025,iron)
 }

 const c=-e*.59
 stone(c,R-.24,-.95,.857,2.54,.836,0x51443d)
 for(let i=0;i<4;i++){
   stone(c,R+.098+i*.247,-.95,.892,.219,.894,0x887665,.816+.423*rand())
   if(hero)for(let j=0;j<2;j++)add(blocks[(i+j)%4],c+(j-.5)*.44,R+.098+i*.247,-.516,.432,.233,.117,0x9f8976,0,0,0,2)
 }
 for(const s of [-1,1])box(c+s*.34,R+1.095,-.95,.097,.446,.672,ink)
 stone(c,R+1.382,-.95,1.13,.156,1.047,iron)
 ball(c,R+1.537,-.95,.64,.187,.609,snow)
 b.home(false)
 for(const g of [...blocks,rail,pipe,lampShade])g.dispose()
}

function house(b,site,detail){
 const [q,u,v,k,yaw,type]=site,rand=seed(7+q)
 const {box,log,ball,taper,stone,lamp,frame,add}=b
 const x=centre(q)+u,y=baseY(q)+v,z=-q
 const wood=[0x99552c,0x683921,0xb26738,0xe9ddca][type]
 const e=type===3?3.04:type===2?3.84:4.3,r=type===1?4.14:3.51
 const H=type===1?4.51:4.93,A=e+.79,L=r+1.06,S=type===2?.56:.46,R=H+e*S
 function face(a=0){frame(x,y,z,k,yaw+a)}
 face()
 stone(0,-1.92,0,e*2,5.3,r*2,0x382d2b)
 log(0,(H+.73)/2,0,e*2,H-.73,r*2,wood)
 const gable=new T.Shape();gable.moveTo(-e,0);gable.lineTo(e,0);gable.lineTo(0,R-H);gable.closePath()
 const top=new T.ExtrudeGeometry(gable,{depth:2*r,bevelEnabled:false})
 add(top,0,H,-r,1,1,1,wood,0,0,0,1);top.dispose()
 // Eaves, under-cladding, gutter and the round, uneven snow roll.
 const alpha=Math.atan(S),len=Math.hypot(A,A*S)
 for(const side of [-1,1]){
   const xm=side*A/2,ym=R-A*S/2
   log(xm,ym,0,len+.12,.29,2*L,ink,-side*alpha)
   box(xm,ym+.32,0,len+.1,.53,2*L+.1,snow,0,0,-side*alpha)
   log(side*A,H-.48,0,.19,.19,L*2+.16,iron)
   const n=detail?14:5
   for(let i=0;i<=n;i++){
     const h=H-.36+.26+.07*rand(),f=(i/n*2-1)*(L-L/n*1.16)
     ball(side*A,h,f,.23+.11*rand(),.31+.08*rand(),L/n*1.34,snow)
     if(detail&&rand()>.57)taper(side*A,h-.5,f,.044,.22+.59*rand(),.045,ice,PI)
   }
   for(let j=0;j<(detail?10:4);j++){
     const a=A*rand()
     ball(side*a,R-a*S+.56,1.74*(rand()-.5)*L,.62+rand()*.96,.12+rand()*.14,1.4,snow,0,0,-side*alpha)
   }
 }
 // Muntins stand proud of staggered curtains and different lamp intensities.
 function windowAt(a,h,f,width,height,on){
   log(a,h,f+.085,width+.24,height+.23,.174,ink)
   if(on){
     lamp(a,h,f+.18,width,height,.032,0xff9a38,.86+rand()*.43)
     lamp(a,h+.06,f+.2,width*.77,height*.86,.024,0xffc062,1.02+rand()*.27)
     if(detail){
       lamp(a,h-.13,f+.217,width*.47,height*.55,.012,0xffda8e,1.18)
       for(const dir of [-1,1]){
         lamp(a+dir*width*.413,h,f+.228,width*.087,height*.96,.014,0xffb95f,1.54)
         box(a+dir*width*.34,h-height*.33,f+.24,width*.084,height*.29,.036,0x713a1a)
       }
     }
   }else box(a,h,f+.186,width,height,.04,0x233e52)
   for(const dir of [-1,1]){
     log(a+dir*(width+.09)*.5,h,f+.228,.103,height+.2,.153,cut)
     log(a,h+dir*(height+.09)*.5,f+.215,width+.31,.116,.24,oak)
   }
   if(detail||on){
     log(a,h,f+.26,.071,height,.06,oak)
     log(a,h+.11,f+.26,width,.065,.06,oak)
     if(width>1.4)for(const s of [-1,1])log(a+s*width*.25,h,f+.257,.044,height,.054,cut)
   }
   box(a,h-height*.5+.021,f+.355,width+.35,.081,.157,snow)
 }
 for(let faceId=0;faceId<4;faceId++){
   face(faceId*PI/2)
   const front=!faceId,g=faceId%2===0,w=g?e:r,f=g?r:e
   if(detail||front){
     const count=detail?18:7
     for(let i=0;i<count;i++){
       const h=(H-.77)/count
       log(0,.77+(i+.5)*h,f+.048,w*2+(i%2?.31:.12),h-.034,.086,wood,0,(.7+.47*rand())*(1-.24*(i/count)**3))
     }
     for(let i=0;i<(detail?6:3);i++){
       const n=detail?10+(i%2):6,dx=w*2/n
       for(let j=0;j<n;j++)stone((j+.5)*dx-w,.549-i*.37,f+.087,dx-.036,.327,.21+rand()*.057,0x9a8f84,.52+.85*rand())
     }
   }
   log(0,.77,f+.116,2*w+.21,.16,.268,ink)
   box(0,.89,f+.181,2*w+.19,.11,.29,ice)
   for(const s of [-1,1]){
     log(s*(w-.19),H/2+.4,f+.081,.228,H-.67,.23,oak)
     if(g)log(s*A/2,R-A*S/2-.016,L+.056,len+.1,.22,.117,honey,-s*alpha)
     if(g&&detail)for(let i=1;i<8;i++){
       const a=i*A/8
       ball(s*a,R-a*S+.305,L+.05,.63,.28+.051*rand(),.21,snow,0,0,-s*alpha)
       if(i%2===0){log(s*a,R-a*S-.27,r+.58,.247,.39,1.42,cut);ball(s*a,R-a*S-.27,r+1.31,.054,.054,.03,ink)}
     }
   }
   log(0,2.93,f+.13,w*2+.27,.22,.27,oak)
   if(g)log(0,R-.46,L-.03,.22,.74,.58,cut)
   if(g){log(0,H+.05,f+.105,e*2,.159,.198,oak);log(0,H+(R-H)*.45,f+.104,.19,(R-H)*.93,.214,cut);for(const side of [-1,1])log(side*e*.32,H+(R-H)*.25,f+.109,.154,(R-H)*.78,.21,cut,-side*.72)}
   if(front){
     for(const s of [-1,1])windowAt(s*w*.46,1.84,f,w*.55,1.42,true)
     for(let i=-1;i<=1;i++)windowAt(i*1.34,4.02,f,1.07,1.59,type!==2||i===0)
     const span=w*.718
     log(0,2.97,f+.745,span*2+.28,.18,1.49,cut)
     for(const h of [3.13,3.99])log(0,h,f+1.435,span*2+.27,.113,.14,honey)
     box(0,4.078,f+1.435,span*2+.29,.074,.16,snow)
     for(const dir of [-1,1]){
       log(dir*span,3.47,f+.91,.11,1.07,1.08,oak)
       log(dir*span,3.49,f+1.45,.17,1.21,.17,cut)
       log(dir*span,2.57,f+.69,.17,1.25,.18,cut,dir*.71)
     }
     const count=detail?18:10
     for(let j=0;j<count;j++){
       const a=span*((j+.5)/count*2-1),dx=2*span/count
       log(a,3.55,f+1.43,dx*.45,.82,.082,honey)
       for(const s of [-1,1])log(a,3.55+s*.24,f+1.43,dx*.85,.153,.097,cut)
       if(detail)ball(a,3.13,f+1.523,.029,.029,.021,iron)
     }
   }else{
     for(const s of [-1,1])windowAt(s*w*.48,3.91,f,1.2,1.26,rand()>.31)
     if(faceId===1){
       log(0,1.24,f+.18,1.34,2.55,.21,oak);windowAt(0,1.73,f+.22,.75,.84,true)
       for(let i=0;i<3;i++){stone(0,-i*.22-1.74,f+.455+i*.34,1.81,3.64,.39,0x93847b);box(0,.105-i*.22,f+.455+i*.34,1.83,.09,.39,snow)}
     }else windowAt(0,1.74,f,1.29,1.16,true)
   }
 }
 face()
 const c=-e*.59
 stone(c,R-.27,-.95,.81,2.67,.77,0x70615b)
 for(let i=0;i<4;i++)stone(c,R+.13+i*.26,-.95,.88,.23,.85,0x94877c,.74+rand()*.4)
 box(c,R+1.16,-.95,.64,.45,.56,ink)
 stone(c,R+1.4,-.95,1.05,.15,1.04,iron)
 ball(c,R+1.52,-.95,.59,.224,.64,snow)
 if(type===3){
   stone(0,7.1,.1,3,9.7,3,0xdcccc1)
   for(let j=0;j<4;j++){
     face(j*PI/2)
     log(0,10.51,1.62,1.5,1.94,.12,ink)
     for(let i=0;i<6;i++)log(0,9.83+i*.27,1.72,1.51,.12,.18,cut)
     ball(0,8.38,1.62,.72,.72,.09,iron);lamp(0,8.38,1.69,1,1,.02,cream)
     box(.13,8.5,1.74,.34,.046,.04,ink,0,0,.8)
     box(-.12,8.51,1.74,.34,.046,.04,ink,0,0,-.78)
   }
   taper(0,15.46,0,2.85,7.62,2.85,0x344758,0,PI/4)
   ball(0,19.4,0,.19,.29,.19,0xd69731)
 }
}

// Double enamel arrow, solid backplate and wrap-around galvanized straps.
function marker(b,q,u,dir){
 const {log,stone,box,ball,add,frame,lamp}=b
 const x=centre(q)+u,amber=0xffaf11,blue=0x0f3966
 frame(x,terrain(x,q),-q,1,-Math.sign(u)*.43)
 log(0,.95,0,.226,3.33,.23,cut)
 ball(0,2.599,0,.16,.107,.16,snow)
 ball(0,-.227,0,.325,.325,.325,snow)
 const form=new T.Shape()
 form.moveTo(-.67,-.265);form.lineTo(.48,-.265);form.lineTo(.75,0);form.lineTo(.48,.265);form.lineTo(-.67,.265);form.closePath()
 const plate=new T.ExtrudeGeometry(form,{depth:.047,bevelEnabled:true,bevelSize:.017,bevelThickness:.012,bevelSegments:2})
 const rand=seed(q)
 for(const [j,h] of [2.21,1.58].entries()){
   const U=.14*dir
   add(plate,U,h,.135,dir,1,1,amber)
   add(plate,U,h,.194,dir*.92,.793,.18,blue)
   add(plate,U,h,.115,dir*.956,.88,.13,tin)
   stone(0,h,-.013,.29,.115,.27,iron)
   stone(0,h,.092,.61,.117,.041,tin)
   for(const s of [-1,1]){
     ball(s*.258,h,.065,.037,.037,.029,iron)
     ball(-dir*.413,h+s*.14,.239,.037,.037,.032,tin)
     if(s===1)lamp(U+dir*.315,h,.222,.264,.058,.018,amber)
     box(U+dir*.427,h+s*.059,.229,.158,.056,.025,amber,0,0,-dir*s*.77)
   }
   const a=U-.226*dir
   if(!j){
     box(a,h+.122,.23,.341,.019,.018,cream,0,0,.21)
     box(a,h+.064,.23,.022,.099,.018,cream)
     box(a,h-.053,.231,.218,.166,.02,cream)
     for(let k=-1;k<2;k++)box(a+k*.063,h-.03,.25,.049,.082,.015,blue)
   }else{
     for(const s of [-1,1]){
       box(a-.046+s*.072,h+.021,.23,.224,.037,.019,cream,0,0,-s*.81)
       box(a+.109+s*.051,h-.013,.229,.152,.033,.019,cream,0,0,-s*.81)
     }
   }
   for(let i=0;i<9;i++)ball(U+dir*(i*.126-.61),h+.28,.17,.13,.034+rand()*.037,.064,snow)
   for(let i=0;i<11;i++)ball(U+dir*(rand()-.62),h+(i%2?1:-1)*(.225+.034*rand()),.221,.009+rand()*.01,.01,.008,iron)
 }
 plate.dispose()
}
function fence(b,from,to,side){
 const {frame,log,box,ball}=b

 let prev
 for(let q=from;q<=to;q+=2.67){
   const x=centre(q)+side*(12.9+.21*cos(.38*q)),y=terrain(x,q)
   frame(x,y,-q,1,0)
   log(0,.36,0,.14,1.83,.14,oak)
   ball(0,1.29,0,.106,.071,.112,ice)
   if(prev){
     const dx=prev.x-x,dy=prev.y-y,dz=2.67
     const len=Math.hypot(dx,dz)
     frame(x+dx*.5,y+dy*.5,-q+dz*.5,1,Math.atan2(-dz,dx))
     for(const h of [.51,1.08])log(0,h,0,Math.hypot(len,dy)+.085,.118,.101,cut,Math.atan2(dy,len))
     box(0,1.166,0,Math.hypot(len,dy)+.085,.063,.138,snow,0,0,Math.atan2(dy,len))
   }
   prev={x,y}
 }

}
// Compact world-space irradiance atlas. The roof footprint occludes skylight,
// while tungsten falls away separately from each lower sash. Red is bounce,
// green is occlusion. Coordinates are metres on the same ground as the wall.
function courtyard(lots,low){
 const w=low?256:512,h=w*2,buf=new Uint8Array(w*h*2)
 for(const [q,u,v,k,yaw,type] of lots){
   if(type===3||q===213||q===225||low&&abs(u)>29||low&&q===549)continue
   const cx=centre(q)+u,cz=q>500?q-302:q,cs=cos(yaw),sn=sin(yaw)
   const side=type===2?3.84:4.3,front=type===1?4.14:3.51,span=(side+5.4)*k
   const x0=max(0,Math.floor((cx-span+52)*w/120)),x1=min(w,Math.ceil((cx+span+52)*w/120))
   const y0=max(0,Math.floor((cz-span)*h/270)),y1=min(h,Math.ceil((cz+span)*h/270))
   for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){
     const dx=(i+.5)*120/w-52-cx,dz=cz-(j+.5)*270/h
     const a=abs((dx*cs-dz*sn)/k),b=(dx*sn+dz*cs)/k
     const f=max(0,b-front-.22),wall=max(0,a-side-.22),back=max(0,abs(b)-front-.22)
     const distance=Math.hypot(wall,back),blend=max(0,min(1,(3.81-distance)*.35))
     const rack=!low&&(q===534&&dx*cs-dz*sn>0||q===32&&dx*cs-dz*sn<0)?Math.hypot(max(0,abs(a-side-.671)-.348),max(0,abs(b-(q===534?.81:2.21))-(q===534?1.13:.8))):12
     const shade=max((.56*Math.exp(-distance*4.37)+.28*Math.exp(-distance*.78))*blend,.687*Math.exp(-rack*5.16))
     const jamb=abs(a-side*.423),lateral=max(0,jamb-side*.22)
     const field=1/(1+.48*f*f+1.14*lateral*lateral)
     const mullion=1-(.19+.14*Math.cos((a-.114*f)*8.75))*Math.exp(-f*1.08)
     const bounce=b<front-.16?0:field*blend*mullion*(.83+.17*Math.sin(.75*a+.34*q))
     const p=2*(j*w+i)
     buf[p]=max(buf[p],Math.round(255*bounce));buf[p+1]=max(buf[p+1],Math.round(255*shade))
   }
 }
 const tex=new T.DataTexture(buf,w,h,T.RGFormat)
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}


// The refuge stands on a cliff edge. Set the second roof below the
// first, then sink the granite support into the actual downhill ground.
function cradle(b,lot,low){
 const [q,u,v,k,yaw,type]=lot,x=centre(q)+u
 const w=type===2?3.84:4.3,r=type===1?4.14:3.51
 const {frame,box,stone,log}=b,base=baseY(q)+v
 const bed=(a,z)=>(terrain(x+k*(cos(yaw)*a+sin(yaw)*z),q+k*(sin(yaw)*a-cos(yaw)*z))-base)/k
 frame(x,base,-q,k,yaw);b.home(true)
 let depth=3
 for(let j=-5;j<=5;j++)for(const s of [-1,1])depth=max(depth,.841-bed(w*s,r*j/5),.841-bed(w*j/5,r*s))
 stone(0,-depth/2-.47,0,2*w-.13,depth-.17,2*r-.14,0x675347,.871)
 for(let i=0;i<4;i++){
   const a=i*PI/2,span=i%2?r:w,z=i%2?w:r,n=low?4:6
   frame(x,base,-q,k,yaw+a)
   for(let j=0;j<n;j++){
     const dx=2*span/n,u=(j+.5)*dx-span
     const ground=bed(cos(a)*u+sin(a)*z,cos(a)*z-sin(a)*u)
     if(ground> -2.1)continue
     stone(u,-(depth+2.628)*.5,z-.137,dx-.013,max(.1,depth-2.57),.338,0x786452,.67+.13*cos(2.4*u))
     const h=max(1.7,1.4-ground)
     log(u-dx*.5,-.5*h-.87,z+.146,.206,h,.255,0x583122,0,.91)
     for(let l=0;l<h-2.8;l+=2.39){
        log(u,-2.41-l,z+.139,dx+.041,.194,.191,0x724425)
        if(!low)log(u,-3.586-l,z+.127,.14,Math.hypot(dx,2.39),.144,0x56311d,(j%2?1:-1)*Math.atan(dx/2.39))
     }
   }
 }
 b.home(false)
}

export function hamlet(scene,low){
 const mountainLots=[[213,-23.8,-1.624,1.05,.45,1],[225,-30.7,-11.711,.76,.32,0],[534,-23.6,2.114,.9,.58,2],[549,-28.8,5.079,1.06,.51,1]]
 const lots=[...sites,...mountainLots]
 const bounce=courtyard(lots,low)
 const warmth={value:0}
 const grain=texture(low)
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
 material.userData.grain=grain
 material.onBeforeCompile=s=>{
   s.uniforms.fibres={value:grain};s.uniforms.winBlue=warmth
   s.vertexShader='attribute vec3 toLamp;varying vec3 shelter;varying vec2 boardUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nboardUV=uv;shelter=toLamp;')
   s.fragmentShader='uniform float winBlue; varying vec3 shelter;varying vec2 boardUV; uniform sampler2D fibres;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec4 f=texture2D(fibres,boardUV);
    vec4 coarse=texture2D(fibres,boardUV*vec2(.597,.476));
    float endGrain=step(48.,boardUV.x)-step(80.,boardUV.x);
    float frost=step(80.,boardUV.x)-step(112.,boardUV.x), iron=step(112.,boardUV.x);
    float stone=step(boardUV.x,-1.), wood=step(1.,boardUV.x)-step(80.,boardUV.x);
    float fiber=max(.19,1.1*f.r+.65*coarse.r+.29*f.b+.41*coarse.g-.392)*(.28+.72*f.a);
    float annual=length((boardUV-vec2(64.035,-.027))*vec2(1.06,.934));
    float banding=.783+.104*sin(annual*429.+coarse.r*4.+f.b*1.74)+.244*f.g;
    fiber=mix(fiber,banding,endGrain);
    float crystal=.74*f.g+.28*f.b+.25*coarse.g-.638;
    diffuseColor.rgb*=1.+frost*(.41*crystal+.047)+iron*(.443*f.g-.156);
    float rock=max(.18,.05+.99*f.g+.73*coarse.g+.18*f.b);
    diffuseColor.rgb*=mix(mix(1.,fiber,wood),rock,stone);
    diffuseColor.rgb+=vec3(.08,.077,.063)*wood*smoothstep(.62,.91,f.r);
    float relief=endGrain*.48*banding+frost*crystal+iron*.38*f.g+wood*(f.r+.23*f.b+.25*f.a)+stone*(f.g+.25*coarse.g);
    // The same splinter and runoff noise crosses adjacent boards. End-grain,
    // lower courses and snow-covered sills have different weather exposure.
    vec2 axis=vec2(shelter.x+shelter.z*.921,shelter.y);
    vec4 stain=texture2D(fibres,axis*vec2(.23,.076));
    vec4 pits=texture2D(fibres,axis*vec2(1.6,1.23));
    float leak=smoothstep(.377,.678,stain.g*.732+pits.g*.268);
    float damp=1.-smoothstep(.04,.69,shelter.y-.19*stain.g);
    float soot=smoothstep(.364,.709,stain.r+.132*stain.g-.06);
    if(shelter.y> -8.){
      vec3 bleached=vec3(.224,.181,.139)*(.47+.73*coarse.g);
      float wear=.17*leak+.35*smoothstep(.54,.91,pits.r)*soot;
      diffuseColor.rgb=mix(diffuseColor.rgb,bleached,wood*wear);
      diffuseColor.rgb*=1.-wood*(.087+.175*soot+.171*damp);
      diffuseColor.rgb*=1.-stone*(.222*leak+.28*damp);
      diffuseColor.rgb+=vec3(.076,.061,.049)*stone*smoothstep(.637,.75,pits.g);
            vec2 faultUV=vec2(axis.x*.69,axis.y*2.84+axis.x*.451+.21*stain.g+.109*pits.g);
      vec4 vein=texture2D(fibres,faultUV*.117);
      float quartz=smoothstep(.626,.77,vein.g+.17*pits.g-.085);
      float shale=smoothstep(.469,.697,vein.r+.286*leak-.066);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.77,.805,.815)+vec3(.091,.078,.048)*quartz,stone*shale);
      diffuseColor.rgb*=1.-wood*.337*soot*smoothstep(.472,.708,coarse.g);
      relief+=stone*(.53*(pits.g-.43)+.241*quartz-.24*shale)+wood*.142*(stain.r-.44);

    }

    `).replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=.83+wood*(.14*f.a-.34*f.b-.08)+stone*(.28*coarse.g-.19*f.g)-iron*(.49-.139*f.g)-frost*(.161+.086*crystal);
    `).replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    metalnessFactor=.412*iron;
    `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 dpX=dFdx(-vViewPosition),dpY=dFdy(-vViewPosition);
    vec3 tangentY=cross(dpY,normal),tangentX=cross(normal,dpX);
    float det=dot(dpX,tangentY);
    vec3 grad=(dFdx(relief)*tangentY+dFdy(relief)*tangentX)*sign(det);
    normal=normalize((.0000001+abs(det))*normal-grad*(.00386*wood+.00681*stone+.0048*frost+.0011*iron));
   `).replace('#include <opaque_fragment>',`
    // Contact extinction across the standing posts and plinth. Window reveal
    // illumination is anchored to the same local space as the glazed openings.
    if(shelter.y> -8.){
      vec3 m=vec3(abs(shelter.x),shelter.y,shelter.z);
      // Front elevation and the gable both pick up the reflected lamp.
      // The narrow sill shield keeps the warm bounce local to the jambs.
      float nearest=min(abs(m.x-1.525),m.x);
      vec2 lo=max(vec2(abs(m.x-1.814)-1.07,abs(m.y-1.86)-.622),vec2(0.));
      vec2 hi=max(vec2(nearest-.48,abs(m.y-4.115)-.612),vec2(0.));
      float fall=min(dot(lo,lo),dot(hi,hi))+.74*(m.z-3.64)*(m.z-3.64);
      float light=.067/(.147+fall*1.47);
      float sillShade=1.-.52*exp(-abs(m.y-.811)*9.47)*(1.-smoothstep(3.598,3.98,m.z));
      float joists=1.-.72*exp(-abs(m.y-2.776)*5.2)*(1.-smoothstep(3.71,4.91,m.z));
      float dX=abs(m.x-1.819);
      float shutter=1.-.49*exp(-abs(dX-1.41)*8.1)*(1.-smoothstep(3.633,3.875,m.z))*(1.-smoothstep(.64,.98,abs(m.y-1.86)));
      float facadeMask=exp(-abs(m.z-3.84)*1.2);
      float highPool=1./(1.+min(nearest*nearest,4.)*.56+2.61*(m.y-4.892)*(m.y-4.892));
      float gable=highPool*facadeMask*smoothstep(4.31,5.39,m.y);


      float posts=1.-.57*exp(-max(0.,abs(m.x-3.979)-.087)*10.)*(1.-smoothstep(3.625,3.766,m.z));
      float porch=1.-.47*exp(-abs(m.y-2.83)*3.8)*(1.-smoothstep(3.59,4.73,m.z));
      float under=1.-.675*smoothstep(4.47,5.99,m.y)*(1.-smoothstep(3.62,4.63,m.z));
      float corbel=1.-.631*exp(-abs(m.y+abs(m.x)*.455-6.955)*2.674)*(1.-smoothstep(3.616,4.899,m.z));
      float band=1.-.367*exp(-abs(m.y-3.136)*11.)*(1.-smoothstep(3.792,4.591,m.z));
      float shade=posts*porch*under*corbel*band*joists*shutter;
      float lantern=pow(abs(m.x-3.87),2.)+pow(abs(m.y-1.98),2.)+pow(abs(m.z-4.01),2.);
      light+=.052/(.168+lantern);
      float underBeam=1.-.43*exp(-abs(m.y-2.665)*7.)*(1.-smoothstep(3.595,4.73,m.z));
      vec3 warmth=vec3(1.,.48,.106)*(light*(1.+.136*winBlue)+gable*.284); 
      outgoingLight*=mix(1.,shade*underBeam,wood)+wood*(.015+.19*coarse.r);
      outgoingLight+=warmth*diffuseColor.rgb*(wood*1.542+stone*1.74)+warmth*vec3(.057,.037,.018)*wood;
      outgoingLight+=warmth*wood*.019*soot;
      outgoingLight*=mix(1.,sillShade,stone);
      outgoingLight+=stone*vec3(.121,.057,.018)*light*facadeMask*(1.-damp);
      outgoingLight*=1.-.34*stone*damp;
      outgoingLight*=mix(1.,.86+f.g*.65,stone);
      float powder=smoothstep(.031,.33,crystal);
      outgoingLight+=frost*(vec3(.051,.044,.047)*powder+warmth*.257);
      outgoingLight*=1.+iron*.271;
      outgoingLight+=warmth*iron*.176;
      outgoingLight*=1.-.44*wood*exp(-abs(m.y-3.03)*3.7)*(1.-smoothstep(4.31,5.12,m.z));
      outgoingLight+=wood*vec3(.067,.026,.006)*highPool*smoothstep(4.25,4.93,m.z);
      outgoingLight*=1.-.21*wood*smoothstep(5.1,6.24,m.y);
      float sillEdge=smoothstep(3.622,3.837,m.z)*(1.-smoothstep(3.865,4.11,m.z));
      float amber=.074*exp(-2.3*fall)+.105*exp(-3.15*abs(m.y-4.912))*facadeMask;
      outgoingLight+=wood*vec3(1.,.483,.139)*amber*(.57+.62*f.r)*sillEdge;
      float underCap=max(.0,1.-smoothstep(.48,1.11,abs(m.y-2.431)));
      outgoingLight*=1.-stone*.47*max(exp(-22.*abs(m.y-.698)),underCap*.67);
      outgoingLight*=1.-.48*wood*exp(-12.*abs(m.y-3.957))*smoothstep(4.84,4.92,m.z);
      float rafter=1.-.43*exp(-abs(fract(m.x/1.305+.5)-.5)*10.)*smoothstep(5.144,5.561,m.y)*(1.-smoothstep(3.806,4.626,m.z));
      outgoingLight*=mix(1.,rafter,wood);
    }
    #include <opaque_fragment>
   `)
 }
 const lights=new T.MeshBasicMaterial({vertexColors:true})
 lights.onBeforeCompile=s=>{
   s.uniforms.fibres={value:grain}
   s.vertexShader='attribute vec4 interior; varying vec4 hall; attribute vec3 toLamp; varying vec3 warm; varying vec3 worldNorm; varying vec3 viewLamp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhall=interior;warm=toLamp;worldNorm=normal;viewLamp=position;')
   s.fragmentShader='uniform sampler2D fibres; varying vec4 hall; varying vec3 warm; varying vec3 worldNorm; varying vec3 viewLamp;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float d2=dot(warm,warm);
     vec2 floorUV=vec2(viewLamp.x*.31+viewLamp.z*.49,viewLamp.y*1.26);
     vec4 timber=texture2D(fibres,floorUV);
     if(warm.z<50.){
       vec3 N=normalize(worldNorm);
       float bulb=max(0.,dot(-normalize(warm),N));
       float shade=.421+.58*bulb+.289*max(0.,N.y);
       float bright=.119+1.833/(.227+d2);
       float grain=.51+timber.r*.71+.242*timber.b;
       vec3 roomP=hall.xyz;
       bool right=roomP.x>0.;
       float y=roomP.y-(roomP.y<3. ? .36 : 3.071);
       float wall=abs(roomP.x);
       vec2 table=roomP.xz-vec2(right?1.694:-1.455,2.307);
       // Analytic contact occlusion evaluated once per visible interior pixel.
       float nearBack=1.-smoothstep(.63,.849,roomP.z);
       float shadeAtWall=1.-.53*nearBack*exp(-max(0.,abs(wall-2.767)-.495)*7.)*(1.-smoothstep(1.336,2.04,y));
       vec2 frameDiff=max(abs(vec2(wall-1.659,y-(right?1.57:1.727)))-vec2(.445,.368),vec2(0.));
       shadeAtWall*=1.-.713*nearBack*exp(-length(frameDiff)*11.);
       shadeAtWall*=1.-.63*smoothstep(2.04,2.41,y);
       float tableTop=1.-smoothstep(.01,.045,abs(y-.925));
       float candles=1.-smoothstep(.026,.101,length(vec2(max(abs(table.x+.181)-.14,0.),table.y-.201)));
       float contact=1.-tableTop*(right?0.:candles*.69);
       vec2 dq=max(abs(table)-vec2(.7,.302),vec2(0.));
       float deskShade=1.-.839*exp(-length(dq)*6.)*(1.-smoothstep(.689,.783,y));
       float base=1.-.354*exp(-max(0.,3.286-wall)*9.);
       float ao=shadeAtWall*base*contact*deskShade;
       grain*=max(.071,ao);
       bright*=.886+.18*bulb;
       
       outgoingLight*=vec3(1.,.65,.287)*(shade*bright*grain);
       outgoingLight+=vec3(.313,.111,.018)*exp(-d2*2.28)*ao;
       float envelope=smoothstep(2.69,3.061,roomP.y);
       outgoingLight*=mix(vec3(1.437,1.156,.956),vec3(1.745,1.408,1.049),envelope);
     }else{
       if(hall.w>.5){
         vec3 normalLamp=normalize(worldNorm);
         float pleat=sin(45.*atan(normalLamp.x,normalLamp.z));
         float hem=mix(.33,1.,1.-smoothstep(.377,.643,abs(normalLamp.y)));
         outgoingLight*=vec3(1.,.83,.681)*(.76+.144*pleat+.21*timber.b)*hem;
       }else outgoingLight*=vec3(1.,.889,.765)*(.674+.536*abs(worldNorm.y)+.47*timber.r);
     }
     #include <opaque_fragment>`)
 }
 const glass=new T.MeshStandardMaterial({color:0x455466,metalness:.15,roughness:.138,transparent:true,opacity:.15,depthWrite:false,envMapIntensity:1.2})
 // The lift is built first. Share its polar depth texture and mountain map.
 // Each pane has a subtle independent tilt; parallax remains in the real room.
 const panorama=scene.getObjectByName('Boarding hall · curtain wall')?.material
 const front=sites.find(s=>s[0]===32)
 const [chain,lateral,rise,scale,ang]=front
 const eye=[centre(chain)+lateral+scale*sin(ang)*5.19,baseY(chain)+rise+scale*3.37,-chain+cos(ang)*5.19*scale]
 const casement=low?null:facadeProbe(T,eye,ang,1280)
 const probes=[casement,...(panorama?.userData?.facets||[])].filter(Boolean)
 if(probes.length)scene.userData.bakeVillage=(renderer,player,foot)=>{
    const hidden=[],previous=renderer.getRenderTarget(),shadow=renderer.shadowMap.autoUpdate
    scene.traverseVisible(o=>{
      // Bake the built environment only. Lift carriers are moving, and
      // pupil-height specular images must not contain a frozen athlete.
      if(o===player||o===foot||o.material===panorama||o.material===glass||
        o.isPoints||o.name?.startsWith('Panoramic cars')||o.name==='Grips')hidden.push(o)
    })
    for(const o of hidden)o.visible=false
    renderer.shadowMap.autoUpdate=false
    try{
      for(const probe of probes)probe.record(renderer,scene)
    }finally{
      for(const o of hidden)o.visible=true
      renderer.setRenderTarget(previous)
      renderer.shadowMap.autoUpdate=shadow
    }
 }
 glass.onBeforeCompile=s=>{
   if(casement){Object.assign(s.uniforms,casement.units);s.fragmentShader=casement.fragment+s.fragmentShader}
   s.uniforms.winBlue=warmth
   s.uniforms.chaletRidge={value:panorama?.ridgeLookup||grain}
   s.uniforms.chaletRange={value:panorama?.cirqueMap||grain}
   s.uniforms.chaletGrain={value:grain}
   s.vertexShader='varying vec2 paneUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npaneUV=uv;')
   s.fragmentShader='uniform sampler2D chaletRidge;uniform sampler2D chaletRange;uniform sampler2D chaletGrain;uniform float winBlue; varying vec2 paneUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float glancing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
    vec3 rn=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    vec2 borders=min(paneUV,1.-paneUV);
    vec2 pane=floor(paneUV*vec2(4.,2.));
    vec4 frost=texture2D(chaletGrain,paneUV*vec2(.87,.531));
    float wet=frost.g-.5;
    float a=atan(rn.x,-rn.z)+.005*sin(pane.x+pane.y*4.)+.005*wet;
    float u=.5+sign(a)*min(abs(a),1.518*(3.141593-abs(a)))*.2083333;
    float grade=rn.y/max(length(rn.xz),.01)+.004*cos(7.6*pane.x+pane.y*3.)+.003*wet;
    vec2 lookup=texture2D(chaletRidge,vec2(u,grade+.425)).rg;
    vec3 peak=texture2D(chaletRange,vec2(u,lookup.x/max(.03,lookup.y))).rgb;
    vec3 sky=mix(vec3(.986,.715,.434),vec3(.257,.395,.668),smoothstep(.076,.44,grade));
    vec3 land=mix(vec3(.019,.043,.086),peak*.927,smoothstep(-.191,.049,grade));
    vec3 view=mix(sky,land,smoothstep(.13,.78,lookup.y));
    float bough=.047*cos(a*26.)+.025*sin(91.*a)+.008*sin(642.*a);
    float grove=smoothstep(-.062,.004,bough-grade-.027)*smoothstep(-.51,-.26,grade);
    view=mix(view,vec3(.018,.034,.049),grove*.83);
    // Local projection is restricted to the large lodge by the window
    // position, so smaller lodges never receive another house's reflection.
    vec3 worldEye=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition;
    vec3 viewDir=normalize(rn+vec3(.0048*sin(3.7*pane.x),.0055*cos(3.2*pane.y)+.003*wet,.0023*wet));
    vec4 locality=localScene(worldEye,viewDir);
    vec4 q=glassViewport*vec4(worldEye,1.);
    float hero=1.-smoothstep(1.87,2.61,abs(q.w));
    float power=locality.a*hero;
    float bead=1.-smoothstep(.003,.036+wet*.047,min(borders.x,borders.y));
    float mist=1.-smoothstep(.003,.146+wet*.157,min(borders.x,borders.y));
    float catchLight=pow(max(0.,dot(rn,normalize(vec3(-.505,.149,-.85)))),312.);
    vec3 localTint=locality.rgb*vec3(.653,.747,.82)*(.838+.182*frost.g);
    view=mix(view,localTint,power);
    view+=vec3(1.,.543,.29)*catchLight*2.72;
    float fresnel=.123+.576*glancing*glancing;
    float fall=mix(.71,1.,1.-smoothstep(.28,.51,wet));
    outgoingLight=.159*outgoingLight+(.93-.767*winBlue)*view*fall;
    outgoingLight=mix(outgoingLight,vec3(.231,.32,.376)*(.86-.542*winBlue),bead*.61+mist*.118);
    diffuseColor.a=min(.85,fresnel+(.078+.115*glancing)*power+.105*bead+.071*wet);
    #include <opaque_fragment>`)
 }
 const blocks=[]
 for(const [a,z] of [[0,58],[58,117],[117,209],[213,226],[534,550]]){
   const group=new T.Group(),b=batch(group,material,lights,glass)
   for(const site of lots)if(site[0]>=a&&site[0]<z){
     if(low&&(abs(site[1])>29&&site[5]!==3||site[0]===549))continue
     if(site[0]===213||site[0]===225)cradle(b,site,low)
     if(site[0]===32||site[0]===213||site[0]>=534||(!low&&abs(site[1])<23))lodge(b,site,site[0]===32&&!low,low)
     else house(b,site,false)
   }
   if(a===0){marker(b,34,-13.36,1);fence(b,35,56,-1);fence(b,29,48,1)}
   else if(a===58){fence(b,66,83,-1);fence(b,79,104,1)}
   else if(a===117){marker(b,144,13.47,-1);fence(b,115,139,1);fence(b,163,190,1)}
   b.end('Seven Pass / '+a);scene.add(group);blocks.push({group,a,z})
 }
 return {
   snow(snow){
     const before=snow.onBeforeCompile
     snow.onBeforeCompile=shader=>{
       before(shader)
       shader.uniforms.court={value:bounce}
       shader.uniforms.winBlue=warmth
       shader.fragmentShader='uniform sampler2D court; uniform float winBlue;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
         float q=-ws.z;
         if(q>6. && (q<210. || (q>520. && q<565.))){
           vec2 uv=vec2((ws.x+52.)/120.,(q>500.?q-302.:q)/270.);
           vec2 courtyard=texture2D(court,uv).rg;
           outgoingLight*=1.-courtyard.g*.894;
           outgoingLight+=vec3(1.,.505,.173)*courtyard.r*(.469+.18*winBlue)*(.572+.725*wind.g)*(1.-.64*courtyard.g);
         }
         #include <opaque_fragment>`)
     }
   },
   update(d,blue){
     warmth.value=blue
     for(const {group,a,z} of blocks)group.visible=d<z+28&&d>a-(low?153:220)
     lights.color.setRGB(1.32+.16*blue,1.09,.958)
   },
   dispose(){grain.dispose();bounce.dispose();for(const p of probes)p.release();delete scene.userData.bakeVillage}
 }
}


