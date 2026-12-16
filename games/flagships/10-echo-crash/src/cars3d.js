import * as T from 'three'
import {makePickup} from './pickup.js'
import {makeVan} from './van.js'
import {makeTractor} from './tractor.js'
import {makeClassic} from './fastback.js'
import {deform,bindSkin} from './structure.js'
import {elevation} from './soil.js'
import {finishDamage,stubGeometry} from './scars.js'
export function classics(scene,material,run,ao,finish){
 const group=new T.Group()
 scene.add(group)
 function mesh(parent,geo,mat){
   const obj=new T.Mesh(geo,mat)
   obj.castShadow=obj.receiveShadow=true;parent.add(obj);return obj
 }
 const makers=[makeClassic,makePickup,makeVan,makeTractor]
 const dock=run.dock,stub=stubGeometry()
 const list=run.cars.map(({id,type,spec})=>{
   const {cg:CG,parts:partLayout,hubs}=spec
   const {body,wheel,parts,paint,dualWheel}=makers[type](id,material,finish.target.texture)
   for(const g of [body,...parts])g.userData.cageScale=spec.scale
   const brake={value:0},surface=paint.onBeforeCompile
   const scar=finishDamage()
   const compile=damage=>(s,r)=>{
     surface.call(paint,s,r)
     s.uniforms.brakeLamp=brake
     s.fragmentShader='uniform float brakeLamp;\n'+s.fragmentShader.replace('if(fs.b>2.4)outgoingLight=vec3','if(fs.b>2.4)outgoingLight=(.46+brakeLamp*1.88)*vec3')
     damage.compile(s)
   }
   paint.onBeforeCompile=compile(scar)
   const root=new T.Group()
   group.add(root)
   const shell=mesh(root,body,paint);shell.position.y=-CG
   const wheels=hubs.map((hub,i)=>mesh(root,i>1&&dualWheel?dualWheel:wheel,material))
   const stubs=hubs.map(([x,z,r])=>{
     const obj=mesh(root,stub,material)
     obj.scale.setScalar(r);obj.visible=false
     return obj
   })
   const loose=parts.map((geo,index)=>{
     const pivot=new T.Group(),center=new T.Vector3(...partLayout[index][0])
     group.add(pivot)
     const panel=mesh(pivot,geo,paint)
     panel.position.copy(center).negate()
     center.y-=CG
     if(!id)bindSkin(geo)
     return {pivot,center,geo,index,panel}
   })
   if(!id)bindSkin(body)
   const shadow=new T.Mesh(new T.PlaneGeometry(spec.w*1.93,spec.l*1.356,5,9).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1}))
   group.add(shadow)
   return (o,frame,m)=>{
     scar.update(m.damage,o.d)
     root.position.set(o.x,o.y+CG,o.z)
     root.quaternion.fromArray(o.q)
     brake.value=o.stop?1:0;paint.userData.soil.value=o.mud
     deform(body,o.frame)
     for(let j=0;j<hubs.length;j++){
       const w=wheels[j]
       const [x,z,r]=hubs[j]
       const condition=o.hubs?.[j]||0,side=Math.sign(x)
       const lost=condition>=1,seized=condition>=.65
       const bend=side*Math.max((o.frame?.wear?.[j<4?j:j-2]||0)*.145,condition*.26)
       const hub=stubs[j]
       hub.visible=lost
       if(lost){
         hub.position.set(x,r+o.susp[j]-CG,z)
         hub.rotation.set(0,-o.toe[j]+(x<0?Math.PI:0),bend,'YXZ')
         const piece=frame.pieces.find(p=>p.id===id&&p.index===4+j)
         w.visible=!!piece
         if(!piece)continue
         if(w.parent!==group)group.add(w)
         w.position.set(piece.x,piece.y,piece.z)
         w.quaternion.fromArray(piece.q)
       }else{
         if(w.parent!==root)root.add(w)
         w.visible=true
         w.position.set(x-side*condition*.036,r+o.susp[j]-CG,z+(seized?.083:.019)*condition)
         w.rotation.set(-o.spins[j],-o.toe[j],bend,'YXZ')
       }
     }
     for(const item of loose){
       const {pivot,center,geo,index,panel}=item
       if(o.loss&(1<<index)){
         const part=frame.pieces.find(p=>p.id===id&&p.index===index)
         pivot.visible=!!part
         if(!part)continue
         // A detached door cannot acquire scratches from a later collision.
         if(!item.frozen){
           item.frozen=paint.clone()
           paint.addEventListener('dispose',()=>{
             if(panel.material!==item.frozen)item.frozen.dispose()
           })
           item.frozen.customProgramCacheKey=paint.customProgramCacheKey
           item.scar=finishDamage()
           item.frozen.onBeforeCompile=compile(item.scar)
         }
         item.scar.update(m.damage,o.d,m.dropped?.[index]?.t)
         panel.material=item.frozen
         pivot.position.set(part.x,part.y,part.z)
         pivot.quaternion.fromArray(part.q)
         deform(geo,part.frame)
       }else{
         panel.material=paint
         pivot.visible=true
         pivot.quaternion.copy(root.quaternion)
         pivot.position.copy(center).applyQuaternion(root.quaternion).add(root.position)
         deform(geo,o.frame)
       }
     }
     shadow.position.set(o.x,0,o.z);shadow.rotation.y=-o.a
     shadow.material.opacity=.9/(1+Math.max(0,o.y-o.ground)*2.25)
     const pts=shadow.geometry.attributes.position,c=Math.cos(o.a),s=Math.sin(o.a)
     for(let j=0;j<pts.count;j++){
       const x=pts.getX(j),z=pts.getZ(j)
       pts.setY(j,elevation(o.x+c*x-s*z,o.z+c*z+s*x,dock)+.016)
     }
     pts.needsUpdate=true
   }
 })
 const draw=(frame,cars=run.cars)=>list.forEach((fn,i)=>fn(frame.cars[i],frame,cars[i]))
 draw.group=group
 return draw
}
