import {winterFir} from './fir05.js'
import {rockSystem} from './rock05.js'
import {sites} from './src/course.js'
// Every tree has a fixed root in world space. Forks and snow sit on folded
// whorls around the trunk, so passing a tree exposes its other side.
export function createForest(T, scene, terrain, centre, seed = 1701, mobile = false, narrows = ()=>0) {
  const {sin,cos,abs,pow,min,max,floor,PI} = Math
  const tau = PI*2
  const stream = sign => {
    let s = ((seed|0)^Math.imul(sign,0x9e3779b1))>>>0
    return () => ((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
  }
  const resources = new Set()
  function own(object){resources.add(object);return object}
  const {material:canopyMat,create:fir,depth:foliageDepth,progress}=winterFir(T,stream,own,mobile)
  const {stoneMat,stones,walls,moveWalls}=rockSystem(T,scene,terrain,centre,mobile,narrows,stream,own)
  const group=new T.Group()
  group.name='Windloaded spruce and granite'
  scene.add(group)
  const batch=(geometry,material,near)=>{
    const mesh=own(new T.InstancedMesh(geometry,material,512))
    if(material===canopyMat)mesh.customDepthMaterial=foliageDepth
    mesh.count=0
    mesh.castShadow=near;mesh.receiveShadow=near
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  }
  const tiers=[true,false].map(near=>[
    batch(fir(0,+near),canopyMat,near),batch(fir(1,+near),canopyMat,near),
    ...stones.map(shape=>batch(shape,stoneMat,near))
  ])
  if(!mobile)tiers.push([batch(fir(0,2),canopyMat,true),batch(fir(1,2),canopyMat,true)])
  // Additional forms reuse the same atlas and depth shader. The touch
  // tier keeps two profiles to limit submissions on smaller GPUs.
  const canopies=tiers.map(([a,b],index)=>mobile?[a,b]:[
    a,b,...[2,3].map(id=>batch(fir(id,[1,0,2][index]),canopyMat,index!==1))
  ])
  const cliff=(side,d)=>{
    const phase=((d+10)%342+342)%342-10
    return side>0?phase<=100:phase>=140&&phase<=228
  }
  // Local occlusion beneath roots and boulders. These low-frequency patches follow
  // the vertices and diagonals of the snow mesh, right up to the breakover.
  // Build only when a cell arrives, then stream all visible patches at once.
  const cast=own(new T.BufferGeometry()),contacts=new T.Mesh(cast,own(new T.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    vertexShader:`varying vec3 delta;varying float weight;attribute float pitch;
      void main(){
        vec4 point=modelViewMatrix*vec4(position,1.);
        delta=vec3(uv,pitch*.68);weight=1.-smoothstep(39.,71.,-point.z);
        gl_Position=projectionMatrix*point;
      }`,
    fragmentShader:`varying vec3 delta;varying float weight;
      void main(){
        float occlusion=1.-smoothstep(.025,1.,dot(delta,delta));
        gl_FragColor=vec4(.044,.089,.16,occlusion*.245*weight);
      }`
  })))
  contacts.frustumCulled=false;contacts.renderOrder=-4
  const shadowData=new T.InterleavedBuffer(new Float32Array(6*18000),6).setUsage(T.DynamicDrawUsage)
  cast.setAttribute('position',new T.InterleavedBufferAttribute(shadowData,3,0))
  cast.setAttribute('uv',new T.InterleavedBufferAttribute(shadowData,2,3))
  cast.setAttribute('pitch',new T.InterleavedBufferAttribute(shadowData,1,5))
  scene.add(contacts)
  const rowSize=24/(mobile?28:42)
  const bank=Array.from({length:41},(_,i)=>i<26?i*.5:13+(i-26)*1.12+pow((i-26)/14,4)*99)
  function occlusion(side,x,d,lateral,w,z){
    const width=min(4.4,w*.94+.14),depth=min(5.5,z*1.12+.15)
    const low=floor((d-depth)/rowSize),high=floor((d+depth)/rowSize)+1
    const left=max(0,bank.findIndex(u=>u>=lateral-width-depth*.32)-1)
    const right=bank.findIndex(u=>u>=lateral+width+depth*.32)
    const data=[]
    const anchor=terrain(x,d)
    let prev=[]
    for(let i=low;i<=high;i++){
      const q=i*rowSize,line=[]
      for(let j=left;j<=right;j++){
        const u=centre(q)+side*bank[j],y=terrain(u,q)
        const point=[u,y,-q,(u-x)/width,(q-d)/depth,(y-anchor)/(width+.2)]
        if(i>low&&j>left){
          const k=j-left,p=prev[k-1],a=prev[k],b=line[k-1]
          if(side>0)data.push(...p,...a,...b,...a,...point,...b)
          else data.push(...a,...p,...point,...p,...b,...point)
        }
        line.push(point)
      }
      prev=line
    }
    return new Float32Array(data)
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
      function place(kind,d,lateral,w,h,depth,heading,tint,talus=false){
        if(!talus&&(d>1085&&d<1504||d>203&&cliff(side,d)||narrows(side,d)>.62&&lateral<31))return
        // Keep the high outside branches away from the return line at the forest crossing.
        if(kind<2&&side<0&&d>615&&d<620&&lateral>25){h*=.69;w*=.83;depth*=.83}
        if(kind>1)lateral=max(lateral,12.5+1.63*w+.38*depth)
        const middle=centre(d),x=middle+side*lateral,y=terrain(x,d)
        if(!talus&&d<207){
          // The chalet spruce has a surveyed opening uphill of the first span.
          if(kind>1&&lateral<46)return
          if(side<0&&d>38&&d<62&&!(d===43&&lateral===17.5||d===44&&lateral===22.1)&&lateral<54||side>0&&d>46&&d<76&&lateral<36)return
          if(sites.some(([q,u,,k])=>Math.hypot(d-q,x-centre(q)-u)<6.95*k+w*.14))return
        }
        if([[624,-19],[638,34],[889,-31],[901,20],[1560,-34],[1578,43]].some(([q,u])=>Math.hypot(d-q,lateral*side-u)<4.5))return
        if(!Number.isFinite(y)||y<terrain(middle,d)-8)return
        unit.position.set(x,y-(talus?.12+.16*h:.08),-d)
        unit.rotation.set(talus?.16*sin(d*3):0,heading,talus?.22*cos(d*1.7):0)
        // Ground detached boulders under the cable line. Their broad
        // broken backs must not turn into needles at the lip of a bank.
        const rise=kind>1&&!talus?min(h*.73,w*1.38,6.3):h
        unit.scale.set(w,rise,depth)
        unit.updateMatrix()
        const color=new T.Color().setRGB(tint*.98,tint,tint)
        const roots=kind<2&&lateral<21&&d>=0&&d<210
        const footprint=roots?occlusion(side,x,d,lateral,w*.16,depth*.15)
          :kind>1&&lateral<25&&h>(mobile?.87:.54)?occlusion(side,x,d,lateral,w,depth):null
        // Only change the form. Placement, rocks and cable clearances keep
        // their original deterministic stream, regardless of device tier.
        const alt=!mobile&&kind<2&&(d===44||!Number.isInteger(d)&&sin(d*6.771+lateral*8.3)>0)
        const form=alt?(d===44?2:kind+2):kind
        items.push({kind,form,d,lateral,matrix:unit.matrix.clone(),color,footprint})
      }
      // Snow-laden firs on the uphill street cast across the piste.
      for(const [q,s,l,h,w=h] of [[12,-1,13.8,16],[18,-1,15.2,12],[21,-1,19.3,14],[35,-1,29.4,18.5,15],[44,-1,22.1,21,14.6],[43,-1,17.5,18.6,14.8],[64,-1,14.8,14],[68,-1,27,16],[84,-1,15.5,12],[110,-1,13.75,14],[123,1,14.6,10],[138,1,15.6,9],[170,1,15,15]]){
        if(side===s&&q>=start&&q<start+10)place(q%2,q,l,w,h,w,q,.89)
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
      // Small talus is delivered by the same instance batches. Keep
      // drift fragments separate from the placement stream for trees.
      const scree=stream(237+index*41+side*5)
      if(narrows(side,start+5)>.55&&start>129){
        const origin=start+2+scree()*6
        for(let j=0;j<(mobile?3:6);j++){
          const h=.23+1.37*pow(scree(),2.5),w=h*(.69+scree()*.85)
          const s=origin+6.5*(scree()-.5)
          const u=13.1+1.32*h+2.2*scree()
          place(scree()<.44?2:3,s,u,w,h,w*(.79+scree()*.54),scree()*3.17,.80+scree()*.28,true)
        }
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
    progress.value=distance
    const cursor=floor(distance/5)
    if(last===cursor)return
    last=cursor
    moveWalls(distance)
    const start=cursor*5
    const range=mobile?188:235
    const behind=mobile?24:76,first=floor((start-behind)/10),end=floor((start+range)/10)
    for(const key of bins.keys())if(key<first||key>end)bins.delete(key)
    let occupied=0
    for(const mesh of group.children)mesh.count=0
    for(let i=first;i<=end;i++){
      const records=bins.get(i)||cell(i)
      for(const item of records){
        const dy=item.d-start
        if(dy< -behind||dy>range)continue
        const detailed=item.kind<2&&!mobile&&dy> -8&&dy<34&&item.lateral<23
        const tier=detailed?2:dy> -15&&dy<=(mobile?48:69)&&item.lateral<=(mobile?37:46)?0:1
        const mesh=item.kind<2?canopies[tier][item.form]:tiers[tier][item.kind]
        const index=mesh.count++
        mesh.setMatrixAt(index,item.matrix)
        mesh.setColorAt(index,item.color)
        if(item.footprint&&dy<73&&dy> -18&&occupied+item.footprint.length<=shadowData.array.length){
          shadowData.array.set(item.footprint,occupied);occupied+=item.footprint.length
        }
      }
    }
    contacts.visible=occupied>0;cast.setDrawRange(0,occupied/6)
    if(occupied){shadowData.clearUpdateRanges();shadowData.addUpdateRange(0,occupied);shadowData.needsUpdate=true}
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
      scene.remove(group,walls,contacts)
      bins.clear()
      for(const object of resources)object.dispose()
      resources.clear()
    }
  }
}
