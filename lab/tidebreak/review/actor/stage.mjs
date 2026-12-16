
import * as T from '../../play/vendor/three.module.min.js'
import {createRider} from '../../play/rider.mjs'
const qs=new URLSearchParams(location.search);
const lite=qs.has('lite');
const gl=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
document.body.appendChild(gl.domElement);
gl.setSize(innerWidth,innerHeight);gl.setPixelRatio(1);
gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.06;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,innerWidth/innerHeight,.06,100);
scene.background=new T.Color(0x1c394a);
scene.add(new T.HemisphereLight(0xc0e1ff,0x8a8798,1.34));
for(const [c,i,x,y,z] of [[0xffe0af,3.4,-4,8,2],[0x98faff,2.5,2,4,-5],[0x8fb6ff,.6,6,4,3]]){
  const d=new T.DirectionalLight(c,i);d.position.set(x,y,z);scene.add(d);
}
const grid=new T.GridHelper(60,60,0x345160,0x223d4a);grid.position.y=-.004;scene.add(grid);
const ctx=gl.getContext(),info=ctx.getExtension('WEBGL_debug_renderer_info');
const hardware=info?ctx.getParameter(info.UNMASKED_RENDERER_WEBGL):ctx.getParameter(ctx.RENDERER);
const start=performance.now(),r=createRider({lite});
const build=performance.now()-start;
scene.add(r.root);
const shadow=new T.Mesh(new T.CircleGeometry(.62,32),new T.MeshBasicMaterial({color:0x071625,transparent:true,opacity:.47}));shadow.rotation.x=-Math.PI/2;shadow.scale.set(1.2,.71,1);scene.add(shadow);
const passes={
  guarded:[175,24,8.8,{guard:1}],sprinting:[70,24,8.8,{speed:1,forward:1}],flank:[-135,21,8.8,{idle:true}],recoil:[45,37,8.8,{charge:1,recoil:1}],
  rear:[0,39,8.6,{idle:true}],front:[174,13,8.2,{idle:true}],side:[83,12,8.3,{idle:true}],
  beauty:[28,24,8.9,{idle:true}],dash:[9,39,8.7,{dash:1,speed:1,forward:1}],
  guard:[4,41,8.7,{guard:1}],volley:[-8,37,9.2,{volley:1,charge:1}],
  run:[-8,39,8.7,{speed:1,forward:1}],slide:[4,41,8.5,{speed:1,strafe:1,forward:0}],
  small:[1,40,23.2,{idle:true}],dead:[9,35,8.4,{dead:true}],
};
let time=0;
function render(mode='rear',frames=60,offset=0){
  const [yaw,pitch,d,state]=passes[mode];
  const a=(yaw+offset)*Math.PI/180,b=pitch*Math.PI/180;
  camera.position.set(d*Math.sin(a)*Math.cos(b),1.53+d*Math.sin(b),d*Math.cos(a)*Math.cos(b));camera.lookAt(0,1.53,0);
  for(let i=0;i<frames;i++){time+=1/60;r.update(1/60,{time,...state});}
  gl.render(scene,camera);
  return {mode,calls:gl.info.render.calls-2,triangles:gl.info.render.triangles-32,build,renderer:hardware};
}
window.review=render;
window.bench=async()=>{
  const times=[],intervals=[];let last=0;
  for(let i=0;i<90;i++){
    const now=await new Promise(requestAnimationFrame);if(i>10)intervals.push(now-last);last=now;const t=performance.now();
    render('run',1,Math.sin(i/17)*22);times.push(performance.now()-t);
  }
  times.sort((a,b)=>a-b);intervals.sort((a,b)=>a-b);
  const t=performance.now();for(let i=0;i<2000;i++)r.update(1/60,{time:i/60,speed:1,forward:1});
  return{frameP50:intervals[39],frameP95:intervals[75],frameMean:intervals.reduce((a,b)=>a+b,0)/intervals.length,cpuUpdate:(performance.now()-t)/2000,submitP50:times[45],submitP95:times[85]};
};
window.ready=render(qs.get('pose')||'rear');
if(qs.has('play')){
 const tick=()=>{render(qs.get('pose')||'run',1);requestAnimationFrame(tick);};tick();
}

