// Piste markings lie on the same sampled surface as the skis and tyres.
// Bound the near view to the next two jumps so the trail never becomes a runway.
import * as T from './three.module.min.js'
import {terrain,centre,TAKE} from './src/course.js'
function ink(transfer){
 const canvas=document.createElement('canvas')
 const w=1024,h=512;canvas.width=w;canvas.height=h
 const g=canvas.getContext('2d')
 const chevron=(cx,cy,scale)=>{
   g.save();g.translate(cx,cy);g.scale(scale,scale);g.beginPath()
   for(const [x,y] of [[-61,32],[0,-5],[61,32],[61,0],[0,-37],[-61,0]])g.lineTo(x,y)
   g.closePath();g.fill();g.restore()
 }
 g.fillStyle=transfer?'#193649':'#02689bdd'
 g.fillRect(0,9,w,7);g.fillRect(0,23,w,15)
 for(const side of [-1,1]){
   g.save();g.translate(side<0?147:w-147,0)
   g.fillStyle='#063964ca'
   g.fillRect(-82,44,164,385)
   g.fillStyle=transfer?'#edfc25':'#36eaff'
   for(let i=0;i<9;i++){
    g.save();g.translate(-100*side,444-i*46);g.transform(1,-.55*side,0,1,0,0);g.fillRect(-14,0,28,25);g.restore()
   }
   for(let i=0;i<4;i++){
    g.globalAlpha=.98-i*.175;chevron(0,112+i*87,1.02)
   }
   g.restore()
 }
 g.fillStyle=transfer?'#172744c1':'#05537681'
 for(let i=0;i<13;i++)g.fillRect(267+39*i,52,25,8)
 if(transfer){
  g.fillStyle='#0b3658c6'
  for(let i=0;i<3;i++)chevron(w*.5,135+i*90,1.32)
 }
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return new T.MeshBasicMaterial({map:t,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide,alphaTest:.023})
}
export function launchPads(scene,low){
 const gears=[ink(false),ink(true)]
 for(const m of gears)m.forceSinglePass=true
 const nx=low?26:40,nz=low?13:22
 const slots=Array.from({length:3},()=>{
  const g=new T.PlaneGeometry(20,11,nx,nz),mesh=new T.Mesh(g,gears[0])
  scene.add(mesh);let last=-1
  return d=>{
    mesh.visible=!!d
    if(!d||d===last)return
    last=d
    mesh.material=gears[Number(d===TAKE)]
    const v=g.attributes.position
    for(let i=0;i<v.count;i++){
      const u=20*((i%(nx+1))/nx-.5)
      const q=d-Math.floor(i/(nx+1))*(d===TAKE?14.5:11.3)/nz
      const x=centre(q)+u
      v.setXYZ(i,x,terrain(x,q)+.022,-q)
    }
    v.needsUpdate=true;g.computeBoundingSphere()
  }
 })
 const update=s=>{
   let count=0
   for(const q of s.c.jumps)if(q>s.d-6&&q<s.d+164)slots[count++]?.(q)
   if(s.c.end>TAKE&&s.c.start<TAKE&&TAKE>s.d-6&&TAKE<s.d+138)slots[count++]?.(TAKE)
   while(count<slots.length)slots[count++](0)
 }
 return {update,dispose(){for(const m of gears){m.map.dispose();m.dispose()}}}
}
