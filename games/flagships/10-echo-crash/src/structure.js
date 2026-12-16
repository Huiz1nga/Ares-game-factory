// Structural frame in body space. The main rigid body carries translation and
// rotation. This smaller network solves the residual motion of rails, skin,
// bulkheads and roof relative to the reinforced central floor.
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x
const stations=[-2.4,-1.95,-1.43,-.79,0,.79,1.43,1.95,2.4]
const hood=[.675,.797,.843,.862,.841,.846,.838,.787,.754]
const proto=[],members=[]
const id=(x,y,z)=>y===2?54+3*(z-2)+x:6*z+3*y+x
const has=(x,y,z)=>x>=0&&x<3&&y>=0&&y<3&&z>=0&&z<9&&(y<2||z>=2&&z<=6)
for(let z=0;z<9;z++)for(let y=0;y<3;y++)for(let x=0;x<3;x++){
  if(!has(x,y,z))continue
  const floor=y===0,cell=z>=3&&z<=5,post=y===2
  const width=post?.718:floor?.875:.961
  const h=post?[1.01,1.245,1.363,1.285,1.04][z-2]:floor?.278:hood[z]
  const mass=post?6:floor?14:9.5
  proto[id(x,y,z)]={x:width*(x-1),y:h,z:stations[z],inv:floor&&cell&&x===1?0:1/mass,post,cell,floor}
}
// Duplicate-free trusses. Face bracing prevents each rectangular bay from
// collapsing into a parallelogram. The engine bay folds before the cabin.
for(let z=0;z<9;z++)for(let y=0;y<3;y++)for(let x=0;x<3;x++){
  if(!has(x,y,z))continue
  const i=id(x,y,z),a=proto[i]
  for(let dz=0;dz<2;dz++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if(!dz&&(dy<0||(!dy&&dx<=0)))continue
    if(!has(x+dx,y+dy,z+dz))continue
    const j=id(x+dx,y+dy,z+dz),b=proto[j]
    if(!a.inv&&!b.inv)continue
    const order=Math.abs(dx)+Math.abs(dy)+dz
    if(order===3&&!(a.cell&&b.cell))continue
    const roof=a.post||b.post,cell=a.cell&&b.cell,rail=a.floor&&b.floor
    const length=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)
    const k=(roof?38000:rail?104000:67000)*(cell?1.39:1)*(order===1?1:.39)
    const yieldStrain=cell&&rail?.135:roof?.083:rail?.088:.067
    const snap=cell&&!roof?.62:roof?.42:rail?.52:.42
    members.push({i:i*3,j:j*3,k,c:.305*Math.sqrt(k/(a.inv+b.inv)),length,yieldStrain,snap})
  }
}
const base=new Float64Array(proto.flatMap(p=>[p.x,p.y,p.z]))
const inv=new Float64Array(proto.map(p=>p.inv))
const offsets=[-.845,.845,-.845,.845],axles=[-1.43,-1.43,1.43,1.43]
const mounts=[-2.37,2.37,-1.74,1.91]
const zero=new Float32Array(base.length)

// Relative rigidity of the longitudinal frame, front clip, cargo box,
// passenger cell and roof bows. Contact impulse is already accounted for
// by the rigid bodies. These factors only change the residual local motion.
// Bracket capacities in equivalent N s and crush limits in cage metres.
// They are tuning values for these fictional bodies, not crash-test data.
const shells={
  coupe:{rail:.88,nose:.77,tail:.68,cell:1.07,bow:.94,bumper:1.08,
    mount:[5180,4950,12400,10200],stroke:[.162,.151,.228,.195]},
  pickup:{rail:1.47,nose:1.09,tail:.62,cell:1.14,bow:1.12,bumper:.93,
    mount:[5940,6330,11500,6600],stroke:[.183,.188,.241,.142]},
  van:{rail:1.06,nose:.92,tail:.87,cell:.94,bow:.81,bumper:1,
    mount:[5180,5100,10800,7470],stroke:[.162,.16,.207,.161]},
  tractor:{rail:1.91,nose:1.32,tail:1.54,cell:1.33,bow:1.07,bumper:.825,
    mount:[8150,6410,13900,4290],stroke:[.228,.191,.274,.068]}
}
function beam(m,s){
  const link={...m,rest:m.length,dead:false}
  if(!s)return link
  const a=proto[m.i/3],b=proto[m.j/3]
  const upper=a.post||b.post
  const skin=upper?s.bow:a.cell&&b.cell?s.cell:a.z+b.z>0?s.tail:s.nose
  const factor=a.floor&&b.floor?s.rail:a.floor||b.floor?Math.sqrt(skin*s.rail):skin
  link.k*=factor
  link.c*=Math.sqrt(factor)
  link.yieldStrain*=Math.sqrt(factor)
  link.snap*=Math.pow(factor,.31)
  return link
}
export class Structure{
  constructor(spec){
    this.spec=spec
    this.p=base.slice();this.v=new Float64Array(base.length);this.set=new Float64Array(base.length)
    this.w=new Float64Array(proto.length)
    this.shell=shells[spec?.key]
    this.links=members.map(m=>beam(m,this.shell))
    this.broken=this.front=this.rear=this.roof=this.active=0
    this.parts=[0,0,0,0];this.wear=[0,0,0,0]
    this.cache=null
  }
  hit(x,y,z,ix,iy,iz){
    const spec=this.spec
    if(spec){
      const [sx,sy,sz]=spec.scale
      x/=sx;y/=sy;z/=sz
      ix/=spec.armour;iy/=spec.armour;iz/=spec.armour
    }
    const J=Math.sqrt(ix*ix+iy*iy+iz*iz)
    if(!(J>740)||!Number.isFinite(x+y+z+J))return
    // Broad contacts at the bumper share load across the crossmember. A
    // concentrated door strike loads fewer nodes and twists the near rail.
    x=clamp(x,-1.04,1.04);y=clamp(y,.16,1.42);z=clamp(z,-2.47,2.47)
    const nx=Math.abs(ix)/J,ny=Math.abs(iy)/J,nz=Math.abs(iz)/J
    // The deep front beam of the tractor distributes low hits between
    // both rails. A higher hit still loads the more fragile bonnet.
    const beamLoad=nz*clamp((.79-y)*2.96)*clamp((Math.abs(z)-1.48)*1.48)
    const hardBeam=spec?.key==='tractor'?beamLoad:0
    const sx=(1.63+4.2*nx)*(1-.45*hardBeam),sy=3.25+5.6*ny,sz=2.23+4.63*nz
    const {p,v,w}=this
    let total=0
    for(let i=0;i<w.length;i++){
      const j=i*3,dx=p[j]-x,dy=p[j+1]-y,dz=p[j+2]-z
      const r=dx*dx*sx+dy*dy*sy+dz*dz*sz
      total+=w[i]=r>18?0:Math.exp(-r)
    }
    const compliance=1+beamLoad*((this.shell?.bumper??1)-1)
    const modal=.202*compliance*clamp((J-440)/2650)*Math.min(1,25500/J)/Math.max(.008,total)
    for(let i=0;i<w.length;i++){
      if(!inv[i]||w[i]<.0005)continue
      const j=i*3,k=Math.min(88/J,w[i]*modal*inv[i])
      v[j]+=ix*k;v[j+1]+=iy*k;v[j+2]+=iz*k
    }
    // A bracket has only a finite shear capacity. Deduct a reversible
    // elastic range before accumulating permanent attachment damage.
    const impulse=Math.max(0,J-1740)
    for(let h=0;h<4;h++){
      const anchor=spec?.parts[h][0]
      const dz=z-(anchor?anchor[2]/spec.scale[2]:mounts[h]),dy=y-(anchor?anchor[1]/spec.scale[1]:h<2?.46:.81)
      // The off-centre door separates on the struck side, and the visor
      // above the windshield is independent of the rear crossmember.
      const door=h===3&&spec?.key==='van',visor=h===3&&spec?.key==='tractor'
      const reach=door?1.24*Math.max(0,anchor[0]/spec.scale[0]-x)**2:0
      const area=Math.exp(-reach-dz*dz*(h<2?1.33:visor?2.7:.85)-dy*dy*(h<2?2.2:visor?5.6:1.2))
      const axial=h<2?.54+.49*nz:.43+.51*nz+.39*ny
      const capacity=this.shell?.mount[h]??(h<2?5180:12400)
      this.parts[h]=clamp(this.parts[h]+(impulse*area*axial/capacity)**1.34)
      // A tandem axle shares a wear channel per side. Either of its hubs
      // can take the knock, including the forward set under the saddle.
      let d
      if(spec?.hubs){
        d=Infinity
        const last=h<2?2:spec.hubs.length
        for(let i=h;i<last;i+=2){
          const [u,l,r]=spec.hubs[i],[sx,sy,sz]=spec.scale
          d=Math.min(d,(x-u/sx)**2+(z-l/sz)**2+.64*(y-r/sy)**2)
        }
      }else d=(x-offsets[h])**2+(z-axles[h])**2+.64*(y-.45)**2
      this.wear[h]=clamp(this.wear[h]+impulse*Math.exp(-1.46*d)*(.69+.41*nx)/15800)
    }
    this.active=.35;this.cache=null
  }
  step(dt){
    if(this.active<=0||!(dt>0))return
    dt=Math.min(dt,1/30)
    const {p,v,links,set}=this,sub=Math.ceil(dt*480),h=dt/sub
    const drag=Math.exp(-14*h)
    for(let turn=0;turn<sub;turn++){
      for(let n=0;n<links.length;n++){
        const m=links[n]
        if(m.dead)continue
        const i=m.i,j=m.j,dx=p[j]-p[i],dy=p[j+1]-p[i+1],dz=p[j+2]-p[i+2]
        const dist=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-10
        const strain=(dist-m.rest)/m.length
        const over=Math.abs(strain)-m.yieldStrain
        if(over>0){
          // Plastic return mapping: a yielded member now has a different
          // unloaded length. Existing permanent set lowers remaining capacity.
          const shift=Math.sign(strain)*over*m.length*.56
          m.rest+=shift
          if(Math.abs(m.rest-m.length)+Math.abs(dist-m.rest)>.999*m.length*m.snap){
            m.dead=true;this.broken++
            continue
          }
        }
        const rate=((v[j]-v[i])*dx+(v[j+1]-v[i+1])*dy+(v[j+2]-v[i+2])*dz)/dist
        const impulse=(m.k*(dist-m.rest)+m.c*rate)*h/dist
        const a=impulse*inv[i/3],b=impulse*inv[j/3]
        v[i]+=dx*a;v[i+1]+=dy*a;v[i+2]+=dz*a
        v[j]-=dx*b;v[j+1]-=dy*b;v[j+2]-=dz*b
      }
      for(let i=0;i<p.length;i+=3){
        const a=proto[i/3]
        if(!a.inv)continue
        const tail=Math.max(0,Math.abs(a.z)-1.24)
        const maxX=(a.cell?.24:.28)+.1*tail
        const maxZ=.093+.53*tail+(a.post?.14:0)
        const minY=a.post?-.45:-.145,maxY=a.post?.075:.149+.18*tail
        // Even if a bar tears loose the panel remains tethered to its
        // neighbours. Clamp excursions before the skin can invert.
        for(let k=i;k<i+3;k++){
          const lo=k===i?-maxX:k===i+1?minY:-maxZ
          const hi=k===i?maxX:k===i+1?maxY:maxZ
          const u=p[k]-base[k]
          let d=clamp(u+h*(v[k]*drag-h*92*(u-set[k])),lo,hi)
          // A folded skin retains a shortened travel after the elastic
          // stroke. Only inward displacement compacts the backing layer.
          const side=k===i?Math.sign(-a.x):k===i+1&&a.post?-1:k===i+2&&tail>.1?Math.sign(-a.z):0
          if(side){
            const stroke=k===i+1?.043:k===i+2?.063:.075
            const inset=side*d
            if(inset>stroke)set[k]=side*Math.max(set[k]*side,(inset-stroke)*.86)
            if(set[k]&&inset<side*set[k])d=set[k]
          }
          p[k]=base[k]+d;v[k]=(d-u)/h
        }
      }
      // Folded stacks have finite thickness. Keep a minimum gap even
      // after a connecting bar has broken to prevent an inverted skin.
      for(let i=0;i<6;i++){
        const a=3*i+2,b=a+144
        if(p[a]>p[a+18]-.064){
          p[a]=p[a+18]-.064;v[a]=Math.min(v[a],v[a+18])
          set[a]=Math.min(set[a],p[a]-base[a])
        }
        if(p[b]<p[b-18]+.064){
          p[b]=p[b-18]+.064;v[b]=Math.max(v[b],v[b-18])
          set[b]=Math.max(set[b],p[b]-base[b])
        }
      }
      for(let i=54;i<69;i++){
        const a=i*3+1,b=3*id(i%3,1,2+Math.floor((i-54)/3))+1
        if(p[a]<p[b]+.042){
          p[a]=p[b]+.042;v[a]=Math.max(v[a],v[b])
          set[a]=Math.min(0,Math.max(set[a],p[a]-base[a]))
        }
      }
    }
    this.active-=dt
    if(this.active<=0)v.fill(0)
    this.measure()
    this.cache=null
  }
  measure(){
    const p=this.p
    let f=0,b=0,r=0
    for(let i=0;i<6;i++){
      const a=i*3+2,k=48*3+a
      f+=Math.max(0,p[a]-base[a]);b+=Math.max(0,base[k]-p[k])
    }
    for(let i=57;i<66;i++)r+=Math.max(0,base[3*i+1]-p[3*i+1])
    this.front=Math.max(this.front,.86*Math.max(0,f/6-.063))
    this.rear=Math.max(this.rear,.86*Math.max(0,b/6-.063))
    this.roof=Math.max(this.roof,.86*Math.max(0,r/9-.043))
    for(let i=0;i<4;i++){
      const j=3*id(i%2?2:0,0,i<2?2:6)
      const d=Math.hypot(p[j]-base[j],p[j+1]-base[j+1],p[j+2]-base[j+2])
      this.wear[i]=Math.max(this.wear[i],clamp((d-.032)*4.4))
      let end=i%2?this.rear:this.front
      if(i===3&&this.spec?.key==='tractor'){
        // Visor brackets are carried by the two front cab pillars.
        end=0
        for(const post of [0,2]){
          const j=3*id(post,2,3),k=3*id(post,2,4)
          const dx=p[j]-base[j]-(p[k]-base[k])
          const dy=p[j+1]-base[j+1]-(p[k+1]-base[k+1])
          const dz=p[j+2]-base[j+2]-(p[k+2]-base[k+2])
          end=Math.max(end,Math.hypot(dx,dy,dz))
        }
      }else if(i===3&&this.spec?.key==='van'){
        const hinge=3*id(2,1,8)+2
        end=.31*end+.69*Math.max(0,base[hinge]-p[hinge])
      }
      const stroke=this.shell?.stroke[i]??(i<2?.162:.228)
      this.parts[i]=Math.max(this.parts[i],clamp((end-.01)/stroke))
    }
  }
  frame(){
    if(!this.cache){
      // Keep the exact mechanical values for every snapshot. Reuse the skin
      // while the settling movement remains below a few millimetres.
      let nodes=this.last||zero
      for(let i=0;i<nodes.length;i++){
        if(Math.abs(this.p[i]-base[i]-nodes[i])>(this.active>0?.003:.00001)){
          nodes=new Float32Array(base.length)
          for(let j=0;j<nodes.length;j++)nodes[j]=this.p[j]-base[j]
          this.last=nodes
          break
        }
      }
      this.cache=Object.freeze({nodes,clear:nodes===zero,broken:this.broken,front:this.front,rear:this.rear,roof:this.roof,
        wear:Object.freeze(this.wear.slice()),parts:Object.freeze(this.parts.slice())})
    }
    return this.cache
  }
}

// Rest position -> cage interpolation is shared by coincident vertices. Parts
// and main shell use the same body coordinates so panel seams stay registered.
const binding=new WeakMap()
function skin(g){
  const {position,normal,rest}=g.attributes
  const pts=rest&&rest!==position?rest.array:position.array.slice()
  // Weld the non-indexed strips by exact rest positions. A shared vertex
  // still keeps independent normals and colour at each material boundary.
  let size=16
  while(size<position.count*1.4)size*=2
  const slot=new Int32Array(size),map=new Uint32Array(position.count),first=[]
  const bits=new Uint32Array(pts.buffer,pts.byteOffset,pts.length),mask=size-1
  for(let i=0;i<pts.length;i+=3){
    let h=Math.imul(bits[i],0x1f123bb5)^Math.imul(bits[i+1],0xb187d9d5)^Math.imul(bits[i+2],0x7eadeb43)
    h=(h^(h>>>16))&mask
    while(slot[h]){
      const j=first[slot[h]-1]
      if(pts[i]===pts[j]&&pts[i+1]===pts[j+1]&&pts[i+2]===pts[j+2])break
      h=(h+1)&mask
    }
    if(!slot[h])slot[h]=first.push(i)
    map[i/3]=3*(slot[h]-1)
  }
  const [sx,sy,sz]=g.userData.cageScale||[1,1,1]
  const ids=new Uint8Array(first.length*8),weights=new Float32Array(ids.length),folds=[]
  for(let n=0,a=0;n<first.length;n++){
    const i=first[n],x=pts[i]/sx,y=pts[i+1]/sy,z=pts[i+2]/sz
    let s=0
    while(s<7&&z>stations[s+1])s++
    const f=clamp((z-stations[s])/(stations[s+1]-stations[s]))
    // Buckling between crossmembers: a shortened skin gathers into a
    // ridge on the bonnet / deck and wrinkles outwards over the wings.
    // Precompute the wave shape for welded points; only the local change
    // of span comes from the frame. No time function or random offset.
    if((s<2||s>5)&&y>.37&&f>0&&f<1){
      const mid=id(1,1,s)*3+2,edge=id(x<0?0:2,1,s)*3+2
      const side=clamp(Math.abs(x)/.961),wing=clamp((side-.59)*2.5)
      const wave=(1-Math.abs(2*f-1))*clamp((y-.37)/.32)
      const lift=wave*(1-.65*wing)*clamp((1.18-y)/.21)
      folds.push(3*n,mid,edge,side,Math.sign(x)*wave*wing*.29,lift*.39)
    }
    for(let k=s;k<=s+1;k++){
      const high=k>=2&&k<=6&&y>hood[k]
      const face=high?1:0
      const lower=proto[id(1,face,k)].y,upper=proto[id(1,face+1,k)].y
      const h=clamp((y-lower)/(upper-lower))
      for(let row=face;row<=face+1;row++){
        const side=x<0?0:2,v=clamp(Math.abs(x)/proto[id(2,row,k)].x)
        const w=(row===face?1-h:h)*(k===s?1-f:f)
        ids[a]=id(1,row,k)*3;weights[a++]=w*(1-v)
        ids[a]=id(side,row,k)*3;weights[a++]=w*v
      }
    }
  }
  return {sx,sy,sz,pts,ids,weights,folds:new Float32Array(folds),normals:normal?.array.slice(),map,src:new Uint32Array(first),dst:new Float32Array(first.length*3)}
}
export function bindSkin(g){
  if(!binding.has(g))binding.set(g,skin(g))
}
export function deform(g,frame){
  const {position,normal}=g.attributes
  let bound=binding.get(g)
  const nodes=frame?.nodes||zero
  if(!bound){
    if(!frame||frame.clear)return g
    bound=skin(g);binding.set(g,bound)
  }
  if(bound.last===nodes)return g
  bound.last=nodes
  const {sx,sy,sz,pts,ids,weights,normals,map,src,dst:unique}=bound,out=position.array
  if(!frame||frame.clear){
    out.set(pts)
    if(normal){normal.array.set(normals);normal.needsUpdate=true}
  }else{
    for(let n=0,a=0;n<src.length;n++){
      const i=src[n]
      let x=pts[i],y=pts[i+1],z=pts[i+2]
      const end=a+8
      while(a<end){
        const j=ids[a],w=weights[a++]
        x+=nodes[j]*w*sx;y+=nodes[j+1]*w*sy;z+=nodes[j+2]*w*sz
      }
      unique[3*n]=x;unique[3*n+1]=y;unique[3*n+2]=z
    }
    const {folds}=bound
    for(let i=0;i<folds.length;i+=6){
      const j=folds[i],a=folds[i+1],b=folds[i+2],side=folds[i+3]
      // The two upper nodes in the next station lie 6 * 3 floats ahead.
      const shortening=(nodes[a]-nodes[a+18])*(1-side)+(nodes[b]-nodes[b+18])*side
      const depth=clamp((shortening-.031)*sz,0,.255)
      unique[j]+=folds[i+4]*depth
      unique[j+1]+=folds[i+5]*depth
    }
    for(let n=0;n<map.length;n++){
      const j=map[n]
      out[3*n]=unique[j];out[3*n+1]=unique[j+1];out[3*n+2]=unique[j+2]
    }
    if(normal){
      // Rotate the original shading normal by the change of face tangent
      // plane. Recomputing flat triangle normals destroys chrome highlights.
      const dst=normal.array
      for(let i=0;i<out.length;i+=9){
        const ax=pts[i+3]-pts[i],ay=pts[i+4]-pts[i+1],az=pts[i+5]-pts[i+2]
        const bx=pts[i+6]-pts[i],by=pts[i+7]-pts[i+1],bz=pts[i+8]-pts[i+2]
        const cx=out[i+3]-out[i],cy=out[i+4]-out[i+1],cz=out[i+5]-out[i+2]
        const dx=out[i+6]-out[i],dy=out[i+7]-out[i+1],dz=out[i+8]-out[i+2]
        const ux=ay*bz-az*by,uy=az*bx-ax*bz,uz=ax*by-ay*bx
        const vx=cy*dz-cz*dy,vy=cz*dx-cx*dz,vz=cx*dy-cy*dx
        const r=Math.sqrt((ux*ux+uy*uy+uz*uz)*(vx*vx+vy*vy+vz*vz))
        const dot=ux*vx+uy*vy+uz*vz
        const inv=r>1e-24&&dot>-.99*r?1/r:0
        const rx=(uy*vz-uz*vy)*inv,ry=(uz*vx-ux*vz)*inv,rz=(ux*vy-uy*vx)*inv
        const q=1/(1+dot*inv)
        for(let j=i;j<i+9;j+=3){
          const X=normals[j],Y=normals[j+1],Z=normals[j+2]
          const A=ry*Z-rz*Y,B=rz*X-rx*Z,C=rx*Y-ry*X
          dst[j]=X+A+q*(ry*C-rz*B)
          dst[j+1]=Y+B+q*(rz*A-rx*C)
          dst[j+2]=Z+C+q*(rx*B-ry*A)
        }
      }
      normal.needsUpdate=true
    }
  }
  position.needsUpdate=true
  return g
}
