import {meadow} from '../../../play/meadow.mjs';
import {layout,squash} from '../../../play/valley.mjs';
import {createGrove} from '../../../play/grove.mjs';
import {shade} from '../../../play/pixel.mjs';
import {createPilot} from '../../../play/pilot-stack.mjs';
const canvas=document.querySelector('canvas'),layer=document.createElement('canvas');
const w=640,h=360;
layer.width=w;layer.height=h;
const c=layer.getContext('2d');c.imageSmoothingEnabled=false;
const world=layout(),trees=createGrove(),land=meadow(canvas,world);land.resize(w,h);
const rig=createPilot(),kite=createPilot({rival:true});
window.duel=(mode=0,t=1.2)=>{
 const unit=mode?35:25,camX=.95,camZ=mode?-1.2:-1.1;
 const hero={kind:'pilot',x:mode?-1.35:-3.25,z:mode?.48:3.15,dx:mode?.21:.92,dz:mode?.97:-.4};
 const rival={kind:'kite',x:mode?3.25:4.6,z:mode?.48:-.78,dx:mode?-.21:-.92,dz:mode?.97:.4};
 const project=(x,z)=>[Math.round((x-camX)*unit+w*.5),Math.round((z-camZ)*unit*squash+h*.5)];
 c.clearRect(0,0,w,h);
 land.begin({x:camX,z:camZ,unit,t,jetA:[0,0,0,0],jetB:[0,0,0,0],hero});
 const items=world.concat(hero,rival).sort((a,b)=>a.z-b.z);
 for(const item of items){
   let [u,v]=project(item.x,item.z);
   if(u< -95||u>w+95||v< -15||v>h+200)continue;
   if(item.kind==='pilot'||item.kind==='kite'){
     const actor=item.kind==='pilot'?rig:kite;
     const zoom=unit/22;
     shade(c,u+6,v+3,68*zoom,27*zoom,.58);
     actor.draw(c,u,v,zoom,{time:t,dx:item.dx,dz:item.dz,idle:!!mode,charge:mode?0:.61,speed:mode?0:.61,forward:1});
   }else trees.draw(c,item.kind,item.variant,u,v,item.scale*unit/22,t,.33);
 }
 land.end(layer,0);
};
window.duel();window.ready=true;
