import {fleet} from '../play/flock.mjs'
import {createPilot} from '../play/pilot-stack.mjs'
const f=fleet({lite:false}),p=createPilot(),g=document.querySelector('canvas').getContext('2d')
g.imageSmoothingEnabled=false;g.fillStyle='#52945f';g.fillRect(0,0,520,270)
for(let i=0;i<2;i++){
 let k=0
 for(const type of ['wing','crab','ray','boss']){
  const a=(1.08+i*1.75)*Math.PI
  f.paint(g,{age:1,dx:Math.sin(a),dz:Math.cos(a),type,id:k,hp:3,max:3,aegis:type==='ray'},[36,103,195,334][k++],65+i*136,1,2.8)
 }
}
p.draw(g,458,104,1,{dx:.7,dz:.7,idle:true,time:1.5})
f.dock(g,472,228,1,1.53,0,{stage:0,beacons:0,phase:'dock'})
