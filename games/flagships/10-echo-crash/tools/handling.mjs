// Laboratory repeatability only. Local hardpack with no traffic, relief or ruts.
// All forces, shifts, steering, contacts and frame yielding use gameplay code.
import {Race} from '../src/race.js'
import {direction,place} from '../src/dynamics.js'
import {drive} from '../src/tyres.js'
import {step} from '../src/config.js'
import {pathToFileURL} from 'node:url'
const plane={height:()=>0,depth:()=>0,press:()=>{}}
function rig(id,opponent){
 const r=new Race({},false,id,true)
 const m=r.hero,o=r.cars.find(c=>c.id&&c.type===opponent)
 r.cars=o?[m,o]:[m]
 for(const b of [...r.world.bodies])if(!r.cars.includes(b.owner))r.world.removeBody(b)
 for(const c of r.cars){
   place(c,{x:0,a:0,z:c===o?-(m.spec.l+o.spec.l)*.5-.27:0},plane)
   c.b.position.y=c.spec.cg
 }
 const advance=(cmd={})=>{
   r.t+=step
   for(const c of r.cars)drive(c,c===m?cmd:{},plane,r.t,()=>0)
   r.rig.advance(r)
 }
 return {r,m,o,advance}
}
export function handling(id){
 const {m,advance}=rig(id)
 let zero60=0
 for(let i=1;i<=1200;i++){
   advance({gas:1})
   if(-m.b.velocity.z>=60/3.6){zero60=i*step;break}
 }
 const {m:brake,advance:stop}=rig(id)
 brake.b.velocity.z=-60/3.6
 for(let i=0;i<900&&-brake.b.velocity.z>.15;i++)stop({brake:1,ai:true})
 const {m:turn,advance:steer}=rig(id)
 turn.b.velocity.z=-40/3.6
 for(let i=0;i<54;i++)steer({steer:.55})
 return {model:m.spec.key,zero60:+zero60.toFixed(2),brake60:+(-brake.b.position.z).toFixed(2),yawDeg:+(direction(turn.b)*180/Math.PI).toFixed(2),gear:m.gear}
}
export function rearEnd(attacker,target){
 const {r,m,o,advance}=rig(attacker,target)
 m.b.velocity.z=-15
 for(let i=0;i<9&&!r.hits.length;i++)advance()
 const a=-m.b.velocity.z,b=-o.b.velocity.z
 for(let i=0;i<61;i++)advance()
 return {striker:m.spec.key,target:o.spec.key,initialKmh:54,afterKmh:[a,b].map(v=>+(v*3.6).toFixed(2)),crushCm:[m.frame.front*m.spec.scale[2],o.frame.rear*o.spec.scale[2]].map(v=>+(v*100).toFixed(1)),panels:[m.loss,o.loss],health:[m.health,o.health].map(h=>+h.toFixed(3)),impulse:Math.round(r.hits[0]?.j||0),momentumRatio:+((m.spec.kg*a+o.spec.kg*b)/(15*m.spec.kg)).toFixed(4)}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 console.log(JSON.stringify({handling:[0,1,2,3].map(handling),rearEnd:[rearEnd(3,0),rearEnd(0,3),rearEnd(1,0),rearEnd(2,0)]},null,2))
