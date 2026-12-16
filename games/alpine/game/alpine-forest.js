// Every tree has a fixed root in world space. Forks and snow sit on folded
// whorls around the trunk, so passing a tree exposes its other side.
export function createForest(T, scene, terrain, centre, seed = 1701, mobile = false, narrows = ()=>0) {
  const {sin,cos,abs,pow,min,max,floor,PI} = Math
  const tau = PI*2
  const stream = sign => {
    let s = ((seed|0)^Math.imul(sign,0x9e3779b1))>>>0
    return () => ((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
  }
  const R = stream(7)
  const resources = new Set()
  function own(object){resources.add(object);return object}
  function texture(image){
    const tex=own(new T.CanvasTexture(image))
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=4
    return tex
  }
  function canvas(w,h){
    const sheet=document.createElement('canvas')
    sheet.width=w;sheet.height=h
    return sheet
  }

  // Neutral-blue shade, warm upper edges. Six different snow loads share
  // a single atlas. Opaque texels at the top are reserved for solid bark.
  function boughs(){
    const sheet=canvas(1024,1024),g=sheet.getContext('2d')
    const stroke=(x,y,u,v,w,c)=>{
      g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke()
    }
    function mound(x,y,u,v,size){
      const a=Math.atan2(v-y,u-x)
      const length=Math.hypot(u-x,v-y)
      g.save();g.translate(x,y);g.rotate(a)
      g.fillStyle='#6f8395'
      g.beginPath();g.ellipse(length*.48,0,length*.57,size,0,0,tau);g.fill()
      g.fillStyle='#c5d7e4'
      g.beginPath();g.ellipse(length*.47,-size*.25,length*.55,size*.86,0,0,tau);g.fill()
      g.fillStyle='#fcf5ec'
      g.beginPath();g.ellipse(length*.40,-size*.56,length*.46,size*.5,0,0,tau);g.fill()
      g.restore()
    }
    g.lineCap='round'
    for(let tile=0;tile<6;tile++){
      g.save()
      g.translate((tile%2)*512+256,floor(tile/2)*330+34)
      g.beginPath();g.rect(-250,0,500,320);g.clip()
      const green=['#112b35','#203e43','#35555b','#466667','#527070']
      const load=tile===0?.2:tile===3?.44:.57+.31*R()
      const offset=R()*40-20
      const centre=t=>sin(t*5)*15+offset*t
      stroke(0,0,centre(.92),271,25,'#2b3d40')
      for(let i=0;i<29;i++){
        const side=i%2?1:-1
        const v=i/29, x=centre(v), y=6+241*v+R()*5
        const spread=(.86+R()*.16)*pow(1-v,.53)
        const u=x+side*(26+175*spread)
        const tip=min(294,y+41+R()*50)
        const heavy=R()<load
        stroke(x,y,u,tip,13,green[0])
        for(let k=0;k<11;k++){
          const t=k/11
          const ax=x+(u-x)*t,ay=y+(tip-y)*t+sin(t*PI)*11
          const bx=ax+side*(7+R()*36),by=ay+(18+R()*41)*(1-t*.6)
          stroke(ax,ay,bx,by,8+R()*7,green[1+floor(R()*3)])
          for(let n=0;n<9;n++){
            const q=R(),ex=ax+(bx-ax)*q,ey=ay+(by-ay)*q
            stroke(ex,ey,ex+side*(R()-.28)*36,ey+7+R()*28,1.6+R()*3,green[floor(R()*5)])
          }
          if(heavy&&R()>.35)mound(ax,ay,bx,by-12,4+R()*6)
        }
        if(heavy){
          const n=6+floor(spread*5)
          for(let b=0;b<n;b++){
            const t=b/n
            const ax=x+(u-x)*t,ay=y+(tip-y)*t+sin(t*PI)*11
            if(R()>.12)mound(ax,ay,ax+(u-x)*1.8/n,ay+(tip-y)/n+5,6+R()*10)
          }
        }
      }
      g.restore()
    }
    g.fillStyle='#ffffff';g.fillRect(0,0,128,30)
    return texture(sheet)
  }
  const canopyMat=own(new T.MeshLambertMaterial({
    map:boughs(),side:T.DoubleSide,alphaTest:.32,vertexColors:true
  }))
  canopyMat.shadowSide=T.DoubleSide

  function shape(){
    const p=[],uv=[],c=[],faces=[]
    return {
      vertex(x,y,z,u,v,r,g,b){
        p.push(x,y,z);uv.push(u,v);c.push(r,g,b);return p.length/3-1
      },
      quad(a,b,d,e){faces.push(a,b,d,b,e,d)},
      triangle(a,b,d){faces.push(a,b,d)},
      build(){
        const geom=own(new T.BufferGeometry())
        for(const [name,array,size] of [['position',p,3],['color',c,3],['uv',uv,2]]){
          geom.setAttribute(name,new T.Float32BufferAttribute(array,size))
        }
        geom.setIndex(faces);geom.computeVertexNormals();geom.computeBoundingSphere()
        return geom
      }
    }
  }

  function fir(variant, far){
    const R=stream(320+variant)
    const s=shape(), trunk=[]
    const lean=(R()-.5)*.046
    const levels=variant?11:9
    // Tapered, fluted trunk with a buried foot and an irregular treetop.
    for(let k=0;k<=2;k++){
      const h=[-.14,.36,1.01][k],radius=[.021,.012,.0018][k]
      for(let j=0;j<8;j++){
        const a=j*tau/8,light=.75+R()*.32
        trunk.push(s.vertex(lean*h+radius*cos(a),h,radius*sin(a),.062,.985,
          light*.095,light*.067,light*.061))
      }
      if(k){
        for(let j=0;j<8;j++){
          const prev=(j+7)%8+(k-1)*8,cur=j+(k-1)*8
          s.quad(trunk[prev],trunk[prev+8],trunk[cur],trunk[cur+8])
        }
      }
    }
    const widen=variant?.194:.237
    for(let tier=0;tier<levels;tier++){
      const f=tier/(levels-1), base=.245+.755*f
      const reach=widen*pow(1-f,.77)+.022
      const count=5-(tier===levels-1?2:0)
      const start=R()*tau
      for(let b=0;b<count;b++){
        const a=start+b*tau/count+.39*(R()-.5)
        const axial=cos(a),lateral=sin(a)
        const length=reach*(.79+R()*.33)
        const droop=(.042+length*.44)*(.89+R()*.23)
        const origin=base+(R()-.5)*.039
        const twist=(R()-.5)*.42
        const tile=floor(R()*6)
        const light=(.67+R()*.28)*(.72+.3*f)
        const grid=[]
        for(let i=0;i<3;i++){
          const t=i*.5,rad=length*t
          for(let j=-1;j<2;j++){
            const wing=j*length*(i===0?.22:i===1?.68:.65)+rad*t*twist
            const rise=origin-droop*(t*.92+.17*sin(t*PI)+abs(j)*(.18+.15*t))+.006*R()
            const u=((tile%2)*512+256+j*247)/1024
            const v=1-(floor(tile/2)*330+34+t*314)/1024
            const m=light*(i===0?.46:i===1?.92:1.18)*(j===0?1:.85)
            grid.push(s.vertex(lean*origin+rad*axial-wing*lateral,rise,rad*lateral+wing*axial,u,v,m,m,m))
          }
        }
        if(far){
          for(const j of [0,3])s.quad(grid[j],grid[j+2],grid[j+3],grid[j+5])
        }else{
          for(const j of [0,1,3,4])s.quad(grid[j],grid[j+1],grid[j+3],grid[j+4])
        }
      }
    }
    return s.build()
  }

  // Pack relief, wind loading and mineral tone into a single repeating tile.
  // Warp the two fault systems before cutting the seams; straight, evenly
  // spaced cracks make the face look like masonry at the side of the run.
  function granite(){
    const n=512, pixels=new Uint8Array(n*n*4)
    const lattice=Float32Array.from({length:256*256},()=>R()-.5)
    function noise(x,y,w,h){
      x*=w;y*=h
      const i=floor(x),j=floor(y)
      const a=i&(w-1),b=(i+1)&(w-1),c=(j&(h-1))<<8,d=((j+1)&(h-1))<<8
      x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y)
      return (1-y)*((1-x)*lattice[c+a]+x*lattice[c+b])+y*((1-x)*lattice[d+a]+x*lattice[d+b])
    }
    const byte=x=>max(0,min(255,x*255))
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const k=4*(i+j*n),u=i/n,v=j/n
      const grain=noise(u,v,256,256),block=noise(u,v,8,4)
      const talus=noise(v,u,32,32)+.53*noise(u,v,128,64)
      const x=u+.094*block+.014*talus+.002*grain
      const y=v+.066*noise(u,v,4,8)+.018*talus+.003*grain
      const slab=noise(x,y,16,8),shale=noise(x,y,16,64)
      const joint=max(0,1-abs(slab)*24)*(.61+.71*block)
      const bedding=max(0,1-abs(noise(x,y,8,32))*19)*(.54+shale)
      const fault=joint+.82*bedding
      const mass=.36*block+.46*slab+.28*shale+.25*talus+.17*grain
      pixels[k]=byte(.53+mass-.34*fault)
      pixels[k+1]=byte(.49+.52*noise(x,y,32,16)+.32*talus+.20*grain-.17*fault)
      pixels[k+2]=byte(.55+1.23*mass+.12*(R()-.5)-.51*fault)
      pixels[k+3]=255
    }
    const tex=own(new T.DataTexture(pixels,n,n,T.RGBAFormat))
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
    tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
    tex.anisotropy=4;tex.needsUpdate=true
    const mat=own(new T.MeshStandardMaterial({
      map:tex,bumpMap:tex,bumpScale:.34,vertexColors:true,roughness:.93,metalness:0
    }))
    // Follow the rock in world metres. A downslope cornice may be almost
    // vertical at the ends of the pass; only the upward-facing shelves hold
    // deep snow. The second projection keeps the ridgeline from stretching.
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 vDrift;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec4 cliff=vec4(position,1.);
        #ifdef USE_INSTANCING
          cliff=instanceMatrix*cliff;
        #endif
        vec3 site=(modelMatrix*cliff).xyz;
        vMapUv=vec2(-site.z+.32*site.x-.17*site.y,site.y-.61*site.x-.13*site.z)*.067;
        vBumpMapUv=vMapUv;
        vDrift=vec2(site.x+.31*site.y,site.z-.45*site.y)*.116;
      `)
      shader.fragmentShader='varying vec2 vDrift;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        vec3 rock=texture2D(map,vMapUv).rgb;
        vec3 drift=texture2D(map,vDrift).rgb;
        float slope=dot(normalize(vNormal),viewMatrix[1].xyz);
        float deposit=slope+.94*(rock.g-.5)+.68*(drift.g-.5);
        float snow=smoothstep(.37,.69,deposit);
        vec3 granite=vec3(.159,.181,.223)*(.19+rock.b*1.08+drift.b*.39);
        vec3 ice=vec3(.88,.931,.992)*(.67+.34*drift.r+.22*rock.g);
        diffuseColor.rgb*=mix(granite,ice,snow);
      `)
    }
    return mat
  }
  const stoneMat=granite()
  function crag(type){
    const s=shape(),n=18
    const normalised=v=>Math.sign(v)*pow(abs(v),.68)
    const points=Array.from({length:n},(_,j)=>{
      const a=tau*(j+R()*.33)/n,r=.78+.29*R()
      return {x:r*normalised(cos(a)),z:r*normalised(sin(a)),h:R()*.19-.09,
        moss:.62+R()*.46,ledge:.025+R()*.11}
    })
    const levels=[
      // elevation, extent, atlas v, mineral brightness, recess
      [-.74,1.18,.045,.52,0],[.09,1.03,.19,.81,0],[.28,.97,.36,.88,0],
      [.32,.96,.39,.49,1],[.35,1,.42,.84,0],[.54,.91,.59,.98,0],
      [.595,.89,.65,.59,1],[.62,.94,.675,.87,0],[.86,.79,.85,1.04,0],
      [.89,.81,.888,.83,0],[.90,.855,.946,.56,0],[.944,.835,.967,.91,0],
      [1,.69,.97,1.01,0],[1.053,.39,.97,1.04,0]
    ]
    let previous=[]
    for(const [k,[e,r,v,light,recess]] of levels.entries()){
      const ring=[]
      for(let j=0;j<=n;j++){
        const p=points[j%n], snow=k>=10
        const jitter=snow?.018:.041
        const extent=r-p.ledge*recess+jitter*sin(j%n*2.18+k*2.7)
        const x=p.x*extent+(type?-.25:.14)*e,z=p.z*extent+.09*e
        const y=e+p.h*(snow?.7:1)+p.x*(type?.16:-.13)+p.z*.09
        const value=light*(snow?.915:p.moss)
        ring.push(s.vertex(x,y,z,j/n,v,value*(snow?.90:.86),value*(snow?.96:.93),value))
        if(j&&k)s.quad(previous[j-1],ring[j-1],previous[j],ring[j])
      }
      previous=ring
    }
    const top=s.vertex(type?-.25:.14,1.082,.09,.5,.97,.94,.97,1)
    for(let j=0;j<n;j++)s.triangle(previous[j],top,previous[j+1])
    return s.build()
  }

  // Sloping strata continuous across the pass. Each stratum folds back at
  // the top to form a snow shelf. Identical boundary samples join the tiles.
  // Geometry is generated only on crossing a chunk, never for every frame.
  const walls=new T.Group()
  walls.name='Serac pass · granite shelves'
  scene.add(walls)
  const length=56,steps=mobile?35:64,chunkCount=mobile?5:7
  const profile=[[-.62,4,.03,.34],[0,0,.13,.74]]
  const beds=mobile?3:4
  for(let i=0;i<beds;i++){
    const add=(u,x,v,light)=>profile.push([(i+u)/beds,i*2.4+x,v,light])
    add(.07,.27,.215,.83)
    if(!mobile){
      add(.29,.48,.429,.96)
      add(.32,.71,.463,.47)
      add(.36,.22,.489,.79)
    }
    add(.75,-.12,.793,1.04)
    add(.82,-.32,.867,.63)
    add(.84,-.56,.954,.75)
    add(.91,-.18,.976,.98)
    add(1,2.37,.974,1.02)
  }
  // A broken crest and a short scree slope replace the broad flat roof.
  profile.push([1.047,11.6,.974,.97],[1.016,13.4,.96,.9],[.85,16.6,.87,.86],
    [.64,20,.68,.74],[.33,25,.47,.62],[-.74,33,.23,.41])
  const stride=profile.length
  const faces=[]
  for(let i=0;i<steps;i++)for(let j=1;j<stride;j++){
    const n=i*stride+j-1
    faces.push(n,n+1,n+stride,n+1,n+stride+1,n+stride)
  }
  const flipped=faces.slice().reverse()
  function wallChunk(side){
    const geom=own(new T.BufferGeometry()),count=stride*(steps+1)
    const attrs=(name,n)=>{
      const a=new T.BufferAttribute(new Float32Array(n*count),n)
      geom.setAttribute(name,a);return a
    }
    const pos=attrs('position',3),uv=attrs('uv',2),rgb=attrs('color',3)
    geom.setIndex(side>0?faces:flipped)
    const mesh=new T.Mesh(geom,stoneMat)
    mesh.receiveShadow=!mobile;mesh.castShadow=!mobile
    walls.add(mesh)
    let last
    return index=>{
      if(last===index)return
      last=index
      let peak=0
      for(let row=0;row<=steps;row++){
        const q=length*(index+row/steps),cx=centre(q),pad=terrain(cx,q)
        const power=narrows(side,q),f=q+side*73
        peak=max(peak,power)
        const foot=13.1+21*(1-power)**2+1.26*(1+sin(.194*f))+.64*cos(f*.41)
        const thickness=31+5.4*cos(f*.27)+3.6*sin(f*.514)+1.4*sin(f*1.24)
        const height=power*thickness+4
        const y0=pad-3.35-19*(1-power)**2
        for(let j=0;j<stride;j++){
          const [u,retreat,v,shade]=profile[j],k=row*stride+j
          const h=height*u,a=f+h*.19
          const split=sin(a*.69)+.61*sin(a*1.81+.21*h)+.28*sin(f*3.2+h*.89)
          const plane=.69*sin(f*.21+u*3.4)+.29*sin(2.93*u+f*.45)
          const crown=max(0,min(1,(retreat-2.4)*.116))
          const broken=crown*power*(1.16*sin(a*.93+retreat*.74)+.74*sin(f*2.27+retreat*.31))
          const lateral=max(12.65,foot+retreat+split+plane+u*1.66+broken)
          const y=y0+h+sin(f*.27+u*.91)*.53+.21*sin(f*1.37+h*.24)+broken*.94
          pos.setXYZ(k,cx+side*lateral,y,-q)
          uv.setXY(k,q*.061+.018*h,v)
          const frost=v>.93,light=shade*(frost?.98:.83+.115*split+.06*sin(h*.42))
          rgb.setXYZ(k,light*(frost?.89:.79),light*(frost?.95:.89),light)
        }
      }
      mesh.visible=peak>.08
      pos.needsUpdate=rgb.needsUpdate=uv.needsUpdate=true
      geom.computeVertexNormals();geom.computeBoundingSphere()
    }
  }
  const ramparts=Array.from({length:chunkCount},()=>[wallChunk(-1),wallChunk(1)])
  function moveWalls(distance){
    const start=floor(distance/length)-1
    for(let i=0;i<chunkCount;i++){
      const idx=start+i
      for(const set of ramparts[(idx+chunkCount)%chunkCount])set(idx)
    }
  }
  const stones=[crag(0),crag(1)]
  const group=new T.Group()
  group.name='Windloaded spruce and granite'
  scene.add(group)
  const batch=(geometry,material,near)=>{
    const mesh=own(new T.InstancedMesh(geometry,material,512))
    mesh.count=0
    mesh.castShadow=near;mesh.receiveShadow=near
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  }
  const tiers=[true,false].map(near=>[
    batch(fir(0,!near),canopyMat,near),batch(fir(1,!near),canopyMat,near),
    ...stones.map(shape=>batch(shape,stoneMat,near))
  ])
  const cliff=(side,d)=>{
    const phase=((d+10)%342+342)%342-10
    return side>0?phase<=100:phase>=140&&phase<=228
  }
  const unit=new T.Object3D()
  const bins=new Map()
  function cell(index){
    const items=[]
    for(const side of [-1,1]){
      const rand=stream(17003+index*17+side*5)
      const start=index*10
      const density=(start>=309&&start<=705?.998:start>710&&start<1100?.34:.63)+.17*sin(start*.067+side*1.3)+.13*cos(start*.046+side*3)
      // Leave a window looking over the drop. Bury roots and the entire
      // lower half of each crag so the uphill edge meets a sloping bank.
      function place(kind,d,lateral,w,h,depth,heading,tint){
        if(d>1085&&d<1504||cliff(side,d)||narrows(side,d)>.62&&lateral<31)return
        const middle=centre(d),x=middle+side*lateral,y=terrain(x,d)
        if(!Number.isFinite(y)||y<terrain(middle,d)-8)return
        unit.position.set(x,y-.08,-d)
        unit.rotation.set(0,heading,0)
        unit.scale.set(w,h,depth)
        unit.updateMatrix()
        const color=new T.Color().setRGB(tint*.98,tint,tint)
        items.push({kind,d,lateral,matrix:unit.matrix.clone(),color})
      }
      for(let i=0;i<16;i++){
        const d=start+10*rand()
        const lateral=12.6+(i%4+rand())*12.9
        const growth=.86+.19*sin(.23*d+lateral*.18)
        if(rand()>density*growth)continue
        const age=rand()
        const height=(5+age*10.8)*growth
        const width=height*(.86+.32*rand())
        place(rand()<.46?0:1,d,lateral,width,height,width,rand()*tau,.81+rand()*.24)
      }
      if(rand()<.43){
        const base=start+rand()*10
        const offset=19+pow(rand(),1.7)*23
        const height=4.6+rand()*9.5
        const angle=rand()*.6-.3
        // A fractured buttress and its smaller run-out of detached slabs.
        for(let j=0;j<5;j++){
          const d=base+(j-2)*3.9+rand()*2
          const factor=[.25,.7,1,.63,.23][j]
          const h=height*factor*(.85+rand()*.3)
          const w=h*(.32+.19*rand())
          const lateral=max(12.8+w,offset+(rand()-.5)*8-(1-factor)*4)
          place(2+floor(rand()*2),d,lateral,w,h,w*(1+rand()*.44),angle+rand()*.42,.78+.22*rand())
        }
      }
    }
    bins.set(index,items)
    return items
  }

  let last=-Infinity
  function update(distance){
    const cursor=floor(distance/5)
    if(last===cursor)return
    last=cursor
    moveWalls(distance)
    const start=cursor*5
    const range=mobile?188:235
    const first=floor((start-14)/10),end=floor((start+range)/10)
    for(const key of bins.keys())if(key<first||key>end)bins.delete(key)
    for(const mesh of group.children)mesh.count=0
    for(let i=first;i<=end;i++){
      const records=bins.get(i)||cell(i)
      for(const item of records){
        const dy=item.d-start
        if(dy< -14||dy>range)continue
        const tier=dy<=(mobile?48:78)&&item.lateral<=(mobile?37:51)?0:1
        const mesh=tiers[tier][item.kind]
        const index=mesh.count++
        mesh.setMatrixAt(index,item.matrix)
        mesh.setColorAt(index,item.color)
      }
    }
    for(const mesh of group.children){
      mesh.visible=mesh.count>0
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
  update(0)
  return {
    update,
    dispose(){
      scene.remove(group,walls)
      bins.clear()
      for(const object of resources)object.dispose()
      resources.clear()
    }
  }
}

