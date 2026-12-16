import * as T from 'three'
import {Kit,mat} from './geo.js'
import {coupe} from './coupe.js'
import {shell,rallyWheel,bodyFinish,stencil} from './beaters.js'

const carbon=mat(0x14181d,.37,.46),rubber=mat(0x15171b,.8),lip=mat(0x252629,.3,.7),rim=mat(0x57575a,.27,.82)
function wheels(k){
  for(const s of [-1,1]){
    const x=s*.144
    for(const dx of [.046,.092,.124])k.solid(new T.TorusGeometry(.353,.0035,4,44),[s*dx,0,0],[1,1,1],carbon,[0,Math.PI/2,0])
    k.solid(new T.CylinderGeometry(.355,.355,.28,36),[0,0,0],[1,1,1],rubber,[0,0,Math.PI/2])
    for(const [r,t,offset,m] of [[.311,.045,.101,rubber],[.254,.014,.15,rim],[.22,.008,.14,lip],[.052,.009,.16,rim]]){
      k.solid(new T.TorusGeometry(r,t,6,36),[s*offset,0,0],[1,1,1],m,[0,Math.PI/2,0])
    }
    k.solid(new T.CylinderGeometry(.196,.196,.026,24),[.118*s,0,0],[1,1,1],rim,[0,0,Math.PI/2])
    for(let i=0;i<10;i++){
      const a=i*Math.PI*.2
      k.box(x,Math.sin(a)*.14,Math.cos(a)*.14,.036,.024,.22,lip,[-a+.13,0,0])
    }
  }
}
export function fleet(scene,material,run,ao,finish){
  const race=!!run.race
  const target=race?null:shell(),hero=race?null:coupe()
  const wh=new Kit();if(!race)wheels(wh)
  const wheel=race?null:wh.geometry(),block=new Kit()
  const stamps=race?stencil():null
  const wagonPaint=race?null:bodyFinish(material,0,null,finish.target.texture)
  const polymer=mat(0xd84713,.46,.1),reflector=mat(0xd7d0bd,.34,.09)
  for(const [y,r,h,m] of [[.52,.373,1,polymer],[.62,.377,.279,reflector],[.067,.39,.126,rubber],[1.023,.357,.036,polymer],[1.045,.232,.014,lip]]){
    block.solid(new T.CylinderGeometry(r,r,h,28),[0,y,0],[1,1,1],m)
  }
  for(const h of [.153,.423,.821,.966])block.solid(new T.TorusGeometry(.372,.016,6,28),[0,h,0],[1,1,1],polymer,[Math.PI/2,0,0])
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    block.box(.377*Math.sin(a),.62,.377*Math.cos(a),.012,.273,.004,0xa99f8d,[0,a,0])
  }
  const drum=block.geometry()
  const group=new T.Group();scene.add(group)
  const shadow=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:ao,transparent:true,opacity:.94,depthWrite:false}),run.cars.length)
  shadow.frustumCulled=false;group.add(shadow)
  const dh=new T.Object3D()
  const count=run.cars.filter(m=>m.kind!=='drum'&&(race||m.id!==0)).length
  const rollers=new T.InstancedMesh(rallyWheel(race),material,4*count)
  rollers.frustumCulled=false;rollers.castShadow=race;rollers.receiveShadow=true;group.add(rollers)
  const axle=new T.Object3D()
  let slot=0

  const list=run.cars.map((m,i)=>{
    const root=new T.Group(),base=race?shell(i,true):i===0?hero:m.flow?target:drum
    const coat=race?bodyFinish(material,i,stamps):i===0?finish.mat:m.flow?wagonPaint:material
    const obj=new T.Mesh(base,coat)
    const wheelSlot=base===drum||base===hero?-1:4*slot++

    root.add(obj);group.add(root);obj.castShadow=true;obj.receiveShadow=true
    let damage=0,local,unclamped
    // The alternate geometry may be off-scene when the player exits during replay.
    shadow.addEventListener('dispose',()=>{if(obj.geometry!==base)base.dispose();else local?.dispose()})
    const wheels=[]
    if(!race&&i===0)for(const x of [-.896,.896])for(const z of [-1.39,1.39]){
      const w=new T.Mesh(wheel,material)
      w.position.set(z>0?x*1.029:x,.355,z);w.scale.x=z>0?1.134:1;root.add(w);wheels.push(w)
    }
    return (o,model,steer)=>{
      root.position.set(o.x,o.y,o.z);root.rotation.y=-o.a
      if(base===drum){
        obj.rotation.z=o.tip
        obj.position.y=Math.sin(o.tip)*.38
      }else{
        obj.rotation.set(o.pitch*(i===0?.67:.48),0,o.roll*(i===0?.61:.52))
        obj.position.y=Math.min(.062,Math.abs(o.pitch)*.49+Math.abs(o.roll)*.19)
        for(const w of wheels)w.rotation.set(-o.spin,w.position.z<0?-steer*.44:0,0,'YXZ')
        if(wheelSlot>=0){
          if(race)coat.userData.soil.value=o.mud??0
          const c=Math.cos(o.a),s=Math.sin(o.a)
          for(let j=0;j<4;j++){
            const x=j%2?.83:-.83,z=j<2?-1.39:1.39
            axle.position.set(o.x+c*x-s*z,o.y+.356+(o.susp?.[j]||0),o.z+s*x+c*z)
            axle.rotation.set(-o.spin,-o.a-(j<2?(o.steer||0)*.569:0),0,'YXZ')
            axle.updateMatrix();rollers.setMatrixAt(wheelSlot+j,axle.matrix)
          }
        }
        if(damage!==o.d){
          const start=damage<o.d?damage:0
          damage=o.d
          if(!local){local=base.clone();unclamped=new Float32Array(base.attributes.position.array.length)}
          obj.geometry=damage?local:base
          const pos=local.attributes.position,arr=pos.array
          arr.set(start?unclamped:base.attributes.position.array)
          for(const {x,z,d} of model.damage.slice(start,o.d)){
            for(let j=0;j<arr.length;j+=3){
              const rest=base.attributes.position.array,dx=x-rest[j],dz=z-rest[j+2],t=Math.max(0,1-(dx*dx+dz*dz)*.39)**2
              const crush=t*Math.min(.41,d*.31)
              arr[j]-=crush*x*.39;arr[j+2]-=crush*z*.47
              arr[j+1]+=crush*(.24*Math.sin(17*dx+11*dz)+.23)
            }
          }
          unclamped.set(arr)
          // Limit accumulated displacement near the four axle supports.
          const original=base.attributes.position.array
          for(let j=0;j<arr.length;j+=3){
            const axle=Math.abs(Math.abs(original[j+2])-1.39)
            const w=Math.min(1,Math.max(0,(axle-.23)*1.56))
            for(let k=0;k<3;k++){
              const limit=[.085+.13*w,.073+.1*w,.084+.344*w][k]
              arr[j+k]=original[j+k]+limit*Math.tanh((arr[j+k]-original[j+k])/limit)
            }
          }
          pos.needsUpdate=true;local.computeVertexNormals()
          // Blend factory normals back over the undamaged portions of curved panels.
          if(i===0||race){
            const ns=local.attributes.normal.array,rest=base.attributes.normal.array
            for(let j=0;j<ns.length;j+=3){
              const w=Math.min(1,Math.hypot(arr[j]-original[j],arr[j+1]-original[j+1],arr[j+2]-original[j+2])*6)
              for(let k=j;k<j+3;k++)ns[k]=rest[k]+(ns[k]-rest[k])*w
            }
            local.normalizeNormals()
          }
        }
      }
      dh.position.set(o.x,.013,o.z);dh.rotation.y=-o.a
      dh.scale.set(base===drum?1.61:3.94,1,base===drum?1.61:6.52)
      dh.updateMatrix();shadow.setMatrixAt(i,dh.matrix)
    }
  })
  const drawAll=(frame,models)=>{
    list.forEach((draw,i)=>draw(frame.cars[i],models[i],frame.steer))
    shadow.instanceMatrix.needsUpdate=rollers.instanceMatrix.needsUpdate=true
  }
  drawAll.group=group
  return drawAll
}
