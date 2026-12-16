// Terrain-locked hamlets in the alpine basin. Coordinates are metres,
// positive d looking north through the valley. The village travels with
// the same DEM as the distant peaks and uses its actual triangulation.
export function valley(T, crags, mobile, sky, y, width, rows, step){
  const {sin,cos,min,max,hypot,floor,PI,atan2}=Math
  let seed=418201
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  // The small feature ID stored alongside each facet selects the
  // facade or snow material. All the buildings share one draw call.
  const site=[],indices=[],rgb=[],glow=[],tile=[],blockIDs=[]
  const tri=(a,b,c,col,lit=0)=>{
    const u=site.length/3
    tile.push(0,0,1,0,.5,1);blockIDs.push(a[0],a[2],a[0],a[2],a[0],a[2]);
    site.push(...a,...b,...c);indices.push(u,u+1,u+2)
    rgb.push(...col,...col,...col);glow.push(lit,lit,lit)
  }
  const quad=(a,b,c,d,col,lit=0)=>{
    const u=site.length/3
    tile.push(0,0,1,0,1,1,0,1);blockIDs.push(a[0],a[2],a[0],a[2],a[0],a[2],a[0],a[2]);
    site.push(...a,...b,...c,...d);indices.push(u,u+1,u+2,u,u+2,u+3)
    rgb.push(...col,...col,...col,...col);glow.push(lit,lit,lit,lit)
  }
  const tint=(c,f)=>[c[0]*f,c[1]*f,c[2]*f]
  const stone=[.118,.108,.119],timber=[.062,.047,.048],shadow=[.013,.022,.042],snow=[.353,.453,.621]
  // A local survey of the DEM. The station occupation map is also used
  // to sample the facet containing each foundation corner and door.
  const west=0,south=540,range=680
  const DEM=crags.geometry,mesh=DEM.attributes.position.array,faces=DEM.index.array
  const verts=[],uv=[],ids=[],tiles=new Map(),units=20
  const grid=(x,z)=>floor(x/units)+floor(z/units)*2048
  for(let i=0;i<faces.length;i+=3){
    const a=faces[i]*3,b=faces[i+1]*3,c=faces[i+2]*3
    const x=mesh[a],z=-mesh[a+2]
    if(x<40||x>461||z<585||z>1225)continue
    const n=verts.length/3
    for(const j of [a,b,c]){
      verts.push(mesh[j],mesh[j+1],mesh[j+2])
      uv.push((mesh[j]-west)/range,1-(-mesh[j+2]-south)/range)
    }
    ids.push(n,n+1,n+2)
    const x1=mesh[b],x2=mesh[c],z1=-mesh[b+2],z2=-mesh[c+2]
    const face=[x,z,mesh[a+1],x1-x,z1-z,mesh[b+1]-mesh[a+1],x2-x,z2-z,mesh[c+1]-mesh[a+1]]
    for(let r=floor(min(x,x1,x2)/units);r<=floor(max(x,x1,x2)/units);r++){
      for(let t=floor(min(z,z1,z2)/units);t<=floor(max(z,z1,z2)/units);t++){
        const id=r+2048*t
        if(!tiles.has(id))tiles.set(id,[])
        tiles.get(id).push(face)
      }
    }
  }
  const surface=(x,z)=>{
    for(const [a,b,h,dx,dz,dh,u,v,k] of tiles.get(grid(x,z))||[]){
      const det=dx*v-dz*u,fx=((x-a)*v-(z-b)*u)/det,fz=((z-b)*dx-(x-a)*dz)/det
      if(fx>=-1e-5&&fz>=-1e-5&&fx+fz<=1.00001)return h+fx*dh+fz*k
    }
    return -3000
  }
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=mobile?768:1536
  const g=sheet.getContext('2d'),s=sheet.width/range
  g.setTransform(s,0,0,s,-west*s,-south*s)
  g.lineCap=g.lineJoin='round'
  function path(line,width,tone){
    g.strokeStyle=tone;g.lineWidth=width;g.beginPath()
    for(const [x,z] of line)g.lineTo(x,z)
    g.stroke()
  }
  function glowSpot(x,z,r,k,angle,inner){
    g.save();g.translate(x,z);g.rotate(angle);g.scale(r,k)
    const f=g.createRadialGradient(0,0,0,0,0,1)
    f.addColorStop(0,inner);f.addColorStop(1,inner.slice(0,7)+'00')
    g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()
  }
  const route=v=>42+74*sin((v-756)*.008)+32*cos(v*.013)
  const map=(v,u=0)=>{
    const p=route(v)+u
    return [.9818*p+.19*v,-.19*p+.9818*v]
  }
  const roads=[],plots=[]
  function lane(lo,hi,curve,w){
    const samples=[]
    for(let v=lo;v<=hi;v+=2)samples.push(map(v,curve(v)))
    roads.push(...samples)
    path(samples,w+3.1,'#a5bddc29')
    path(samples,w+.8,'#36517273')
    path(samples,w,'#7b94b463')
    path(samples,.86,'#c9dbeb23')
  }
  const axis=t=>4.6*sin(.063*t)-5.1*cos(.025*t)
  lane(666,1180,axis,4.2)
  for (const [lo,hi,a] of [[720,852,33],[860,966,-31],[986,1116,-32],[1026,1164,31]]){
    lane(lo,hi,t=>axis(t)+a*sin(PI*(t-lo)/(hi-lo)),2.7)
  }
  function plan(t,off,kind){
    const [x,z]=map(t,off)
    const hall=kind===2,inn=kind===1,byre=kind===3
    const a=hall?6.9:inn?7.5+rand()*2:byre?2.4+rand()*1.6:3.9+rand()*2
    const b=hall?12.4:inn?6.3+rand()*2.1:byre?3.1+rand()*1.2:4.15+rand()*2.7
    const radius=hypot(a,b)
    if(plots.some(p=>(p.x-x)**2+(p.z-z)**2<(p.radius+radius+.8)**2))return
    let nearest=1e6,road
    for(const ref of roads){
      const q=(x-ref[0])**2+(z-ref[1])**2
      if(q<nearest){nearest=q;road=ref}
    }
    if(plots.length>0&&hypot(x-plots[0].x,z-plots[0].z)<23+radius)return
    if(!hall&&nearest<(radius+1.33)**2)return
    const roofline=(rand()<.36?PI*.5:0)
    let turn=hall?1.04:atan2(road[0]-x,road[1]-z)+roofline+(rand()-.5)*.47
    turn-=Math.round(turn/PI)*PI
    const cs=cos(turn),sn=sin(turn)
    const ground=surface(x,z)
    const bank=[ground]
    for(const p of [-1,1])for(const q of [-1,1])bank.push(surface(x+p*a*cs-q*b*sn,z-p*a*sn-q*b*cs))
    if(!hall&&(max(...bank)-min(...bank)>min(8.3,radius*1.13)||ground> -122))return
    plots.push({x,z,a,b,cs,sn,turn,radius,ground,bank,hall,inn,byre,road})
  }
  plan(840,-24,2)
  for(const v of [799,881,962,1110,1074,838,743,775,723,931,902,1020,1090,1125]){
    for(let d=0;d<9;d++)plan(v+rand()*19-8,(rand()-.5)*82,1)
  }
  for(let i=0;i<1800;i++){
    const station=[735,771,828,838,886,915,963,993,1048,1054,1074,1108,1123,1134][floor(rand()*14)]
    const spread=44+10*sin(station*.058+1.43)+9*cos(station*.024)
    const t=station+(rand()-.5)*99,offset=(rand()-.5)*2*max(28,spread)
    if(t>886&&t<932&&offset>7)continue
    plan(t,offset,i>913&&rand()<.72?3:0)
  }
  // Stagger the two outlying clusters along a contour, letting a
  // secondary track cross the field and reconnect to the central road.
  const oldSeed=seed,centralPlotCount=plots.length
  for(const [v0,u0,n] of [[912,209,26],[953,-26,15]]){
    const bend=v=>u0-route(v)+.38*(v-v0)+4*sin(v*.094)
    const branch=map(v0,bend(v0)),from=map(v0-45,axis(v0-45))
    const spur=[]
    for(let t=0;t<=24;t++){
      const k=t/24
      spur.push([from[0]+k*(branch[0]-from[0]),from[1]+k*(branch[1]-from[1])+4*sin(k*PI*2)])
    }
    path(spur,2.3,'#4e628571');roads.push(...spur)
    lane(v0-22,v0+27,bend,2.12)
    for(let j=0;j<n;j++){
      const v=v0-26+5.5*floor(j*.5)+6*rand()
      plan(v,bend(v)+(j%2?-1:1)*(10+rand()*12),j%4===0?1:j%3?0:3)
    }
  }
  seed=oldSeed
  // Root shade and a directional needle shadow in the same terrain UVs
  // as the lamps and roads. Avoid billowing dark halos around trunks.
  const printTree=(x,z,h,w,salt)=>{
    if(x<37||x>459||z<582||z>1221)return
    g.save();g.translate(x,z);g.rotate(-.41+.071*sin(salt))
    g.globalAlpha=.72*max(0,min(1,(x-54)/78,(430-x)/67,(z-610)/96,(1189-z)/74))
    g.beginPath();g.ellipse(0,0,w*1.16,w*.68,0,0,2*PI)
    g.fillStyle='#172e4852';g.fill()
    g.fillStyle='#19334c55'
    g.beginPath();g.moveTo(0,0)
    for(const sign of [-1,1]){
      for(let i=0;i<=8;i++){
        const n=sign<0?8-i:i,t=n/8,v=w*(.43+.62*cos((t-.27)*PI*.71))*(.73+.21*sin(2.316*i+salt))
        g.lineTo(h*(.04+1.04*t),v*sign)
        g.lineTo(h*(.114+1.04*t),v*sign*.61)
      }
    }
    g.closePath();g.fill()
    g.restore()
  }

  const spruce=winterGrove(T,crags,sky,mobile)
  basinForest(T,crags,mobile,sky,y,width,rows,step,plots,spruce,printTree)
  const facades=[[.055,.032,.027],[.095,.052,.027],[.073,.042,.029],[.132,.077,.043],[.224,.201,.163]]
  let outskirts
  for(const plot of plots){
    if(plot===plots[centralPlotCount])outskirts=seed
    const {a,b,x,z,cs,sn,turn,bank,ground,road,hall,inn,byre}=plot
    const floorLevel=.48+ground+(max(...bank)-ground)*.48
    const pt=(u,y,d)=>[x+u*cs-d*sn,floorLevel+y,-z+u*sn+d*cs]
    const eaves=hall?10.7:inn?10.4+rand()*2.43:byre?3.9+rand()*1.3:5.71+rand()*2.46
    const e=a+1.29,r=b+1.22,rise=e*(hall?.83:.42+rand()*.23)
    const ridge=eaves+rise,cap=.64,plate=ridge-rise*a/e-cap*.76
    const wood=hall?[.491,.418,.318]:facades[floor(rand()*facades.length)]
    const foot=hall?stone:tint(stone,.68+rand()*.56)
    path([[x,z],road],1.91,'#617b9886')
    glowSpot(x+2.4,z-1.6,e*2.95,r*2.26,-turn,'#11284482')
    if(hall)for(let i=-2;i<=2;i++){
      const p=pt(a+1.33,0,i*b*.4)
      glowSpot(p[0],-p[2],3.1,3.1,0,'#e9b66eab')
    }
    glowSpot(road[0],road[1],3.74,3.32,0,'#eeaf5654')
    glowSpot(x+eaves*.53,z-eaves*.31,e*2.14,r*1.64,-.46,'#16315352')
    const col=hall?15:inn?5:byre?2:3
    for(const sign of [-1,1]){
      const u=a*sign,d=b*sign
      const light=s=>.56+1.14*max(0,s)
      const front=light(sign*(.82*sn-.36*cs)),side=light(sign*(-.82*cs-.36*sn))
      const low=hall?-3.2:inn?-.3:byre?-.67:-.46
      quad(pt(-a,-14,d),pt(a,-14,d),pt(a,low,d),pt(-a,low,d),tint(foot,.9*front),17)
      quad(pt(u,-14,-b),pt(u,-14,b),pt(u,low,b),pt(u,low,-b),tint(foot,.9*side),17)
      quad(pt(-a,low,d),pt(a,low,d),pt(a,plate,d),pt(-a,plate,d),tint(wood,front),col)
      quad(pt(u,low,-b),pt(u,low,b),pt(u,plate,b),pt(u,plate,-b),tint(wood,side),col)
      tri(pt(-a,plate,d),pt(a,plate,d),pt(0,ridge-cap*.76,d),tint(wood,.62*front),hall||byre?0:19)
      const slant=sign*(-.93*cs-.28*sn),lightLevel=.33+.31*rand()
      const roof=slant>.011?[lightLevel*1.62,lightLevel*1.31,lightLevel*1.18]:tint(snow,.45+.32*rand())
      // Fold the edge of each snow load. The underside is a timber
      // fascia below a paler roll, the ridge catching the sunset.
      const roofAt=(t,v,offset=0)=>pt(sign*e*t,ridge-t*rise+offset,r*v)
      if(mobile){
        quad(roofAt(1,-1),roofAt(1,1),roofAt(0,1),roofAt(0,-1),roof,12)
      }else{
        quad(roofAt(1,-1),roofAt(1,1),roofAt(.93,1,.36),roofAt(.93,-1,.36),tint(roof,.84))
        quad(roofAt(.93,-1,.36),roofAt(.93,1,.36),roofAt(0,1,.16),roofAt(0,-1,.16),roof,12)
      }
      quad(roofAt(1,-1),roofAt(1,1),roofAt(1,1,-cap),roofAt(1,-1,-cap),tint(snow,.63))
      for(const end of [-1,1]){
        quad(roofAt(0,end,-cap),roofAt(1,end,-cap),roofAt(1,end),roofAt(0,end,mobile?0:.16),tint(snow,.69))
        if(!mobile){
          tri(roofAt(0,end,.16),roofAt(1,end),roofAt(.93,end,.36),tint(snow,.88))
          quad(roofAt(0,end,-cap),roofAt(1,end,-cap),roofAt(1,end,-cap-.26),roofAt(0,end,-cap-.26),timber)
        }
      }
      if(!mobile&&!hall&&!byre&&(inn||sign>0&&a>4.73&&b>5.15)){
        // The dormer cheek runs into the snow. Its fascia is part of
        // the aperture surface, avoiding a coplanar depth layer.
        const peak=ridge+.83,lo=eaves+.67,rr=1.49
        const flank=(d,h,t)=>pt(sign*a*t,h,d)
        const j=sign*b*.45
        const f=(d,h)=>flank(j+d,h,.84)
        const k=(d,h)=>flank(j+d,h,.11)
        quad(f(-rr,lo),f(rr,lo),f(rr,peak-.94),f(-rr,peak-.94),tint(wood,.78),20)
        tri(f(-rr,peak-.94),f(rr,peak-.94),f(0,peak),tint(wood,.67))
        for(const side of [-1,1]){
          const d=side*rr
          tri(f(d,lo),f(d,peak-.94),k(d,peak-.94),tint(wood,.86))
          const lip=(x,v,h)=>flank(j+v,h,x)
          quad(lip(.96,d*1.25,peak-.93),lip(.96,0,peak+.18),lip(.08,0,peak+.18),lip(.08,d*1.25,peak-.93),tint(roof,side<0?1.03:.79))
        }
      }
      if(!byre&&!hall&&(sign>0||inn)){
        const edge=sign*(b+1.32),k=plate-3.16
        quad(pt(-a,k+.55,edge),pt(a,k+.55,edge),pt(a,k-.56,edge),pt(-a,k-.56,edge),timber,13)
        quad(pt(-a,k+.55,edge),pt(a,k+.55,edge),pt(a,k+.55,d),pt(-a,k+.55,d),tint(snow,.73))
      }
    }
    function prism(i,j,p,q,h,H,col,mark=0){
      for(const s of [-1,1]){
        quad(pt(i-p,h,j+s*q),pt(i+p,h,j+s*q),pt(i+p,H,j+s*q),pt(i-p,H,j+s*q),tint(col,.73+s*.039),mark===8&&s>0?21:mark)
        quad(pt(i+s*p,h,j-q),pt(i+s*p,h,j+q),pt(i+s*p,H,j+q),pt(i+s*p,H,j-q),tint(col,s<0?1.26:.63),mark)
      }
      quad(pt(i-p,H,j-q),pt(i+p,H,j-q),pt(i+p,H,j+q),pt(i-p,H,j+q),tint(snow,1.08))
    }
    if(hall){
      const c=b+.28
      const ivory=[.493,.454,.407]
      // The road is downhill of the nave. A walled churchyard keeps
      // the entrance level and a short flight meets the bend below.
      prism(0,5.8,9.14,12.68,-16,-2.68,stone,17)
      prism(0,17.88,7.82,2.64,-16,-2.74,stone,17)
      for(let i=0;i<7;i++){
        prism(8.84+i*.63,15.32,.48,1.86,-14,-2.94-i*.34,stone,17)
      }
      for(let i=0;i<9;i++){
        const j=-5.4+i*2.16
        prism(8.91,j,.23,.23,-3.3,-1.44,timber)
      }
      prism(8.92,3.24,.11,8.99,-1.84,-1.59,timber)
      // Fieldstone plinth, inset doors, clock faces and belfry louvers.
      prism(0,c,3.64,3.51,-17,-3.1,stone,17)
      prism(0,c,3.61,3.46,-3.1,7.9,ivory,8)
      prism(0,c,3.54,3.4,7.9,16.11,ivory,7)
      prism(0,c,3.45,3.37,16.11,24,ivory,6)
      prism(0,c,4.23,4.14,15.54,16.17,timber)
      prism(0,c,3.91,3.89,22.91,23.51,shadow)
      // Fine jambs are in the continuous facade material. At this range
      // stacking parallel patches would exceed the depth-buffer resolution.
      const marble=[.41,.331,.257]
      prism(0,c,4.16,4.05,-3.71,-2.63,stone,17)
      // Flared eave under a slender octagonal slate spire.
      for(let i=0;i<8;i++){
        const q=(i+.5)*PI*.25,r=q+PI*.25
        const p=(a,h,w)=>pt(w*cos(a),h,c+w*sin(a))
        const steel=tint([.035,.064,.078],.39+1.41*max(0,cos(q+1.47)))
        quad(p(q,23.73,5.81),p(r,23.73,5.81),p(r,25.94,3.64),p(q,25.94,3.64),tint(snow,.55+.56*max(0,cos(q+.37))))
        tri(p(q,25.94,3.64),p(r,25.94,3.64),pt(0,46.4,c),steel,16)
      }
      prism(0,c,.18,.18,45.72,48.52,[.79,.48,.168])
      prism(0,c,.89,.15,47.26,47.58,[.79,.48,.168])
      for(const sign of [-1,1]){
        for(let j=1;j<5;j++){
          prism(sign*(a+.17),b*(1.-j*.4),.56,.38,-9,9.41,tint(wood,.84))
          prism(sign*(a+.17),b*(1.-j*.4),.67,.48,-3.34,.01,stone,17)
          prism(sign*(a+.18),b*(1.-j*.4),.63,.45,8.57,9.08,marble)
        }
        prism(sign*(a-.1),-b+.4,.67,.64,-11,9.41,tint(wood,.91))
      }
      glowSpot(x+7,z-11,27,6.7,-.68,'#1832536a')
    }else if(!mobile&&!byre&&rand()>.13){
      const i=rand()<.5?-a*.47:a*.47,j=(rand()-.5)*b*1.26
      prism(i,j,.69,.78,eaves-1,ridge+.65,stone)
      prism(i,j,.87,.97,ridge+.57,ridge+.99,timber)
    }
  }
  if(outskirts!==undefined)seed=outskirts
  // Clusters of uneven conifers flank the church and shade the main road.
  let treeCount=0
  for(let i=0;i<(mobile?513:1132);i++){
    const d=695+rand()*463,[x,z]=map(d,(rand()-.5)*106)
    if(roads.some(([u,v])=>(u-x)**2+(v-z)**2<20)||plots.some(p=>(p.x-x)**2+(p.z-z)**2<(p.radius+1.05)**2))continue
    const h=surface(x,z),a=(3.42+rand()*9.57),phi=rand()*PI
    if(h> -110||h< -304)continue
    treeCount++
    const light=.52+.48*rand()
    spruce.tree(x,h,z,a,a*(.175+.043*phi),.46+.28*cos(phi+z*.14),.41+.21*sin(x*.03+z*.09),light,true)
    printTree(x,z,a,a*.208,phi)
    glowSpot(x,z,.31*a,.275*a,phi,'#1b3345a7')
  }
  spruce.finish()
  // In the evening the small pools of light lead from the meadows to
  // the steeple. Lanterns are part of the same static village draw.
  let posts=0
  for(let v=704;v<1158;v+=15.8+11.7*rand()){
    const [x,z]=map(v,axis(v)+3.2*(rand()<.74?-1:1))
    const h=surface(x,z)
    if(!isFinite(h)||h< -320||h> -120||plots.some(p=>(x-p.x)**2+(z-p.z)**2<p.radius**2))continue
    posts++
    const p=(u,f)=>[x+u,h+f,-z+u*.23]
    quad(p(-.112,-1.4),p(.112,-1.4),p(.112,3.84),p(-.112,3.84),shadow)
    quad(p(-.31,3.83),p(.31,3.83),p(.43,4.69),p(-.43,4.69),[2.11,.952,.246],18)
    tri(p(-.63,4.7),p(.63,4.7),p(0,5.17),tint(shadow,1.15))
    glowSpot(x,z,5.13,5.13,0,'#ffb855ae')
  }
  // One static light-space depth field for the village. The sun stays
  // fixed relative to this DEM. Projecting the actual roof triangles
  // also casts dormer and chimney shadows and lights the sloped roads
  // without a second forward pass each frame.
  const shadowSize=mobile?512:1024,coverage=shadowSize/640
  const shadowDepth=new Uint8Array(shadowSize*shadowSize)
  const projection=[]
  for(let i=0;i<site.length;i+=3){
    const h=site[i+1]
    projection.push([(site[i]+1.36*(h+239)+45)*coverage,(-site[i+2]-.53*(h+239)-550)*coverage,h+320])
  }
  for(let i=0;i<indices.length;i+=3){
    const tag=glow[indices[i]]
    if(tag===18)continue
    const [x,y,z]=projection[indices[i]],[bx,by,bz]=projection[indices[i+1]],[cx,cy,cz]=projection[indices[i+2]]
    const dx=bx-x,dy=by-y,du=cx-x,dv=cy-y,d=dx*dv-du*dy
    if(Math.abs(d)<.01)continue
    const x0=max(0,floor(min(x,bx,cx))),x1=min(shadowSize-1,floor(max(x,bx,cx)))
    const y0=max(0,floor(min(y,by,cy))),y1=min(shadowSize-1,floor(max(y,by,cy)))
    for(let t=y0;t<=y1;t++)for(let k=x0;k<=x1;k++){
      const u=((k+.5-x)*dv-(t+.5-y)*du)/d,v=((t+.5-y)*dx-(k+.5-x)*dy)/d
      if(u<0||v<0||u+v>1)continue
      const key=k+shadowSize*t
      shadowDepth[key]=min(255,max(shadowDepth[key],z+u*(bz-z)+v*(cz-z)+.5))
    }
  }
  const roofDepth=new T.DataTexture(shadowDepth,shadowSize,shadowSize,T.RedFormat)
  roofDepth.needsUpdate=true
  const cast=s=>{
    s.uniforms.roofDepth={value:roofDepth}
    s.vertexShader='varying vec3 sunPos;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 projected=vec2(position.x,-position.z)+vec2(1.36,-.53)*(position.y+239.);
      sunPos=vec3((projected+vec2(45.,-550.))/640.,position.y+320.);`)
    s.fragmentShader=`
      uniform sampler2D roofDepth;
      varying vec3 sunPos;
      float tap(vec2 shift){
        float h=texture2D(roofDepth,sunPos.xy+shift/${shadowSize}.).r*255.;
        return smoothstep(1.2,4.8,h-sunPos.z);
      }
      float shadowAtPoint(){
        return .25*(tap(vec2(.59,.21))+tap(vec2(-.21,.59))+tap(vec2(-.59,-.21))+tap(vec2(.21,-.59)));
      }
    `+s.fragmentShader
  }
  function buffer(p,ix){
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(ix)
    return geo
  }
  const patch=buffer(verts,ids)
  patch.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const mapTex=new T.CanvasTexture(sheet)
  mapTex.colorSpace=T.SRGBColorSpace;mapTex.anisotropy=4
  const contact=new T.MeshBasicMaterial({map:mapTex,transparent:true,depthWrite:false,polygonOffset:true,
    polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide,fog:false})
  contact.forceSinglePass=true
  contact.onBeforeCompile=s=>{
    cast(s)
    s.uniforms.twilight=sky.material.uniforms.dusk
    s.fragmentShader='uniform float twilight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float penumbra=shadowAtPoint()*.62;
      outgoingLight=mix(outgoingLight,vec3(.027,.056,.096),penumbra);
      diffuseColor.a=max(diffuseColor.a,penumbra);
      outgoingLight*=mix(vec3(1.),vec3(.22,.4,.61),twilight);
      #include <opaque_fragment>`)
  }
  const roadsMesh=new T.Mesh(patch,contact)
  roadsMesh.name='Bourg / terrain paths';crags.add(roadsMesh)
  const geo=buffer(site,indices)
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.setAttribute('lamp',new T.Float32BufferAttribute(glow,1))
  geo.setAttribute('facadeUV',new T.Float32BufferAttribute(tile,2))
  geo.setAttribute('blockID',new T.Float32BufferAttribute(blockIDs,2))
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
  m.addEventListener('dispose',()=>{roofDepth.dispose()})
  m.onBeforeCompile=s=>{
    cast(s)
    s.uniforms.twilight=sky.material.uniforms.dusk
    s.vertexShader='attribute vec2 facadeUV,blockID;varying vec2 localUV;flat varying vec2 blockCoord;attribute float lamp;varying float lighted;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlighted=lamp;localUV=facadeUV;blockCoord=blockID;')
    s.fragmentShader='uniform float twilight;varying vec2 localUV;flat varying vec2 blockCoord;varying float lighted;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float tag=floor(lighted+.5);
      bool portal=tag==21.;
      if(portal)tag=8.;
      float glow=0.;
      vec3 paint=outgoingLight;
      if(tag>=2. && tag<5.5){
        float rows=tag==2.?1.:(tag==5.?3.:2.);
        vec2 q=localUV*vec2(tag,rows);
        vec2 w=abs(fract(q)-vec2(.5,.43));
        vec2 footprint=fwidth(q);
        vec2 lod=clamp(.013+footprint*.46,.016,.24);
        float underPixel=smoothstep(.41,1.08,max(footprint.x,footprint.y));
        float aperture=(1.-smoothstep(.219-lod.x,.219+lod.x,w.x))*(1.-smoothstep(.246-lod.y,.246+lod.y,w.y));
        float pattern=fract(sin(dot(floor(q)+floor(blockCoord*2.),vec2(127.7,73.61)))*937.1);
        float lit=smoothstep(.49,.65,pattern);
        float closeUp=1.-smoothstep(.06,.21,lod.x);
        float trim=(1.-smoothstep(.303,.342,w.x))*(1.-smoothstep(.281,.318,w.y));
        float mullion=(.24+.76*smoothstep(.009,.031,w.x))*(.44+.56*smoothstep(.01,.024,w.y));
        float timber=fract(q.y*8.);
        paint*=1.-.28*closeUp*smoothstep(.77,.96,timber);
        paint*=1.-.42*closeUp*smoothstep(.424,.477,w.x);
        paint=mix(paint,vec3(.217,.191,.173),.67*(1.-smoothstep(.18,.22,localUV.y)));
        paint*=.52+.48*smoothstep(.01,.25,localUV.y);
        paint*=1.-.59*smoothstep(.78,.96,localUV.y);
        paint*=1.-.42*trim;
        float shutter=step(.286,w.x)*step(w.x,.413)*step(w.y,.261);
        paint*=1.-.44*shutter*closeUp;
        paint+=vec3(.152,.178,.21)*trim*(1.-smoothstep(.01,.033,abs(fract(q.y)-.19)))*closeUp;
        paint=mix(paint,vec3(.009,.018,.035)+.025*(.5-w.y),aperture);
        glow=lit*aperture*mix(1.,mullion,closeUp);
        paint+=vec3(1.51,.598,.104)*glow*(.77+pattern*.53);
        paint+=vec3(.152,.041,.009)*lit*trim;
        float windowSpill=exp(-5.1*(w.x*w.x+w.y*w.y));
        paint+=vec3(.097,.037,.006)*lit*windowSpill;
        // A pane smaller than a pixel should read as a steady amber
        // light, never a random twinkle across the whole facade.
        float average=fract(sin(dot(floor(blockCoord),vec2(66.1,17.2)))*133.21);
        float warmth=.052+.161*average;
        paint=mix(paint,outgoingLight*.69+vec3(1.52,.574,.097)*warmth,underPixel*.91);
        glow=mix(glow,warmth,underPixel*.91);
      }else if(tag==6.||tag==8.){
        vec2 ph=vec2(localUV.x-.5,localUV.y-(tag==8.?.795:.62));
        float span=length(vec2(ph.x,max(ph.y,0.)));
        float k=1.-smoothstep(.152,.195,span);
        if(ph.y<-.40)k=0.;
        paint*=.74+.26*smoothstep(.02,.14,min(localUV.x,1.-localUV.x));
        paint*=.67+.33*smoothstep(.002,.085,min(localUV.x,1.-localUV.x));
        paint=mix(paint,vec3(.013,.024,.049),k);
        glow=k*step(abs(ph.x),.11)*step(-.37,ph.y)*.69;
        if(tag==6.)glow*=.46+.58*step(.27,fract(ph.y*11.));
        glow*=(.27+.73*smoothstep(.009,.024,abs(ph.x)))*(.48+.52*smoothstep(.032,.116,abs(fract(localUV.y*13.)-.5)));
        paint+=vec3(1.,.414,.082)*glow;
      }else if(tag==7.){
        vec2 p=localUV-.5;float r=length(p);
        paint*=.68+.32*smoothstep(.01,.12,min(localUV.x,1.-localUV.x));
        paint=mix(paint,vec3(.016,.027,.047),1.-smoothstep(.246,.281,r));
        float rim=(1.-smoothstep(.015,.037,abs(r-.208)));
        paint+=vec3(.64,.37,.118)*rim;
        float mark=fract(atan(p.x,p.y)*1.90986+.5);
        float index=(1.-smoothstep(.026,.084,abs(mark-.5)))*(1.-smoothstep(.012,.028,abs(r-.163)));
        paint+=vec3(.74,.57,.366)*index;
        paint=mix(paint,vec3(.932,.693,.293),1.-smoothstep(.016,.038,r));
        if(max(abs(p.x),abs(p.y))<.17&&(abs(p.x)<.024&&p.y>0.||abs(p.y+p.x*.4)<.026&&p.x>0.))paint=vec3(.823,.714,.352);
      }else if(tag==15.){
        vec2 q=vec2(localUV.x*5.,localUV.y);
        vec2 p=vec2(fract(q.x)-.5,q.y-.655);
        float arch=length(vec2(p.x,max(p.y*2.11,0.)));
        float v=(1.-smoothstep(.172,.235,arch))*smoothstep(.285,.293,q.y);
        float edge=(1.-smoothstep(.243,.31,arch))*smoothstep(.231,.249,q.y);
        paint*=.69+.31*smoothstep(.12,.33,localUV.y)-.36*smoothstep(.81,.96,localUV.y);
        paint*=.71+.29*smoothstep(.01,.063,min(fract(q.x),1.-fract(q.x)));
        paint*=1.-.34*edge;
        paint=mix(paint,vec3(.012,.025,.036),v);
        glow=v*(.36+.39*smoothstep(.01,.099,abs(p.x)))*(.59+.41*step(.067,abs(p.y+.115)));
        float spine=smoothstep(.006,.025,abs(p.x))*.71+.29;
        float bar=.41+.59*smoothstep(.035,.12,abs(fract(q.y*11.+.12)-.5));
        glow*=bar*spine;
        paint+=vec3(1.31,.468,.092)*glow;
      }else if(tag==16.){
        float slate=floor(localUV.y*33.);
        paint*=.84+.201*fract(localUV.y*33.);
        paint*=.78+.22*smoothstep(.01,.109,fract(localUV.x*11.+.5*slate));
        paint+=vec3(.067,.063,.056)*smoothstep(.739,.983,localUV.y);
        paint+=vec3(.037,.06,.074)*(1.-smoothstep(.009,.045,min(localUV.x,1.-localUV.x)));
      }else if(tag==17.){
        vec2 q=localUV*vec2(10.,17.);
        q.x+=.5*mod(floor(q.y),2.);
        vec2 m=fract(q);
        float blockValue=fract(sin(dot(floor(q),vec2(49.31,167.7)))*973.2);
        paint*=.57+.43*blockValue;
        paint*=.72+.28*smoothstep(.0,.173,min(m.x,m.y));
        paint*=.36+.64*smoothstep(.36,1.,localUV.y);
      }else if(tag==18.){
        glow=.94;
      }else if(tag==19.||tag==20.){
        vec2 f=abs(localUV-vec2(.5,tag==19.?.31:.53));
        float frame=tag==19.?.094:.27;
        float glass=(1.-smoothstep(frame*.73,frame,f.x))*(1.-smoothstep(.156,.263,f.y));
        paint=mix(paint,vec3(.01,.022,.032),glass);
        glow=step(.49,fract(blockCoord.x*.3))*glass;
        paint+=vec3(1.12,.479,.104)*glow;
      }else if(tag==12.){
        paint*=.71+.241*localUV.y+.12*smoothstep(.73,1.,localUV.x);
        float flurry=.48*sin(11.*localUV.x+5.*localUV.y+blockCoord.x)+.52*cos(7.*localUV.y-10.*localUV.x);
        paint*=1.+.051*flurry;
        float rafter=smoothstep(.45,.64,fract(localUV.x*11.));
        paint*=1.-.061*rafter*(1.-smoothstep(.016,.08,fwidth(localUV.x)));
        paint+=vec3(.052,.063,.091)*(1.-smoothstep(.01,.079,localUV.y));
        paint+=vec3(.108,.086,.054)*smoothstep(.89,1.,localUV.y);
      }else if(tag==13.){
        paint*=.28+1.04*smoothstep(.06,.37,fract(localUV.x*14.));
        paint*=.76+.24*smoothstep(.76,.81,localUV.y);
      }
      if(tag==6.||tag==7.||tag==8.){
        float corner=min(localUV.x,1.-localUV.x);
        float course=min(localUV.y,1.-localUV.y);
        float stone=1.-smoothstep(.091,.113,corner);
        float bead=1.-smoothstep(.023,.057,course);
        float joint=smoothstep(.806,.942,fract(ceil(13.+tag)*localUV.y));
        paint*=1.-.218*stone-.15*bead-.19*stone*joint;
        paint+=vec3(.043,.039,.032)*stone;
        paint*=.77+.23*smoothstep(.01,.131,course);
        paint*=.84+.16*smoothstep(.004,.023,abs(corner-.118));
        if(portal){
          float u=abs(localUV.x-.5),a=localUV.y-.333;
          float door=length(vec2(u,max(a,0.)*1.4));
          float frame=1.-smoothstep(.216,.234,door);
          float hole=1.-smoothstep(.155,.172,door);
          paint=mix(paint,vec3(.154,.096,.061)*(.64+.36*fract(localUV.y*17.)),frame);
          paint=mix(paint,vec3(.093,.044,.023)*(.74+.26*fract(localUV.x*32.)),hole);
          paint*=1.-.56*hole*(1.-smoothstep(.005,.024,u));
          glow*=1.-frame;
          float knob=length(vec2(u-.04,a+.102));
          paint+=vec3(.972,.529,.108)*(1.-smoothstep(.007,.023,knob));
        }
      }
      paint*=mix(vec3(1.),vec3(.47,.58,.76),shadowAtPoint()*(1.-glow));
      paint+=vec3(.097,.038,.009)*glow;
      float density=.137+.167*smoothstep(610.,1198.,1./gl_FragCoord.w);
      vec3 color=mix(paint,vec3(.124,.203,.334),density*(1.-.33*glow));
      color*=mix(vec3(1.),vec3(.23,.38,.66),twilight*(1.-glow));
      outgoingLight=color*(1.+twilight*glow*.83);
      #include <opaque_fragment>`)
  }
  const village=new T.Mesh(geo,m);village.name='Bourg / hamlets'
  village.userData={homes:plots.length,pines:treeCount,lanterns:posts,inns:plots.filter(p=>p.inn).length,
    barns:plots.filter(p=>p.byre).length,church:plots.find(p=>p.hall)}
  crags.add(village)
}

// Build a shared map of snow corridors, mixed stands and projected shadows.
// It is indexed in horizontal DEM metres, so every crown and its snowprint
// follow the same relief through the descent and through the blue hour.
function basinForest(T,crags,mobile,sky,y,width,rows,step,plots,spruce,printTree){
  const {sin,cos,floor,max,min,abs,sqrt,PI}=Math
  let key=8971311
  const rand=()=>((key=Math.imul(1664525,key)+1013904223>>>0)/4294967296)
  const sat=t=>max(0,min(1,t)),smooth=t=>(t=sat(t),t*t*(3-2*t))
  const h=Float32Array.from({length:65536},()=>rand()*2-1)
  function noise(x,z){
    const i=floor(x),j=floor(z),u=smooth(x-i),v=smooth(z-j)
    const a=i&255,b=(i+1)&255,c=(j&255)*256,d=((j+1)&255)*256
    return (1-v)*((1-u)*h[a+c]+u*h[b+c])+v*((1-u)*h[a+d]+u*h[b+d])
  }
  const scale=mobile?4:3,W=3072/scale,H=1536/scale,pixels=new Uint8Array(W*H*4)
  const address=(x,z)=>4*(floor((x+1536)/scale)+W*floor((z-232)/scale))
  // Two grades of slope fall towards either side of a branching creek.
  // Disturb the bank even in the close church camera, keep the valley's
  // long S-bend intact and let forest fingers separate hayfields.
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=(i+.5)*scale-1536,z=232+(j+.5)*scale,k=(i+j*W)*4
    const u=.9818*x-.19*z,v=.19*x+.9818*z
    const run=u-42-74*sin((v-756)*.008)-32*cos(v*.013)
    const basin=noise(u*.005,v*.007),rain=noise(.021*u,.014*v)
    const finger=noise(.046*u+.028*v,.055*v),sapling=noise(.104*u,.109*v)
    const wind=basin+.41*rain+.21*finger+.133*sapling
    const bars=run+9*rain+5*finger+3*sapling
    const town=smooth((abs(bars)-43-22*basin-9*rain-8*finger)/43)
    const drain=abs(u-238+95*sin(.005*v)+11*rain+6*finger+2.5*sapling)
    const lane=smooth((drain-4-8*basin)/16)
    const meadow=smooth((.21+wind)*2.2)*smooth((616-abs(u))/111)
    const branch=abs(v-785-.32*u-37*sin(.009*u)-9*rain-4*finger-2*sapling)
    const field=smooth((branch-5+6*rain)/15)
    const gap=min(lane,field)
    const hay=1-smooth((sqrt(((u-209)*.76)**2+((v-912)*1.04)**2)+wind*11-30)/36)
    const fold=1-smooth((sqrt(((u+26)*.84)**2+((v-953)*1.17)**2)+wind*14-24)/31)
    const density=smooth(.56+.72*wind+.39*noise(x*.031,z*.029))
    const thinning=smooth((.99+wind)*2.23)
    pixels[k]=255*sat((.16+.84*density)*thinning*gap*town*(1-hay)*(1-fold))
    pixels[k+1]=255*max(1-gap,1-town,1-thinning,hay,fold,.46*(1-meadow))
    pixels[k+3]=255*sat(.51+.33*basin+.20*finger+.21*rain)
  }
  const vertex=[],uv=[],tones=[],faces=[]
  // Sample the same pendant sprays as the radial firs. Wind, exposure,
  // limb order and snow depth are independent for every silhouette.
  const canvas=document.createElement('canvas')
  const cell=mobile?128:240,high=mobile?188:352,branches=spruce.branches,unit=branches.width/6
  canvas.width=cell*8;canvas.height=high*4
  const g=canvas.getContext('2d')
  let seed=17021
  const sample=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let n=0;n<32;n++){
    const load=.08+.213*floor(n/8),kind=n%8
    const bend=(sample()-.5)*.126,wind=sample()*PI,root=sample()*6.28
    const sway=sample()*.018
    const rise=[.704,.589,.743,.662,.655,.693,.75,.619][kind]
    const width=[.69,1.04,.93,.632,.857,.82,.63,1.08][kind]
    const limbs=[]
    for(let q=0;q<11;q++){
      const t=(q+.3+sample()*.56)/11,top=.02+rise*t
      const x=bend*(1-top)+sway*cos(wind+top*7.)
      const body=(.046+.93*t**width)*(.84+.14*sin(20*t+wind))
      for(let j=0;j<6;j++){
        const a=root+2.39996*q+j*PI/3+(sample()-.5)*.6,c=cos(a),s=sin(a)
        const w=.48*body*(.69+.62*sample())
        const d=(.02+.105*t)*(.47+sample()*.82+.46*load)
        const tail=(.076+.073*t)*(.8+.52*sample())
        const yaw=(sample()<.46?1:-1)*(.29+.28*sample())*w
        const tile=min(22,6*max(0,min(3,floor(load*4+sample()*1.76-.88)))+floor(sample()*6))
        const dx=c*w,dy=d+s*w*.091,tx=-s*yaw,ty=tail+cos(a)*yaw*.074
        limbs.push({x,top,dx,dy,tx,ty,tile,order:s*w-.3*top})
      }
    }
    g.save()
    g.translate(n%8*cell,floor(n/8)*high)
    g.scale(cell,high)
    g.beginPath();g.rect(.018,.011,.964,.979);g.clip()
    g.fillStyle='#43392f';g.beginPath();g.moveTo(.477,.977);g.lineTo(.5+bend,.013);g.lineTo(.522,.977);g.fill()
    for(const {x,top,dx,dy,tx,ty,tile} of limbs.sort((a,b)=>a.order-b.order)){
      g.save();g.transform(dx,dy,tx,ty,.5+x,top)
      g.drawImage(branches,(tile%6+.022)*unit,(floor(tile/6)+.022)*unit*.75,.956*unit,.717*unit,0,0,1,1)
      g.restore()
    }
    const shade=g.createLinearGradient(.09,.03,.85,.69)
    shade.addColorStop(0,'#192f4200');shade.addColorStop(.51,'#14273916');shade.addColorStop(1,'#11243d70')
    g.globalCompositeOperation='source-atop';g.fillStyle=shade;g.fillRect(0,0,1,1)
    g.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  
const height=(i,j)=>y.getInt16((j*width+i)*2,true)/32
  const survey=mobile?36500:134000
  let detailed=0
  for(let k=0;k<survey;k++){
    // Bias samples towards the inhabited basin, with the same distribution
    // on the low tier and fewer, wider forms in each stand there.
    const main=k<survey*.52
    const i=main?408+rand()*289:209+rand()*616,j=main?42+rand()*88:40+rand()*117
    const di=!mobile&&i>=416&&i<690?1:step,dj=!mobile&&j>=134&&j<202?1:step
    const m=floor(i/di)*di,n=floor(j/dj)*dj,f=(i-m)/di,t=(j-n)/dj
    const a=i*4.8/(width-1)-2.4,r=65+2665*j/(rows-1)
    const cs=cos(a),sn=sin(a),x=r*sn,z=r*cs
    if(z<=236||z>=1760||abs(x)>1531)continue
    const idx=address(x,z),vigor=pixels[idx]/255,wet=pixels[idx+3]/255
    if(rand()>vigor)continue
    const p=height(m,n),q=height(m+di,n),u=height(m,n+dj),v=height(m+di,n+dj)
    const root=p*(1-max(f,t))+v*min(f,t)+q*max(0,f-t)+u*max(0,t-f)
    const slope=((u-p+v-q)/(20.82*dj))**2+((q-p+v-u)/(r*.009375*di))**2
    const climate=smooth((-root-20+78*(wet-.5)+15*noise(x*.05,z*.036))/66)*smooth((root+318)/32)*smooth((1.33-slope)*1.19)
    if(rand()>climate*climate)continue
    if(x>30&&x<455&&z>585&&z<1225&&pixels[idx+1]>88&&plots.some(p=>(p.x-x)**2+(p.z-z)**2<(p.radius+2.6)**2))continue
    const size=(3.8+8.7*sqrt(rand()))*(.52+.69*wet)*(.45+.56*climate)*(.68+.47*vigor)*(mobile?1.37:1)
    const side=size*(.185+.13*rand()),dx=cs*side,dz=sn*side
    const snow=sat(.276+.37*(1-climate)+.53*(1-wet)+.87*(rand()-.5))
    const col=floor(rand()*8)*.125+.0025,row=(3-min(3,floor(snow*4)))*.25+.004
    const sun=sat(.43+(q-p+v-u)/(r*.009375*di)*.74+.4*(wet-.5))
    const luma=(.68+rand()*.84)*(.56+1.11*sun)
    const alpine=smooth((root+156+43*(wet-.43))/105)*smooth((sun-.38)*2.1)
    const zone=((x-z*.292)/148)**2+((z-829)/177)**2
    if(zone<1.09+cos(x*55+z*91)*.26&&size>7.4&&detailed<(mobile?296:1520)){
      detailed++
      spruce.tree(x,root,z,size,side,snow,sun,luma*.72)
    }else{
      const b=vertex.length/3
      vertex.push(x-dx,root-.071*size,-z-dz,x+dx,root-.071*size,-z+dz,x+dx,root+size,-z+dz,x-dx,root+size,-z-dz)
      faces.push(b,b+1,b+2,b,b+2,b+3)
      uv.push(col,row,col+.12,row,col+.12,row+.242,col,row+.242)
      for(let c=0;c<4;c++){
        const w=luma*(c<2?.29:1.14)
        tones.push(w*(.59+.91*sun+.93*alpine),w*(.79+.22*sun+.32*alpine),w*(1.13-.21*sun))
      }
    }
    printTree(x,z,size,side,x+z)
    // Ground contact and tapered shadow, written once at load time.
    const reach=size*(1.04+.78*sun),length=1+floor(reach/scale)
    for(let j=0;j<=length;j++){
      const t=j/length,id=address(x+t*reach,z-.43*t*reach)+2,weight=1-t*.76
      const span=side*weight/scale
      for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++){
        const a=id+4*(q+p*W)
        const dark=(150+15*sun)*weight*min(1,1.07-(q*q+p*p)/(.94+span*span))
        if(pixels[a]<dark)pixels[a]=dark
      }
    }
  }
  const under=new T.DataTexture(pixels,W,H,T.RGBAFormat)
  under.magFilter=T.LinearFilter;under.minFilter=T.LinearMipmapLinearFilter;under.generateMipmaps=true;under.needsUpdate=true
  const previous=crags.material.onBeforeCompile
  crags.material.onBeforeCompile=s=>{
    previous(s)
    s.uniforms.canopyShade={value:under}
    s.fragmentShader='uniform sampler2D canopyShade;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 land=vec2(p.x+1536.,-p.z-232.)/vec2(3072.,1536.);
      vec4 eco=texture2D(canopyShade,land);
      float wetness=eco.a-.5;
      float edge=smoothstep(0.,.051,min(min(land.x,land.y),min(1.-land.x,1.-land.y)));
      float tide=(1.-smoothstep(-119.,-45.,p.y-wetness*57.))*smoothstep(-335.,-277.,p.y);
      vec3 blue=mix(vec3(1.),vec3(.22,.377,.61),dusk);
      vec3 bank=vec3(.180,.263,.411)*(.99+.31*wetness+rough)*blue;
      vec3 wood=vec3(.027,.057,.096)*(.96+.76*wetness+rough)*blue;
      vec3 floorColor=mix(bank,wood,smoothstep(.027,.623,eco.r)*.82);
      vec2 runout=vec2(p.x+p.y*.17,-p.z-.31*p.y);
      vec3 brush=mix(outgoingLight,floorColor,.558+.24*max(eco.g,eco.r));
      vec4 sift=texture2D(erosion,runout*.035);
      brush*=.918+.179*sift.g+.135*(sift.b-.5);
      brush=mix(brush,wood,eco.b*.79);
      outgoingLight=mix(outgoingLight,brush,edge*tide);
      #include <opaque_fragment>`)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertex,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));geo.setIndex(faces)
  const mat=new T.MeshBasicMaterial({map:tex,vertexColors:true,alphaTest:.243,fog:false})
  mat.addEventListener('dispose',()=>under.dispose())
  mat.onBeforeCompile=s=>{
    s.uniforms.phase=sky.material.uniforms.dusk
    s.vertexShader='varying vec3 firWorld;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfirWorld=position;')
    s.fragmentShader='uniform float phase;varying vec3 firWorld;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float haze=.166+.22*smoothstep(641.,1630.,1./gl_FragCoord.w);
      float flank=smoothstep(-237.,-78.,firWorld.y);
      float ray=smoothstep(.28,.55,-normalize(firWorld.xz).x);
      float light=flank*smoothstep(.09,.72,vColor.r-vColor.g*.68);
      vec3 needles=outgoingLight*.51+vec3(.007,.014,.023)*vColor;
      needles+=vec3(.036,.018,.004)*light+vec3(.073,.043,.021)*ray*(.47+flank);
      outgoingLight=mix(needles,vec3(.132,.227,.367),haze)*mix(vec3(1.),vec3(.22,.38,.61),phase);
      #include <opaque_fragment>`)
  }
  const grove=new T.Mesh(geo,mat)
  grove.name='Tree line / mountain basin';crags.add(grove)
}

// The primary stand uses radial, hanging branches. Beyond the near-facing
// shoulder the same arm atlas is projected into a lower-cost crown canopy.
// Each height band retains its own depth, light and ice exposure.
function winterGrove(T,parent,sky,low){
  const {sin,cos,floor,abs,min,max,sqrt,PI}=Math
  let key=703959
  const rand=()=>((key=Math.imul(1664525,key)+1013904223>>>0)/4294967296)
  const branches=document.createElement('canvas')
  const stride=low?96:192
  branches.width=stride*6;branches.height=stride*.75*4
  const g=branches.getContext('2d')
  const stroke=(x,y,x1,y1,w,color)=>{
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke()
  }
  if(low)g.scale(.5,.5)
  g.lineCap='round'
  for(let n=0;n<23;n++){
    g.save();g.translate((n%6)*192,floor(n/6)*144)
    g.beginPath();g.rect(4,3,184,138);g.clip()
    const frost=[.04,.25,.53,.85][floor(n/6)]
    const curl=rand()*12,shade=rand()>.42
    const base=t=>29-7*t-7*t*t+curl*sin(t*PI)
    const green=['#142224','#162923','#202e29','#28362c','#384534','#45513b','#586342']
    const snow=['#576f84','#8ca4b4','#b8c8d3','#e0ecf1','#fffdf2']
    for(let j=0;j<10;j++)stroke(4+j*17,base(j/10),21+j*17,base((j+1)/10),7-j*.45,'#594630')
    for(let j=19;j>=0;j--){
      const t=(j+rand())*.046,x0=4+t*166,y0=base(t)
      const depth=(34+rand()*74)*(1-.85*t*t),span=min(169-x0,depth*(rand()*.69+.16))
      const turn=rand()<.2?-1:1,snowy=rand()<frost
      const tip=f=>[x0+span*turn*f+sin(f*PI)*.12*depth,y0+depth*f-7*f*f]
      const [x1,y1]=tip(1)
      stroke(x0,y0,x1,y1,4.8,'#282a1c')
      for(let m=13;m>=0;m--){
        const u=(m+rand())/14,p=tip(u),s=m%2?1:-1
        const h=(6+rand()*18)*(1-u*.39),l=s*h
        const ink=green[floor(rand()*3+u*2+(shade?0:1))]
        stroke(p[0],p[1],p[0]+l,p[1]+h*.82,3.4,ink)
        for(let i=0;i<6;i++){
          const f=i/6,a=p[0]+l*f,b=p[1]+h*.82*f
          stroke(a,b,a+s*(3+rand()*7),b+rand()*11-3,1.45,ink)
        }
      }
      if(snowy){
        const stretch=.23+frost*rand()*.75
        for(let j=0;j<9;j++){
          const [x,y]=tip(stretch*j/9),r=(2+frost*5.3)*(1-.36*j/9)*(.61+rand()*.86)
          stroke(x,y,x+r,y+r*.72,r*1.78,snow[0])
          stroke(x,y-r*.53,x+.62*r,y+r*.35,r*1.51,snow[1+floor(rand()*2)])
          if(rand()>.28)stroke(x,y-r,x+.64*r,y-r*.55,r*.65,snow[2+floor(rand()*3)])
        }
      }
    }
    for(let i=0;i<26;i++){
      const t=i/26,x=5+t*167,y=base(t)+rand()*5
      if(rand()>.27+.81*frost)continue
      const r=(4+rand()*12)*(.36+frost*.64)
      stroke(x,y,x+7,y+3,r*1.29,snow[1])
      stroke(x,y-2,x+9,y-1,r,snow[2+floor(rand()*2)])
      if(rand()<.74)stroke(x,y-r*.49,x+8,y-r*.45,r*.4,snow[3+floor(rand()*2)])
    }
    g.restore()
  }
  g.fillStyle='#605040';g.fillRect(964,435,181,136)
  for(let i=0;i<96;i++){
    const x=968+rand()*170,y=440+rand()*95
    stroke(x,y,x+1,y+rand()*33,2,rand()<.5?'#403628':'#796550')
  }
  // Each bough emerges in 3D, droops under snow and sweeps outward,
  // with no billboard rotation on a sideways pass.
  const local=[],uv=[],colors=[],indices=[]
  const sheets=(x,y,z,dx,dy,dz,tx,ty,tz,leaf,r,g,b)=>{
    const k=local.length/3
    local.push(x,y,z,x+dx,y+dy,z+dz,x+dx+tx,y+dy+ty,z+dz+tz,x+tx,y+ty,z+tz)
    const u=(leaf%6+.024)/6,v=1-(floor(leaf/6)+.024)/4
    uv.push(u,v,u+.159,v,u+.159,v-.238,u,v-.238)
    indices.push(k,k+1,k+2,k,k+2,k+3)
    for(const s of [.74,1.12,1,.46])colors.push(r*s,g*s,b*s)
  }
  let count=0
  const tree=(x,y,z,h,r,load,sun,scale,road=false)=>{
    count++
    const phase=rand()*2*PI
    const layers=low?5:road?9:8
    const lean=.035*h*(rand()-.5),leader=.018*h*(rand()-.5)
    const tap=.017*h*(.82+.57*rand())
    // A tapered three-sided trunk has real thickness, including its foot.
    for(let i=0;i<3;i++){
      const a=phase+i*PI*2/3,b=a+PI*2/3
      const f=(.47+.16*cos(a))*(.81+sun*.65)
      const ix=local.length/3
      local.push(x+tap*cos(a),y-h*.06,-z+tap*sin(a),x+tap*cos(b),y-h*.06,-z+tap*sin(b),x+lean,y+h,-z+leader)
      colors.push(.42*f,.39*f,.38*f,.58*f,.52*f,.51*f,1.21*f,.91*f,.68*f)
      uv.push(.84,.01,.99,.01,.91,.24);indices.push(ix,ix+1,ix+2)
    }
    // A close pair of axial shoots carries the leader above the final
    // boughs. Their lengths bridge sparse levels on wind-bent larches.
    const axial=(yaw,n)=>{
      const w=h*.029,c=cos(yaw),s=sin(yaw)
      sheets(x+lean*.819,y+h*.847,-z+leader*.819,lean*.181,h*.159,leader*.181,w*c,-w*.14,w*s,n,.41,.49,.58)
    }
    axial(phase,(count%6)+6)
    axial(phase+PI,count%6)
    const rise=.62+.185*rand(),width=.61+.38*rand(),spacing=rand()*2*PI
    for(let q=0;q<layers;q++){
      const t=(q+rand()*.51+.24)/layers
      const k=.987-rise*t
      const body=(.033+.97*t**width)*(.93+.12*sin(18*t+spacing))
      const crown=r*body
      const arms=low?3:q<5?4:5
      for(let j=0;j<arms;j++){
        const a=phase+q*2.399963+j*2*PI/arms+(rand()-.5)*.63
        const c=cos(a),s=sin(a),w=crown*(.77+.47*rand())
        const d=h*(.039+.078*t)*(.43+.79*rand()+load*.53)
        const tail=h*(.068+.105*t)*(.81+.49*rand())*(low?1.29:1)
        const yaw=(rand()<.5?1:-1)*(.27+.42*rand())*w
        const tile=min(22,6*max(0,min(3,floor(load*4+rand()*1.72-.88)))+floor(rand()*6))
        const wind=max(0,-c*.973-s*.23)
        const light=(.39+.57*k)*(.56+sun*.51+wind*(.10+sun*.48))*scale
        sheets(x+lean*k,y+h*k,-z+leader*k,w*c,-d,w*s,-yaw*s,-tail,yaw*c,tile,
          light*(.59+sun*.38+wind*sun*.59),light*(.74+sun*.26),light*(1-.067*sun))
      }
    }
  }
  function finish(){
    const atlas=new T.CanvasTexture(branches)
    atlas.colorSpace=T.SRGBColorSpace
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(local,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices)
    const mat=new T.MeshBasicMaterial({map:atlas,alphaTest:.221,vertexColors:true,side:T.DoubleSide,fog:false})
    mat.onBeforeCompile=s=>{
      s.uniforms.phase=sky.material.uniforms.dusk
      s.fragmentShader='uniform float phase;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float haze=.146+.227*smoothstep(625.,1608.,1./gl_FragCoord.w);
        vec3 branch=outgoingLight*.575+vec3(.008,.017,.026)*vColor;
        outgoingLight=mix(branch,vec3(.132,.227,.367),haze)*mix(vec3(1.),vec3(.22,.38,.61),phase);
        #include <opaque_fragment>`)
    }
    const grove=new T.Mesh(geo,mat)
    grove.name='Bourg / radial firs';grove.userData={trees:count};parent.add(grove)
  }
  return {tree,finish,branches}
}

