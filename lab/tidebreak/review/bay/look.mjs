
import * as THREE from '../../play/vendor/three.module.min.js';
import {createBay} from '../../play/bay.mjs';
const mobile = new URL(location).searchParams.has('lite');
const renderer = new THREE.WebGLRenderer({antialias:!mobile,preserveDrawingBuffer:true});
renderer.setSize(innerWidth,innerHeight);renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled=!mobile; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.body.append(renderer.domElement);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(37,innerWidth/innerHeight,.15,270);
scene.background=new THREE.Color(0xfadfbd);scene.fog=new THREE.FogExp2(0xb4d6dd,.0112);
scene.add(new THREE.HemisphereLight(0xe6f7ff,0x7d8c84,1.9));
const sun = new THREE.DirectionalLight(0xffebcd,3.1);sun.position.set(-16,23,-11);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:.2,far:75});sun.shadow.normalBias=.025;sun.shadow.bias=-.0002;
scene.add(sun);
const bg=new THREE.Mesh(new THREE.SphereGeometry(198,32,18), new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 v;void main(){float y=normalize(v).y;gl_FragColor=vec4(mix(vec3(1.,.845,.689),vec3(.30,.64,.87),smoothstep(-.10,.44,y)),1.);}'}));scene.add(bg);
const t0=performance.now(),bay=createBay({lite:mobile});scene.add(bay.root);const loadMs=performance.now()-t0;
const views={hero:[0,15,17,0,0,-2],far:[0,30,36,0,0,-2],west:[-12,15,13,-12,0,-6],east:[11,15,10,11,0,-9],north:[0,15,2,0,0,-17],south:[0,15,32,0,0,13],opening:[-4,4.7,10,1,1.8,-24],coast:[-4,3,-9,1,3,-24],low:[3,2.9,1,0,0,-6]};
window.shot=(id,t=4)=>{
 const [x,y,z,X,Y,Z]=views[id];cam.position.set(x,y,z);cam.lookAt(X,Y,Z);bg.position.copy(cam.position);
 bay.update(.016,t);renderer.render(scene,cam);return {id,loadMs,...renderer.info.render,tex:renderer.info.memory.textures};
};
const actorMode=new URL(location).searchParams.has('actors');
if(actorMode){
 const {createRider}=await import('../../play/rider.mjs');
 const {createUnit,createDock}=await import('../../play/machines.mjs');
 const {docks}=await import('../../play/loop.mjs');
 const mech=createRider({lite:mobile});
 scene.add(mech.root);mech.root.rotation.y=-.65;mech.update(.033,{time:4,idle:true});
 docks.forEach((d,i)=>createDock(scene,d,i).update({beacons:0,phase:'combat',stage:0},4));
 for(const [type,x,z] of [['wing',-4,-3.7],['crab',5.9,4],['ray',2.4,-6]]){
    const unit=createUnit(type);scene.add(unit.root);unit.update({x,z,dx:-x,dz:-z,age:1,phase:1,alert:0},4);
 }
}
window.validate=()=>{
 const stats={minimumStructureRadius:Infinity,finite:true,lights:0,deckReceives:false,dynamic:[],gpu:renderer.getContext().getParameter(renderer.getContext().RENDERER)};
 bay.root.updateMatrixWorld();
 const v=new THREE.Vector3();
 bay.root.traverse(o=>{
  if(o.isLight)stats.lights++;
  if(!o.geometry)return;
  if(o.name.includes('apron'))stats.deckReceives=o.receiveShadow;
  let radius=Infinity,moving=o.name.includes('Gulls')||o.name.includes('spray');
  for(let k=0;k<o.geometry.attributes.position.count;k++){
    v.fromBufferAttribute(o.geometry.attributes.position,k).applyMatrix4(o.matrixWorld);
    if(!Number.isFinite(v.lengthSq()))stats.finite=false;
    if(!moving&&v.y>.01)radius=Math.min(radius,Math.hypot(v.x,v.z));
  }
  stats.minimumStructureRadius=Math.min(stats.minimumStructureRadius,radius);
 });
 const birds=bay.root.children.find(o=>o.name.includes('Gulls'));
 const test=()=>[birds?.geometry.attributes.position.getX(0),bay.root.children.find(o=>o.name==='Mooring buoy')?.position.y,bay.root.children.find(o=>o.isGroup)?.children[0]?.rotation.z];
 const a=test();bay.update(.05,4.1);const b=test();stats.dynamic=a.map((v,i)=>v!==b[i]);bay.update(.0,4);
 return stats;
};




const q=new URL(location).searchParams;
let camName=Object.hasOwn(views,q.get('view'))?q.get('view'):'hero';
window.shot(camName);window.done=true;
if(!q.has('still')){
  const names=Object.keys(views);
  window.addEventListener('keydown',e=>{if(names[+e.key-1])camName=names[+e.key-1]});
  const play=t=>{window.shot(camName,t/1000+4);requestAnimationFrame(play)};
  requestAnimationFrame(play);
}
