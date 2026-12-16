import * as T from './three.module.min.js'
import {centre,terrain,TAKE,LAND,pilotY,clamp,fade,smooth,mix} from './src/course.js'
const {sin,cos,abs,min,max,PI,atan2,sqrt}=Math, TAU=2*PI
const pacing=[1.012,.977,1.025,.945,.953,.928]
const grid=[-.16,.12,-.67,-.43,-1.14,-1.27]
const sides=[-1,1,1,-1,-1,1]
function lane(i,d,start){
  const side=sides[i],u=d-start
  const wave=1.35*sin(.064*d+side*.94+.37*i)+.47*sin(.108*d+.73*i)
  return side*(1.47+2.87*(i>>1)+1.01*fade(u,10,61))+wave*fade(u,0,36)
}
export function competitor(s,i){
  // The start offsets are metres, independent of the course speed. Drive
  // rank, the start grid and the visible race from this one clock.
  const speed=s.cfg.speed,start=s.c.start
  const time=s.t*pacing[i]+grid[i]/speed+.043*fade(s.t,.1,4)*sin(.88*s.t+i*2.14)
  const take=(TAKE-start)/speed,land=take+(LAND-TAKE)/(speed*1.5)
  const d=min(s.c.end+11,time<take?start+time*speed:time<land?TAKE+(time-take)*speed*1.5:LAND+(time-land)*speed)
  return {x:lane(i,d,start),d}
}
export function place(s){
  let r=1
  for(let i=0;i<6;i++)if(competitor(s,i).d>s.d+.25)r++
  return r
}
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=V(0,1,0)
const Q=(x=0,y=0,z=0,order='YXZ')=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order))
const at=(p,q,x,y,z)=>V(x,y,z).applyQuaternion(q).add(p)
const carbon=0x21334b,sole=0x172438,steel=0x9eb4bf,cream=0xfff3df,ice=0x74ddfa,orange=0xff5929,acid=0xe5fb4a
// Jacket, shadow panel, trousers, backpack, safety stripe. Dark cloth is
// never multiplied by the jacket colour, even when two bibs share a batch.
const uniforms=[
  [0x3096ac,0x286581,0x3f5978,0x284665,0xe3d96b],
  [0xe19a31,0xb96328,0x35537a,0x24394b,0x50dce9],
  [0x8fa75b,0x5b773d,0x384c71,0x293a55,0xff6736],
  [0xa88afa,0x6346ac,0x3c5376,0x273f65,0x55efdb],
  [0xff4b6b,0xc02b51,0x435c7c,0x25374e,0x75def3],
  [0x4ddbb1,0x09847f,0x355a67,0x283e53,0xffb633],
  [0x82f9ff,0x42c8e1,0x3e95bc,0x337aae,0xf0ffff]
]
const shell='0',seam='1',pants='2',pack='3',stripe='4'
const colorCache=new Map()
function rgb(c){
  if(!colorCache.has(c))colorCache.set(c,new T.Color(c))
  return colorCache.get(c)
}
// Templates are built once. A template holds one rigid clothing panel or
// piece of equipment. Their indexed vertices are posed into a shared buffer.
function part(draw){
  const pos=[],indices=[],swatches=[],shade=[]
  function vert(x,y,z,c,k=1){pos.push(x,y,z);swatches.push(c);shade.push(k)}
  function loft(rows,col,n=7,shape=1){
    const start=pos.length/3
    for(let j=0;j<rows.length;j++)for(let i=0;i<n;i++){
      const a=i/n*TAU,u=sin(a),v=cos(a),[y,w,l,x=0,z=0]=rows[j]
      const f=t=>Math.sign(t)*Math.pow(abs(t),shape)
      const c=typeof col==='function'?col(j,u,v):col
      vert(x+w*f(u),y,z+l*f(v),c,1+.05*sin(a*3+y*37)-.055*(j===0))
      if(j){
        const k=start+(j-1)*n+i,h=start+(j-1)*n+(i+1)%n
        indices.push(k,h,h+n,k,h+n,k+n)
      }
    }
  }
  function oval(x,y,z,w,h,l,c,n=6){
    loft([[y-h,0,0,x,z],[y-h*.36,w*.94,l*.94,x,z],[y+h*.34,w,l,x,z],[y+h,0,0,x,z]],c,n,.85)
  }
  function quad(a,b,c,d,t,k=1){
    const i=pos.length/3
    for(const p of [a,b,c,d])vert(...p,t,k)
    indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  function box(x,y,z,w,h,l,c){
    const i=pos.length/3
    for(const j of [-1,1])for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])vert(x+a*w/2,y+b*h/2,z+j*l/2,c,b>0?1:.76)
    for(const k of [0,3,2,0,2,1,4,5,6,4,6,7,0,1,5,0,5,4,2,3,7,2,7,6,1,2,6,1,6,5,3,0,4,3,4,7])indices.push(i+k)
  }
  function rod(a,b,r,c,n=5){
    const start=pos.length/3,axis=V(...b).sub(V(...a)).normalize()
    const x=V().crossVectors(axis,abs(axis.z)>.91?up:V(0,0,1)).normalize().multiplyScalar(r)
    const z=V().crossVectors(x,axis)
    for(const p of [a,b])for(let i=0;i<n;i++){
      const v=V(...p).addScaledVector(x,sin(TAU*i/n)).addScaledVector(z,cos(TAU*i/n))
      vert(v.x,v.y,v.z,c)
    }
    for(let i=0;i<n;i++){
      const a=start+i,b=start+(i+1)%n
      indices.push(a,b,b+n,a,b+n,a+n)
    }
  }
  draw({loft,oval,box,quad,rod,vert,indices})
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals()
  const colors=uniforms.map((u,id)=>{
    const data=new Float32Array(pos.length)
    for(let j=0;j<swatches.length;j++){
      const key=swatches[j],c=rgb(typeof key==='string'?u[Number(key)]:key),k=shade[j]
      data[3*j]=c.r*k;data[3*j+1]=c.g*k;data[3*j+2]=c.b*k
    }
    return data
  })
  const out={p:g.attributes.position.array,n:g.attributes.normal.array,idx:g.index.array,colors}
  g.dispose();return out
}
function patterns(near){
  const n=near?8:5
  const torso=part(({loft,oval,box,rod,quad})=>{
    const rows=near?[[-.063,.178,.14],[-.026,.222,.163],[.029,.219,.154],[.08,.203,.142],[.175,.201,.138],
      [.292,.221,.145,0,-.009],[.418,.244,.151,0,-.014],[.454,.239,.14],[.486,.234,.138],[.545,.19,.107],[.58,.094,.084]]:
      [[-.064,.18,.135],[.053,.216,.16],[.236,.199,.135],[.446,.244,.15],[.542,.179,.117],[.577,.111,.083]]
    loft(rows,(j,u,v)=>j===0?carbon:j===1?seam:j===rows.length-3?cream:abs(u)>.82&&j<5?seam:shell,near?12:7,.87)
    loft([[.475,.14,.104,0,.058],[.51,.179,.145,0,.051],[.568,.17,.142,0,.039],[.602,.136,.115,0,.012],[.606,.092,.071]],(j)=>j===2?shell:seam,n)
    loft([[.55,.095,.082,0,-.039],[.637,.116,.119,0,-.052],[.692,.092,.089,0,-.047]],carbon,n)
    const bag=near?[[.052,.087,.036,0,.15],[.095,.146,.067,0,.155],[.327,.155,.081,0,.153],[.428,.128,.067,0,.15],[.478,.072,.028,0,.142]]:
      [[.051,.123,.049,0,.155],[.3,.144,.083,0,.145],[.454,.115,.056,0,.141]]
    loft(bag,(j)=>j===0?carbon:pack,n,.55)
    box(0,.266,.226,.21,.221,.037,carbon)
    box(0,.135,.224,.155,.027,.023,stripe)
    if(near){
      for(const s of [-1,1]){
        rod([s*.129,.162,.205],[s*.119,.39,.211],.011,stripe,4)
        rod([s*.119,.393,.187],[s*.16,.523,.064],.028,carbon)
        rod([s*.153,.53,.061],[s*.143,.47,-.108],.028,carbon)
        rod([s*.143,.47,-.108],[s*.143,.265,-.132],.024,carbon)
        rod([s*.095,.111,.195],[s*.198,.111,.036],.017,carbon,4)
        quad([s*.051,.42,.217],[s*.064,.4,.217],[0,.37,.225],[0,.39,.225],cream)
      }
      rod([0,.021,-.149],[0,.481,-.151],.007,carbon,4)
    }
  })
  const helmet=part(({loft,oval,box,quad})=>{
    loft(near?[[-.033,.101,.107],[.009,.132,.131],[.053,.149,.157],[.088,.154,.163],[.106,.153,.166],[.145,.145,.156],[.203,.119,.13],[.232,.079,.086],[.241,.005,.005]]:
      [[-.028,.108,.112],[.055,.152,.158],[.111,.155,.162],[.201,.119,.126],[.24,.04,.042]],
      (j,u,v)=>j<1?carbon:(j===2||near&&j===3)?pack:abs(u)<.29?shell:cream,near?12:7,.92)
    if(near){
      oval(0,.068,-.12,.156,.077,.104,carbon,10)
      oval(0,.068,-.147,.148,.062,.09,ice,10)
      box(0,.074,.16,.085,.029,.015,stripe)
      for(const s of [-1,1])oval(s*.13,.027,0,.025,.067,.046,pack,5)
    }
  })
  const seat=part(({loft})=>loft([[-.161,.043,.071],[-.127,.144,.116],[-.081,.196,.143],[-.028,.202,.15],[.054,.18,.13]],(j)=>j===3?carbon:pants,n,.8))
  const thigh=part(({loft,box})=>{
    loft(near?[[-.039,.066,.074],[.017,.09,.094],[.058,.086,.09],[.12,.092,.098],[.29,.111,.117],[.365,.108,.114],[.445,.111,.12],[.49,.059,.06]]:
      [[-.035,.077,.08],[.15,.094,.1],[.38,.113,.118],[.476,.094,.099]],(j,u)=>j===0?carbon:near&&j===1?pack:pants,n,.87)
    if(near)box(0,.266,.104,.109,.13,.025,pack)
  })
  const shin=part(({loft,oval})=>{
    loft(near?[[.027,.077,.079],[.05,.092,.099],[.071,.09,.09],[.109,.093,.101],[.14,.084,.09],[.264,.079,.092],[.359,.08,.089],[.398,.086,.096],[.457,.092,.095],[.502,.041,.043]]:
      [[.03,.086,.09],[.15,.093,.099],[.31,.078,.087],[.46,.085,.093],[.503,.031,.032]],(j,u,v)=>j<1?carbon:j===1?seam:near&&j===2?steel:near&&j===6?pack:pants,n,.88)
    if(near)oval(0,.438,-.061,.075,.081,.055,carbon,6)
  })
  const sleeve=part(({loft})=>loft(near?[[-.052,.049,.051],[0,.079,.084],[.062,.085,.089],[.092,.087,.089],[.132,.087,.092],
    [.15,.087,.092],[.221,.097,.099],[.303,.099,.101],[.355,.082,.083],[.386,.026,.027]]:
    [[-.043,.05,.055],[.064,.085,.09],[.151,.09,.092],[.31,.096,.095],[.376,.042,.041]],
  (j)=>j<2?seam:j===(near?3:2)?stripe:near&&j===4?carbon:j>=(near?7:3)?cream:shell,n,.94))
  const fore=part(({loft,oval})=>{
    loft(near?[[-.018,.065,.067],[.018,.067,.07],[.054,.075,.074],[.072,.074,.077],[.16,.082,.083],[.25,.087,.083],[.302,.081,.077],[.335,.049,.053]]:
      [[-.018,.064,.069],[.056,.075,.076],[.233,.086,.083],[.325,.075,.075]],(j)=>j===0?pack:near&&j===1?cream:j>4?seam:shell,n)
    oval(0,-.043,0,.063,.09,.069,carbon,near?7:5)
  })
  const foot=part(({loft,box,oval})=>{
    box(0,.026,-.059,.14,.043,.301,sole)
    loft([[.04,.066,.138,0,-.063],[.09,.07,.139,0,-.058],[.127,.074,.085],[.173,.075,.086,0,-.009],[.218,.078,.082,0,-.024]],
      (j)=>j===2?shell:j===1?cream:carbon,n,.68)
    if(near){
      box(0,.068,.093,.115,.067,.065,seam)
      box(0,.019,.005,.147,.048,.222,pack)
      box(0,.12,-.106,.132,.021,.059,stripe)
    }
  })
  const pole=part(({rod,oval})=>{
    rod([0,-.055,0],[0,1.12,0],near?.011:.014,carbon,near?5:4)
    if(near){
      rod([0,.102,0],[0,.33,0],.014,stripe,5)
      oval(0,1.036,0,.062,.015,.059,carbon,5)
    }
  })
  function plank(snowboard){
    const w=snowboard?.15:.072,z=snowboard?.82:.972
    return part(({quad})=>{
      const a=near?[[-1,.15,.096],[-.966,.76,.067],[-.9,1,.028],[-.811,1,.012],[-.762,.99,.01],
        [-.62,.96,.011],[-.46,.91,.012],[.08,.8,.016],[.44,.88,.012],[.5,.89,.01],[.61,.95,.01],[.735,.989,.011],[.819,.97,.02],[.862,.72,.052],[.878,.14,.06]]:
        [[-1,.35,.085],[-.85,1,.011],[-.55,.93,.011],[.5,.94,.011],[.8,1,.018],[.88,.44,.056]]
      for(let i=1;i<a.length;i++){
        const p=(j,s,h)=>[s*w*a[j][1],a[j][2]+h*.01,a[j][0]*z]
        const tint=i<=2||i>=a.length-2?stripe:i===4||i===9?cream:i===5||i===10?seam:i===7?carbon:shell
        quad(p(i-1,-1,1),p(i,-1,1),p(i,1,1),p(i-1,1,1),tint)
        quad(p(i-1,-1,-1),p(i-1,1,-1),p(i,1,-1),p(i,-1,-1),i===2?cream:seam)
        if(near||snowboard)for(const s of [-1,1])quad(p(i-1,s,-1),p(i,s,-1),p(i,s,1),p(i-1,s,1),steel)
      }
    })
  }
  const ski=plank(false),board=plank(true)
  const bibs=Array.from({length:7},(_,i)=>part(({quad})=>{
    // Race numbers 01–06, with 07 reserved for the local personal best.
    const codes=[63,6,91,79,102,109,125,7]
    function glyph(n,x){
      for(let j=0;j<7;j++)if(codes[n]&(1<<j)){
        const level=[2,1,0,0,0,1,1][j],vertical=j!==0&&j!==3&&j!==6
        const y=.2+level*.062,dx=vertical?.013:.063,dy=vertical?.066:.013
        const u=x+(vertical?(j===1||j===2?.026:-.026):0),v=y+(vertical?.031:0)
        quad([u-dx/2,v-dy/2,.248],[u+dx/2,v-dy/2,.248],[u+dx/2,v+dy/2,.248],[u-dx/2,v+dy/2,.248],cream)
      }
    }
    glyph(0,-.044);glyph(i+1,.044)
  }))
  // Compact enduro outline for the personal-best replay.
  const bike=part(({box,rod,oval})=>{
    box(0,.835,.062,.251,.123,.884,carbon)
    oval(0,.756,-.258,.193,.222,.294,shell,8)
    oval(0,.557,-.062,.157,.209,.252,steel,7)
    rod([0,.855,.311],[0,.977,.893],.079,seam)
    rod([0,.816,-.981],[0,.752,-.452],.072,shell)
    box(0,.976,-.536,.235,.23,.092,cream)
    box(0,.963,.841,.18,.041,.099,stripe)
    for(const s of sides.slice(0,2)){
      rod([.085*s,.365,-.73],[s*.085,1.06,-.441],.03,steel)
      rod([.075*s,.35,.71],[s*.132,.489,.143],.033,pack)
      rod([s*.132,.489,.143],[s*.145,.846,.286],.023,steel)
      rod([s*.135,.416,-.19],[s*.087,.9,-.437],.026,seam)
      rod([0,1.05,-.44],[s*.405,1.139,-.38],.022,carbon)
    }
  })
  const wheel=part(({quad,rod})=>{
    const n=near?18:12
    for(let i=0;i<n;i++){
      const p=(j,r,x)=>[x,r*cos(TAU*j/n),r*sin(TAU*j/n)]
      quad(p(i,.355,-.061),p(i+1,.355,-.061),p(i+1,.355,.061),p(i,.355,.061),carbon)
      for(const s of [-1,1]){
        quad(p(i,.351,s*.061),p(i+1,.351,s*.061),p(i+1,.25,s*.052),p(i,.25,s*.052),pack)
        if(near)quad(p(i,.251,s*.053),p(i+1,.251,s*.053),p(i+1,.233,s*.045),p(i,.233,s*.045),stripe)
      }
      if(i%2===0)rod([0,0,0],p(i,.262,.026),.007,steel,3)
    }
    rod([-.071,0,0],[.071,0,0],.043,carbon)
  })
  return {torso,seat,helmet,thigh,shin,sleeve,fore,foot,pole,ski,board,bibs,bike,wheel}
}
// A single dynamic indexed buffer carries all six racers, independent of the
// mix of skis, snowboards and wings. The PB has a separate translucent pass.
function batch(scene,name,mat,capacity){
  const g=new T.BufferGeometry(),size=capacity*3
  const attr=(a,n)=>new T.BufferAttribute(a,n).setUsage(T.DynamicDrawUsage)
  const P=attr(new Float32Array(size),3),N=attr(new Float32Array(size),3),C=attr(new Float32Array(size),3)
  const I=attr(new Uint16Array(size*2),1),A=mat.isMeshStandardMaterial?attr(new Float32Array(capacity),1):null
  if(A)g.setAttribute('presence',A)
  g.setAttribute('position',P);g.setAttribute('normal',N);g.setAttribute('color',C);g.setIndex(I)
  const mesh=new T.Mesh(g,mat);mesh.name=name;mesh.frustumCulled=false;scene.add(mesh)
  let n=0,j=0,bib=0,startActor=0,opacity=1
  const m=new T.Matrix4(),one=V(1,1,1),q=new T.Quaternion(),p=V()
  function reset(){n=0;j=0;startActor=0}
  function use(id,value=1){
    if(A)A.array.fill(opacity,startActor,n)
    bib=id;opacity=value;startActor=n
  }
  function put(part,origin,rotation,scale=1){
    const {p:src,n:norm,idx,colors}=part
    m.compose(origin,rotation,one)
    const e=m.elements,a=P.array,b=N.array,data=I.array,start=n
    for(let i=0;i<src.length;i+=3){
      const x=src[i],y=src[i+1]*scale,z=src[i+2],k=n*3
      a[k]=e[0]*x+e[4]*y+e[8]*z+e[12]
      a[k+1]=e[1]*x+e[5]*y+e[9]*z+e[13]
      a[k+2]=e[2]*x+e[6]*y+e[10]*z+e[14]
      const X=norm[i],Y=norm[i+1]/scale,Z=norm[i+2]
      b[k]=e[0]*X+e[4]*Y+e[8]*Z
      b[k+1]=e[1]*X+e[5]*Y+e[9]*Z
      b[k+2]=e[2]*X+e[6]*Y+e[10]*Z
      n++
    }
    C.array.set(colors[bib],start*3)
    for(let i=0;i<idx.length;i++)data[j++]=start+idx[i]
  }
  function link(part,a,b,length,yaw=0){
    p.subVectors(b,a)
    const scale=max(.03,p.length()/length)
    q.setFromUnitVectors(up,p.normalize())
    if(yaw)q.multiply(Q(0,yaw,0))
    put(part,a,q,scale)
  }
  function fabric(a,b,c,d,shade){
    const normal=V().crossVectors(b.clone().sub(a),d.clone().sub(a)).normalize()
    const t=rgb(typeof shade==='string'?uniforms[bib][Number(shade)]:shade)
    const start=n
    for(const p of [a,b,c,d]){
      P.setXYZ(n,p.x,p.y,p.z);N.setXYZ(n,normal.x,normal.y,normal.z);C.setXYZ(n,t.r,t.g,t.b);n++
    }
    for(const v of [0,1,2,0,2,3])I.array[j++]=start+v
  }
  function finish(){
    mesh.visible=!!j
    g.setDrawRange(0,j)
    if(!j)return
    if(A){A.array.fill(opacity,startActor,n);A.clearUpdateRanges();A.addUpdateRange(0,n);A.needsUpdate=true}
    for(const a of [P,N,C,I]){
      a.clearUpdateRanges();a.addUpdateRange(0,a===I?j:3*n);a.needsUpdate=true
    }
  }
  function dispose(){mesh.removeFromParent();g.dispose();mat.dispose()}
  return {mesh,reset,use,put,link,fabric,finish,dispose}
}
// Terrain-conforming contact shadows and short edge wakes share a single
// translucent pass. The outside ski carries most of the displaced powder.
function contacts(scene,low){
  const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(4800),3),col=new T.BufferAttribute(new Float32Array(6400),4)
  g.setAttribute('position',pos);g.setAttribute('color',col)
  const mat=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,side:T.DoubleSide})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(g,mat);mesh.name='Rivals · contact and wake';mesh.frustumCulled=false;scene.add(mesh)
  let n=0
  const shadow=rgb(0x153461),powder=rgb(0xf1faff)
  function vert(x,y,z,c,a){pos.setXYZ(n,x,y,z);col.setXYZW(n++,c.r,c.g,c.b,a)}
  function reset(){n=0}
  function cast(x,d,yaw,lift,edge,ski,t,i,near,visibility){
    const c=cos(yaw),s=sin(yaw),alpha=.61*visibility/(1+lift*.86)
    const m=low?7:10
    const dot=(u,v,k)=>{
      const px=x+u*c+v*s,pd=d+u*s-v*c
      vert(px,terrain(px,pd)+.031,-pd,shadow,alpha*k)
    }
    for(let j=0;j<m;j++){
      dot(.19*edge,.045,1)
      for(const k of [j,j+1])dot(.61*sin(k*TAU/m)+.13*edge,1.34*cos(k*TAU/m)+.045,0)
    }
    if(near){
      const px=.71+.21*edge,tail=.45,shadowAlpha=.63*visibility/(1+1.08*lift)
      const project=(u,v,k)=>{
        const X=x+u,Z=d-v
        vert(X,terrain(X,Z)+.037,-Z,shadow,k*shadowAlpha)
      }
      // A short, tapered cast shadow follows the same snow crossfall as the
      // athlete, without a second full-body render in the sun shadow map.
      for(let j=0;j<8;j++){
        project(px,tail,1)
        for(const k of [j,j+1]){
          const a=k*TAU/8,dx=.81*cos(a),dz=.325*sin(a)
          project(px+dx-dz*.42,tail+dx*.49+dz,.09)
        }
      }
    }
    if(!near||lift>.118||abs(edge)<.12)return
    const dir=edge>0?-1:1
    for(let j=0;j<(low?4:8);j++){
      const u=(t*3.39+.186*i+j*.618)%1
      const a=(ski?.215:.073)+.32*u+.167*sin(j*2+i)*u,l=.43+1.64*u
      const px=x+dir*a*c+l*s,pd=d+dir*a*s-l*c
      const y=terrain(px,pd)+.039+u*(1-u)*.69*abs(edge)
      const r=.043+.153*u,opacity=(1-u)*abs(edge)*.68*visibility
      for(let k=0;k<4;k++){
        vert(px,y,-pd,powder,opacity)
        for(const b of [k,k+1])vert(px+cos(b*PI*.5)*r,y+sin(b*PI*.5)*r*1.38,-pd+.14*cos(b*PI*.5),powder,0)
      }
    }
  }
  function finish(){
    g.setDrawRange(0,n);mesh.visible=n>0
    if(n){pos.needsUpdate=true;col.needsUpdate=true}
  }
  return {reset,cast,finish,dispose(){mesh.removeFromParent();g.dispose();mat.dispose()}}
}
function bend(lo,hi,a,b,pole){
  const v=hi.clone().sub(lo),len=clamp(v.length(),.033,a+b-.001)
  v.normalize()
  const t=(len*len+a*a-b*b)/(2*len)
  pole.addScaledVector(v,-pole.dot(v)).normalize()
  return lo.clone().addScaledVector(v,t).addScaledVector(pole,sqrt(max(0,a*a-t*t)))
}
function floorAngle(x,d,yaw){
  const dx=sin(yaw)*.54,dz=cos(yaw)*.54
  const pitch=atan2(terrain(x-dx,d+dz)-terrain(x+dx,d-dz),1.08)
  const roll=atan2((terrain(x+dz,d+dx)-terrain(x-dz,d-dx))*cos(pitch),1.08)
  return [pitch,roll]
}
function jumpAt(s,i,d,x,speed){
  let flight=0,lift=0,preload=0,impact=0,trick=0
  for(const at of s.c.jumps){
    const delta=d-at
    if(delta< -11)break
    const rise=(at===895?x>2.2?4.86:x<0?1.93:3.13:3.08)+.44+.43*sin(i*.87+at)
    const len=min(clamp(speed*sqrt(8*rise/11.2),16,58),min(at<TAKE?TAKE:Infinity,s.c.end)-at-5)
    if(delta>len+7)continue
    if(delta<0){preload=fade(delta,-10,0);break}
    if(delta>=len){impact=1-fade(delta,len,len+6.6);break}
    flight=delta/len
    trick=(Math.round(at/7)+i)%3+1
    const u=i===6?x:lane(i,at,s.c.start),v=i===6?x:lane(i,at+len,s.c.start)
    const a=terrain(centre(at)+u,at),b=terrain(centre(at+len)+v,at+len)
    lift=max(0,mix(a,b,flight)+4*rise*flight*(1-flight)-terrain(centre(d)+x,d))
    preload=1-fade(flight,0,.14)
    break
  }
  return {flight,lift,preload,impact,trick}
}
function drawRider(batch,kit,p){
  const {x,d,y,yaw,edge,sport,flight,impact,preload,trick,time:t,i}=p
  const wing=sport==='wing',board=sport==='board',bike=sport==='bike'
  const air=sin(PI*flight),load=max(impact,preload),press=abs(edge)*(1-air),cut=edge*(1-air)
  const side=i%2===0?-1:1
  let pitch,roll
  if(wing){pitch=atan2(pilotY(d+.62)-pilotY(d-.62),1.24);roll=-edge*.62}
  else [pitch,roll]=floorAngle(x,d,yaw)
  const spin=trick===1?TAU*smooth(flight)*side:0,flip=trick===2?TAU*smooth(flight):0
  const q=Q(pitch*(1-air)+flip,yaw+spin+(trick===3?air*side*.82:0),roll*(1-air)-air*side*.32)
  const base=V(x,y,-d)
  if(flight>0||wing)base.addScaledVector(V(0,.86,0).sub(V(0,.86,0).applyQuaternion(q)),wing?1:smooth(air*2.3))
  const W=v=>v.applyQuaternion(q).add(base)
  const R=a=>q.clone().multiply(a)
  batch.use(i,p.presence)
  const filling=wing?fade(d,TAKE-1,TAKE+14)*(1-fade(d,LAND-12,LAND)):0
  const pulse=.014*sin(t*5.26+i*1.42)
  const hip=wing?V(0,.86,.173):bike?V(.09*cut,1.073+.073*air-.063*load,.084+.051*air):
    V(cut*(board?.347:.418)-(board?.083:0),.865-.21*press-.126*load-.069*air+pulse,board?-.06:.128+.058*load)
  const torso=wing?Q(-1.532,.042*edge,-.061*edge,'ZXY'):
    bike?Q(-.628-.11*load,-.115*edge,-.16*cut,'ZXY'):
    Q(-(board?.35:.51)-.165*load-.136*press-.337*air,board?-1.048+.18*cut:-.073*edge+.256*cut,
      -(board?.4:.578)*cut-air*side*.19,'ZXY')
  const hips=wing?Q(-1.53):Q(-.111,board?-1.381:0,-cut*.211,'ZXY')
  const own=hip.clone(),bodyQ=R(torso),root=W(own)
  batch.put(kit.seat,root,R(hips));batch.put(kit.torso,root,bodyQ);batch.put(kit.bibs[i],root,bodyQ)
  const neck=at(hip,torso,0,.631,-.05)
  const look=wing?Q(1.12,-.23*edge,.064*edge):Q((board?.272:.399)+.15*load+.17*air,board?.946-.24*cut:-.167*edge,.214*cut)
  batch.put(kit.helmet,W(neck),bodyQ.clone().multiply(look))
  // Evaluate the loaded edge at the camber's two low points and at the
  // waist. Correct along the slope normal so the boots move with the deck.
  function seatEdge(origin,angle,bank,width,length){
    if(flight>0||p.lift>.03)return
    const w=bank>0?-width:width
    let correction=-Infinity
    for(let j=0;j<3;j++){
      const probe=W(at(origin,angle,w*(j===1?.8:.99),j===1?.006:.0005,length*(j===0?-.762:j===1?.08:.735)))
      correction=max(correction,terrain(probe.x,-probe.z)-probe.y)
    }
    origin.y+=clamp((correction+.004)*cos(pitch)*cos(roll),-.134,.134)
  }
  const deck=board?V(0,.006+.146*abs(sin(.684*cut))+.171*air,-.027*air):null
  const stance=board?Q(.151*air,-.035*cut,-.684*cut+.26*air):null
  if(board){
    seatEdge(deck,stance,-.684*cut,.15,.82)
    batch.put(kit.board,W(deck.clone()),R(stance))
  }
  if(bike){
    batch.put(kit.bike,base,q)
    for(const z of [-.73,.71])batch.put(kit.wheel,W(V(0,.36,z)),R(Q(-d/.355)))
  }
  const lines=[]
  for(const s of [-1,1]){
    const inside=max(0,s*cut),beat=sin(3.87*t+i*1.46+s),foot=V()
    let shoe,legYaw=0
    if(wing){
      shoe=Q(-1.94,-.08*s,0,'ZXY')
      foot.set(s*(.16+.202*filling),.86+.036*s*edge,1.148-.038*filling)
    }else if(board){
      legYaw=-1.57-s*.25
      shoe=stance.clone().multiply(Q(0,legYaw,0))
      foot.copy(at(deck,stance,-.049,.028,.287*s))
    }else if(bike){
      shoe=Q(0,-.071*s,0);foot.set(.205*s,.381,.063)
    }else{
      const bank=-cut*(.656+.123*inside)+s*.156*air
      const angle=Q(.139*air+.09*air*s,-s*.019+.018*cut+.14*air*s,bank)
      foot.set(s*(.177+.079*press+.035*load+.109*air),.006+.064*abs(sin(bank))+.137*air,
        -.178*inside+.092*max(0,-s*cut)+.022*beat-.103*air)
      seatEdge(foot,angle,bank,.072,.972)
      batch.put(kit.ski,W(foot.clone()),R(angle))
      shoe=angle;foot.add(V(0,.026,0).applyQuaternion(shoe))
    }
    batch.put(kit.foot,W(foot.clone()),R(shoe))
    const ankle=at(foot,shoe,0,.122,0),top=at(hip,hips,s*.107,-.012,.008)
    const knee=bend(ankle,top,.445,.46,wing?V(.15*s,-1,.12):board?V(1,.04,s*.28):V(.135*s+.568*cut,.092,-1))
    batch.link(kit.shin,W(ankle.clone()),W(knee.clone()),.445,legYaw)
    batch.link(kit.thigh,W(knee),W(top.clone()),.46,legYaw)
    const shoulder=at(hip,torso,s*.216,.464,-.016)
    let hand
    if(wing)hand=V(s*(.342+.444*filling),.843-.12*edge*s+.015*beat,.335-.409*filling+.05*edge*s)
    else if(bike)hand=V(.344*s,1.14,-.376)
    else if(board)hand=shoulder.clone().add(V(.119*cut-.106*s,-.339+.19*press+.15*air+.037*beat,s*(.437+.081*air)))
    else hand=shoulder.clone().add(V(s*(.179+.198*inside+.23*air+.028*beat),
      -.318-.19*inside+.139*max(0,-s*cut)+.12*load+.211*air+.027*beat,-.345+.281*inside-.064*load+.046*beat))
    if(!wing&&!bike&&!board&&inside>.53)hand.y=mix(hand.y,.107,fade(inside,.53,1))
    if(!bike&&!wing&&air>.01&&s===side&&trick===1)hand.lerp(ankle.clone().add(V(.065*s,.073,-.07)),air*.93)
    hand.sub(shoulder).clampLength(.16,.641).add(shoulder)
    const elbow=bend(hand,shoulder,.332,.315,wing?V(.65*s,.44,-1):board?V(-.9,-.15,s*.69):V(.79*s,-.15+.334*inside+.3*air,1))
    const cuff=hand.clone().lerp(elbow,.138)
    batch.link(kit.sleeve,W(elbow.clone()),W(shoulder.clone()),.315)
    batch.link(kit.fore,W(cuff),W(elbow.clone()),.286)
    if(!wing&&!bike&&!board){
      const dy=clamp((hand.y-.118)/1.12,.03,.94)*(1-.66*air)
      const angle=s*(.281+.218*inside+.176*air+.046*beat)
      const r=sqrt(1-dy*dy)
      const pole=new T.Quaternion().setFromUnitVectors(up,V(sin(angle)*r,-dy,cos(angle)*r))
      batch.put(kit.pole,W(hand.clone()),R(pole))
    }
    if(wing){
      const a=W(shoulder.clone()),c=W(hand.clone()),b=W(elbow.clone()),f=W(ankle.clone()),g=W(top.clone())
      const pt=(u,v)=>u.clone().lerp(v,.5)
      const h=pt(g,f)
      for(const [lead,outer,inner,tip] of [[a,b,g,h],[b,c,h,f]]){
        const first=lead.clone().lerp(inner,.73),last=outer.clone().lerp(tip,.73)
        const rear=lead.clone().lerp(inner,.843),corner=outer.clone().lerp(tip,.843)
        batch.fabric(lead,outer,last,first,shell);batch.fabric(first,last,corner,rear,cream);batch.fabric(rear,corner,tip,inner,pack)
      }
      lines.push([g,f])
    }
  }
  if(wing)batch.fabric(lines[0][0],lines[1][0],lines[1][1],lines[0][1],seam)
}
function racePose(s,i,time,front,offset,d){
  const wing=d>=TAKE&&d<LAND,x=centre(d)+offset,speed=s.cfg.speed*pacing[i]
  const path=q=>centre(q)+lane(i,q,s.c.start)
  const yaw=-atan2(path(d+.83)-path(d-.83),1.66)
  const curvature=(path(d+2.5)+path(d-2.5)-2*path(d))/6.25
  const edge=clamp(curvature*speed*speed*.167+.113*sin(i*.82+d*.092),-.965,.965)
  const move=wing?{flight:0,impact:0,preload:0,trick:0,lift:0}:jumpAt(s,i,d,offset,speed)
  if(!wing&&d>=LAND&&d<LAND+5)move.impact=1-fade(d,LAND,LAND+5)
  const y=wing?pilotY(d)+1.27*sin(i+d*.038)*fade(d,TAKE,TAKE+9)*(1-fade(d,LAND-17,LAND)):terrain(x,d)+move.lift
  return {x,d,y,yaw,edge,sport:wing?'wing':i===1||i===4?'board':'ski',time,i,...move}
}
const sports=['ski','board','bike','wing']
function personalBest(s,time){
  if(!s.prevTrack?.length||s.tick<6)return null
  const u=s.tick/6-1,j=Math.floor(u)
  const a=s.prevTrack[j],b=s.prevTrack[j+1]??a
  if(!a||!b)return null
  const f=u-j,d=mix(a[0],b[0],f)*.1,offset=mix(a[1],b[1],f)*.01
  if(!Number.isFinite(d+offset)||d<s.c.start-.5||d>s.c.end+1||abs(offset)>15)return null
  const front=d-s.d,dist=Math.hypot(front*.66,s.x-offset)
  if(front<-.67||front>110||dist<1.19)return null
  const x=centre(d)+offset,wing=d>=TAKE&&d<LAND
  const extended=a.length>=9&&b.length>=9
  const delta=max(.04,(b[0]-a[0])*.1),rate=(b[1]-a[1])*.01/delta
  const move=wing?{flight:0,impact:0,preload:0,trick:0,lift:0}:jumpAt(s,6,d,offset,clamp(delta*10,10,44))
  const gear=extended?sports[(f<.5?a:b)[4]]:s.cfg.sport
  let sport=wing?'wing':gear==='wing'?s.cfg.sport:gear
  if(!sports.includes(sport))sport='ski'
  const y=extended?mix(a[3],b[3],f)*.01:wing?pilotY(d)-mix(a[2],b[2],f)*.01:terrain(x,d)+move.lift
  const yaw=extended?mix(a[7],b[7],f)*.001:-atan2(centre(d+.5)-centre(d-.5)+rate,1)
  const edge=extended?mix(a[6],b[6],f)*.001:clamp(rate*2.45,-1,1)
  if(extended){
    const aF=a[5]*.001,bF=b[5]*.001
    move.flight=clamp(mix(aF,aF>.5&&bF===0?1:bF,f))
    move.trick=a[8]||b[8]||0
    move.lift=wing?0:max(0,y-terrain(x,d))
  }
  return {x,d,y,yaw,edge,sport,time,i:6,opacity:fade(dist,1.19,2.7)*(1-fade(front,79,110)),...move}
}
export function squad(scene,low=false){
  const near=patterns(true),far=patterns(false)
  const silk=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:.012,side:T.DoubleSide,transparent:true,depthWrite:true})
  silk.forceSinglePass=true
  silk.onBeforeCompile=shader=>{
    // Cross-fade trailing rivals without a stipple pattern across bright snow.
    shader.vertexShader='attribute float presence; varying float fieldAlpha;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
        fieldAlpha=presence*smoothstep(1.42,2.48,-mvPosition.z);`)
    shader.fragmentShader='varying float fieldAlpha;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
       if(fieldAlpha<.006)discard;`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      diffuseColor.a*=fieldAlpha;
      float edgeLight=1.-max(0.,dot(normal,normalize(vViewPosition)));
      outgoingLight+=vec3(.009,.017,.032)*(.71-.42*normal.y);
      outgoingLight+=vec3(.052,.083,.129)*edgeLight*edgeLight*(.36+.39*max(0.,normal.y));
      #include <opaque_fragment>`)
  }
  const spirit=new T.ShaderMaterial({
    vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,
    uniforms:{fadeIn:{value:1}},
    vertexShader:`varying float rim; varying vec3 hue;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        rim=pow(max(0.,1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)))),2.);
        hue=color;gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying float rim; varying vec3 hue;uniform float fadeIn;
      void main(){
        vec3 c=mix(vec3(.042,.57,.75),vec3(.78,1.,.98),.48*hue.g+.52*rim);
        gl_FragColor=vec4(c,(.19+.34*rim)*fadeIn);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  spirit.forceSinglePass=true
  const racers=batch(scene,'Rivals · ALPINE field',silk,low?8200:15000)
  const ghost=batch(scene,'Personal best · trace',spirit,3500)
  const snow=contacts(scene,low),decision=new Int8Array(6)
  let lastTick=Infinity,dead=false
  function update(s,t,menu){
    if(dead)return
    racers.reset();ghost.reset();snow.reset()
    if(menu||s.tick<lastTick)decision.fill(0)
    lastTick=s.tick
    if(!menu&&!s.free){
      const candidates=[]
      // During the chase camera's airborne arc a rider on the next lane can
      // line up with the inverted helmet. Clear only the nearby field, smoothly.
      const airborne=s.air?clamp((s.d-s.air.start)/s.air.length):0
      const liftWindow=fade(airborne,.035,.245)*(1-fade(airborne,.76,.963))
      if(s.c.id!=='glide')for(let i=0;i<6;i++){
        const {x:laneX,d}=competitor(s,i),front=d-s.d
        const flying=s.wing||d>=TAKE&&d<LAND
        const presence=flying?fade(front,.08,1.87):fade(front,-1.47,-.43)
        if(!presence||front>(low?87:126)){decision[i]=0;continue}
        const offset=laneX-s.x
        if(abs(front)>6.5||decision[i]*offset>2.9)decision[i]=0
        const guard=flying?2.15+1.37*(1-fade(front,0,5.2)):1.41+.36*fade(s.d-s.c.start,11,39)
        let x=laneX
        if(abs(front)<6.5&&(decision[i]||abs(offset)<guard+.5)){
          if(!decision[i])decision[i]=Math.sign(offset)||sides[i]
          const side=decision[i],strength=1-fade(abs(front),1.65,6.5)
          x=clamp(laneX+side*max(0,guard-side*offset)*strength,-10.86,10.86)
        }
        if(front<.1&&abs(x-s.x)<1.23)continue
        const cost=abs(front)+abs(x-s.x)*.95+(front<-.47?4.5:0)
        candidates.push({i,front,d,x,cost,presence,laneX,side:Math.sign(x-s.x)||sides[i],flying})
      }
      // Keep the lane order when two neighbours both move aside for the
      // player. Only their lateral lines change. Their race clock stays put.
      candidates.sort((a,b)=>a.side-b.side||a.side*(a.laneX-b.laneX))
      for(let k=0;k<candidates.length;k++){
        const a=candidates[k],side=a.side
        let u=side*a.x
        for(let j=k-1;j>=0;j--){
          const b=candidates[j]
          if(b.side!==side)break
          const dz=abs(a.d-b.d)
          if(dz>=2.6)continue
          const gap=(a.flying||b.flying?2.18:1.75)*(1-fade(dz,1.06,2.6))
          u=max(u,side*(b.x+centre(b.d)-centre(a.d))+gap)
        }
        // An outside line squeezed against the bank leaves the frame softly.
        a.presence*=(1-fade(u,10.68,11.28))*(1-liftWindow*(1-fade(abs(a.front),8,16)))
        a.x=side*min(10.95,u)
      }
      candidates.sort((a,b)=>a.cost-b.cost)
      const count=min(candidates.length,low?3:6)
      for(let j=0;j<count;j++){
        const {i,front,d,x,presence}=candidates[j]
        if(presence<=.002)continue
        const p=racePose(s,i,t,front,x,d)
        p.presence=presence
        const detail=front<(low?17:24)&&(!low||j<2)
        drawRider(racers,detail?near:far,p)
        if(p.sport!=='wing')snow.cast(p.x,d,p.yaw,p.lift,p.edge,p.sport==='ski',t,i,detail,presence)
      }
      const pb=personalBest(s,t)
      if(pb){
        spirit.uniforms.fadeIn.value=pb.opacity
        drawRider(ghost,pb.d-s.d<(low?17:27)?near:far,pb)
      }
    }
    racers.finish();snow.finish();ghost.finish()
  }
  return {update,dispose(){
    if(dead)return
    dead=true;racers.dispose();snow.dispose();ghost.dispose()
  }}
}
