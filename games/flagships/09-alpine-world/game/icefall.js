// Glacial séracs, blue fissures and a natural arch above the navigable corridor.
// Vertices are anchored to the course, outside +/-14 m or above the flight line.
import * as T from './three.module.min.js'
import {baseY,centre,clamp,pilotY,gap,fade} from './src/course.js'
const {sin,cos,min,max,abs,PI}=Math
export function icefall(scene,low,mineral){
 let state=821178
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
 const buffers={position:[],light:[],stria:[]}
 const point=(u,alt,d,weight=0,weather=0)=>[centre(d)+u,baseY(d)+alt,-d,weight,weather]
 const tri=(a,b,c,light,cap=0)=>{
  const tone=light*(.94+.106*random())
  for(const p of [a,b,c]){
   buffers.position.push(p[0],p[1],p[2]);buffers.light.push(tone,p[3],cap)
   buffers.stria.push(p[4],-p[2]*.0137+p[1]*.034)
  }
 }
 const quad=(a,b,c,d,col,snow=0)=>{tri(a,b,c,col,snow);tri(a,c,d,col,snow)}
 function pillar(side,d,u,wide,top,slant,front){
   const radius=4+random()*5,rows=low?4:6
   const shift=(random()-.5)*.72,h0=-69
   const layers=[]
   const cutCount=low?5:7
   for(let i=0;i<rows;i++){
     const t=i/(rows-1),rim=i===rows-1,lip=i===rows-2
     const pts=[]
     for(let j=0;j<cutCount;j++){
       const k=j/cutCount,theta=2*PI*k+shift
       const facet=.67+.37*random(),r=facet*(rim?.87:lip?1:.93)
       const reach=max(14.65,u+cos(theta)*radius*r+slant*(t-.53)+.88*sin(d+t*5)+random())
       const q=d+wide*r*sin(theta)+sin(t*3.74+d*.45)*2.3
       const alt=h0+(top-h0)*(lip?.966:t)+cos(theta-1.22)*2.55+random()*2.4
       const wet=clamp(.06+.63*t*t+.16*(1+cos(theta+side*1.3))-.17*(j%2))
       pts.push(point(side*reach,alt,q,wet,rim?1:lip?.81:t*.46))
     }
     layers.push(pts)
   }
   for(let j=0;j<cutCount;j++){
     const k=(j+1)%cutCount,light=.71+.32*random()+.27*Math.max(0,sin(j*PI*2/cutCount-side*.57))
     for(let i=1;i<rows;i++){
      const a=layers[i-1],b=layers[i],near=i===rows-1
      quad(a[j],a[k],b[k],b[j],light*(side>0?.79:1.04)*(front?1:.82),near?.14:0)
     }
     const a=layers[rows-1]
     tri(a[j],a[k],point(side*u,top+3,d,1,1),light,1)
   }
 }
 for(const side of [-1,1]){
  for(let d=1133;d<1461;d+=low?10+random()*7:7+random()*6){
    const terrace=gap(d),top=terrace*(19+11*cos(d*.049+side*2)+8*(random()-.35)+12*max(0,sin(d*.12)))
    const offset=23+2.65*sin(d*.061+side)+5*random()
    pillar(side,d,offset,6+8*random(),top,15*(random()-.5),true)
    if(!low&&random()>.38)pillar(side,d+3,offset+6,6+6.6*random(),top+4+9*random(),5*(random()-.5),false)
  }
 }
 // The arch roof stays over 9 m above the trajectory even at the widest line.
 const origin=1324
 const span=low?18:33,kinks=[]
 for(let i=0;i<=span;i++){
   const x=(i/span-.5)*56,t=x/28,m=abs(t)
   const slope=(t+.5)*2.7
   const y=pilotY(origin)-baseY(origin)+15.1-24*t*t*t*t+sin(x*.35)*.87+random()*1.15
   const th=5.5+2.5*random()+m*9,half=3.2+random()*2.2
   const d=origin+slope
   const a=[]
   for(const [dx,h,dz,w,f] of [[0,0,-.17,.04,0],[0,.13,.72,.26,.24],[.47,.66,1,.38,.53],[0,1,.63,.88,1],[-.39,1.04,-.59,1,1],[0,.78,-1,.83,.74],[0,.22,-.92,.36,.36]]){
     a.push(point(x+dx,y+th*h,d+half*dz,w,f))
   }
   kinks.push(a)
   if(i>0)for(let k=0;k<a.length;k++){
     const j=(k+1)%a.length
     quad(kinks[i-1][k],a[k],a[j],kinks[i-1][j],[.58,.59,.84,1.11,.96,.87,.61][k],k===3?1:0)
   }
 }
 for(let i=0;i<(low?39:96);i++){
   const x=(random()-.5)*42,d=origin+(x/28+.5)*2.7-2.8-random()
   const inn=pilotY(origin)-baseY(origin)+17.2-23*(x/28)**4
   const length=1.3+random()**3*6.74,r=.17+random()*.54
   const tip=point(x+.33,inn-length,d+.45,.84,.19)
   for(let j=0;j<4;j++){
    const a=j*PI/2,b=a+PI/2
    tri(point(x+r*cos(a),inn+.65,d+r*sin(a),.28),point(x+r*cos(b),inn+.58,d+r*sin(b),.29),tip,.68+sin(a)*.25)
   }
 }
 const geo=new T.BufferGeometry()
 for(const [name,array] of Object.entries(buffers))geo.setAttribute(name,new T.Float32BufferAttribute(array,name==='stria'?2:3))
 geo.computeBoundingSphere()
 const uniforms={night:{value:0},tile:{value:mineral}}
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
  vertexShader:`attribute vec3 light;attribute vec2 stria;
  varying vec3 shard;varying vec3 world;varying vec2 layer;
  void main(){
   shard=light;world=position;layer=stria;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`
    varying vec3 shard;varying vec3 world;varying vec2 layer;
    uniform float night;uniform sampler2D tile;
    void main(){
     float distanceToCamera=length(world-cameraPosition);
     vec3 n=normalize(cross(dFdx(world),dFdy(world)));
     vec2 u=vec2(world.z*.876+world.x*.392,world.y-world.z*.21+world.x*.23);
     vec4 field=texture2D(tile,u*vec2(.023,.038));
     vec4 fine=texture2D(tile,u*vec2(.093,.09)+field.rg*.109);
     float depth=clamp(shard.y+(field.r-.47)*.7+.16*(fine.g-.49),0.,1.);
     float rim=pow(1.-clamp(abs(dot(normalize(cameraPosition-world),n)),0.,1.),2.61);
     float rift=abs(fract(layer.y+field.g*.5+.021*fine.r)-.5);
     float refraction=1.-smoothstep(0.,.041,rift);
     float vein=1.-smoothstep(.0,.012,abs(fract(u.x*.186+u.y*.068+fine.r*.18+field.r*.81)-.5));
     vec3 glass=mix(vec3(.005,.048,.121),vec3(.051,.357,.559),depth);
     vec3 snow=mix(vec3(.302,.557,.817),vec3(1.12,1.082,1.028),.14+.73*field.g);
     glass+=.105*rim*vec3(.57,1.,1.3);
     glass=mix(glass,snow,.099*refraction+.12*vein+.21*depth*depth);
     float crust=clamp(shard.z+smoothstep(.79,1.16,layer.x+field.r*.21+fine.g*.19),0.,1.);
     vec3 color=mix(glass,snow,crust)*shard.x*(.76+.27*field.b+.25*fine.g);
     color+=smoothstep(.78,1.,n.y)*max(0.,field.g-.4)*.21;
     color*=mix(vec3(1.),vec3(.17,.454,.723),night);
     float mist=smoothstep(34.,223.,distanceToCamera)*.87;
     color=mix(color,mix(vec3(.47,.686,.828),vec3(.093,.137,.31),night),mist);
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
    }`
 })
 const mesh=new T.Mesh(geo,mat);mesh.name='Frost | glacial arch and split columns';scene.add(mesh)
 return (d,blue)=>{uniforms.night.value=blue;mesh.visible=d>872&&d<1506}
}
