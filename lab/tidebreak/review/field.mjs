
import {squash,layout,river} from '../play/valley.mjs'
import {meadow} from '../play/meadow.mjs'
import {createGrove} from '../play/grove.mjs'
import {createPilot} from '../play/pilot-stack.mjs'
const pilot=createPilot(),canvas=document.querySelector('canvas'),plants=layout(),land=meadow(canvas,plants),grove=createGrove()
const layer=document.createElement('canvas'),g=layer.getContext('2d')
let w=layer.width=640,h=layer.height=360;land.resize(w,h)
g.imageSmoothingEnabled=false
window.look=(x=0,z=2,unit=22,t=2.9,hx=0,hz=3,freeze=false)=>{
  const pos=(a,b)=>[Math.round((a-x)*unit+w/2),Math.round((b-z)*unit*squash+h/2)]
  const n=land.begin({x,z,unit,t,jetA:[hx-1.18,hz,2.93,1.06],jetB:[hx+1.18,hz,2.93,-1.06],hero:{x:hx,z:hz,dx:.5,dz:-.86},power:0,marks:freeze?[{x:-5,z:2,size:2.3,age:.68}]:[]})
  g.clearRect(0,0,w,h)
  for(let a of plants){
    const [u,v]=pos(a.x,a.z)
    if(u< -4*unit||u>w+4*unit||v< -2*unit||v>h+7*unit)continue
    grove.draw(g,a.kind,a.variant,u,v,a.scale*unit/22,t,Math.sin(a.phase+t))
  }
  const [u,v]=pos(hx,hz)
  const a=t*.7
  pilot.draw(g,u,v-4,unit/22,{time:t,dx:Math.sin(a),dz:Math.cos(a),idle:true,speed:0,strafe:0,forward:0,dash:0,guard:0,charge:.68,volley:0,recoil:0,hurt:0,dead:false})
  land.end(layer,0)
  return n
}
window.look()
