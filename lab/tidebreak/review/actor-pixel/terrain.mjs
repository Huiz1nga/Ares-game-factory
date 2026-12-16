import {meadow} from '../../play/meadow.mjs';
import {layout,squash} from '../../play/valley.mjs';
import {createGrove} from '../../play/grove.mjs';
import {shade} from '../../play/pixel.mjs';
import {createPilot} from '../../play/pilot-stack.mjs';
const canvas=document.querySelector('canvas'),layer=document.createElement('canvas');
const w=640,h=360,unit=22;
layer.width=w;layer.height=h;
const c=layer.getContext('2d');c.imageSmoothingEnabled=false;
const world=layout(),trees=createGrove(),land=meadow(canvas,world);land.resize(w,h);
const rig=createPilot();
window.view=(a=2.43,t=.2,motion=false)=>{
 const camX=2.9,camZ=-2.7;
 const hero={x:2.48,z:-.74,dx:Math.sin(a),dz:-Math.cos(a)};
 const project=(x,z)=>[Math.round((x-camX)*unit+w*.5),Math.round((z-camZ)*unit*squash+h*.5)];
 c.clearRect(0,0,w,h);
 const [x,y]=project(hero.x,hero.z);
 land.begin({x:camX,z:camZ,unit,t,jetA:[0,0,0,0],jetB:[0,0,0,0],hero});
 const items=world.concat({kind:'pilot',x:hero.x,z:hero.z}).sort((a,b)=>a.z-b.z);
 for(const item of items){
   let [u,v]=project(item.x,item.z);
   if(u< -95||u>w+95||v< -15||v>h+200)continue;
   if(item.kind==='pilot'){
     shade(c,x+5,y+2,65,26,.57);
     rig.draw(c,x,y,1,{time:t,dx:hero.dx,dz:hero.dz,idle:!motion,speed:motion?1:0,forward:1});
   }else trees.draw(c,item.kind,item.variant,u,v,item.scale,t,.33);
 }
 land.end(layer,0);
};
window.view();window.ready=true;
