import * as T from 'three'
import {mat} from './geo.js'
import {rng} from './config.js'
const ochre=mat(0xcb691e,.62,.38),safety=mat(0xf3af34,.43,.31),ivory=mat(0xdac8a5,.5,.24)
const truss=mat(0x414447,.39,.65),tire=mat(0x292931,.67,.13),gray=mat(0x81878b,.32,.54)
const windowBlue=mat(0x1a3039,.142,.47),fluor=mat(0xfff3ce,.23,.33,3.4),amber=mat(0xff7d14,.32,.22,2.1)
const colors=[0x275061,0x8c3021,0x235e60,0x91451e,0xa49879,0x384359]
export function freightYard(k,station,Y,low,course){
 const rand=rng(811)
 function container(x,z,a,tier,idx){
  const {box,rod}=station(k,{x,z,a}),y=tier*2.53,paint=mat(colors[idx%6],.56,.35),ink=idx%6===4?truss:ivory
  box(0,y+1.25,0,2.43,2.47,6.21,paint)
  for(const d of [-1,1]){
   if(!low)for(let n=-11;n<=11;n++)box(1.23*d,y+1.27,n*.26,.048,2.19,.115,paint)
   for(const side of [-1,1]){
    box(1.21*d,y+1.25,3.1*side,.122,2.49,.097,truss)
    for(const h of [.11,2.4]){
     box(1.23*d,y+h,0,.095,.122,6.24,paint)
     box(0,y+h,3.1*side,2.48,.11,.094,truss)
    }
    for(const t of [.28,.937])box(t*d,y+1.239,3.144*side,.036,2.2,.05,gray)
    box(.6*d,y+1.25,3.12*side,1.136,2.18,.033,paint)
   }
   for(let i=0;i<3;i++)box(d*1.275,y+1.43,-1.75+i*.352,.033,.65,.168,ink,.0)
   box(d*1.266,y+1.831,1.98,.025,.28,1.46,ink)
   box(d*1.266,y+1.568,2.29,.025,.092,.84,ink)
   box(-.78,y+1.811,3.15*d,.29,.211,.035,safety)
  }
 }
 for(const [x,start,count,dx] of [[-40,3,11,0],[-16,10,6,0],[40,-4,12,0],[14,28,2,0],[-24,95,8,1],[-32,-30,11,1]]){
  for(let j=0;j<count;j++){
   const tall=1+Math.floor(rand()*2.6)
   for(let i=0;i<tall;i++)container(x+dx*j*6.52,start+(1-dx)*j*6.6,dx*1.5708+.014*rand(),i,Math.floor(rand()*6))
  }
 }
 // Elevated travelling gantry, two tracks, hoist drum, steel cable and spreader.
 for(const [x,z,a] of [[-28,38,0],course.dock===2?[28,33,0]:[26,61,-.15]]){
  const {box,rod}=station(k,{x,z,a})
  for(const side of [-1,1]){
   const u=9.45*side
   box(u,.29,0,1.12,.78,9.2,truss)
   for(const v of [-1,1]){
    const end=v*3.74
    box(u,.71,end,1.5,.64,1.92,ochre)
    rod([u,.8,end],[u,11.42,v*.853],.58,ochre)
    rod([u,1.1,end],[u-side*.91,10.88,v*1.26],.27,ochre)
    for(let j=0;j<8;j++)box(u-side*.41,1.65+j*1.12,v*(3.51-.31*j),.925,.156,.106,truss)
    for(let i=0;i<3;i++)box(u-side*.449,1.48+i*.42,end*.885,.26,.221,.15,safety)
    box(0,10.72,1.13*v,23.2,1.18,.52,ochre)
    box(0,10.09,1.13*v,23.43,.13,.69,safety)
    box(0,11.393,1.13*v,23.44,.15,.69,truss)
    for(const h of [11.83,12.34])box(0,h,1.402*v,23.45,.049,.045,safety)
   }
   for(let j=-10;j<=10;j++){
    box(j,11.914,side*1.394,.046,1.058,.042,safety)
    if(j%3===0)box(j,10.61,side*1.435,.377,.84,.13,ivory,-.52)
   }
   for(const u of [-6,-2,2,6]){
    box(u,9.96,side*1.11,1.54,.27,.62,truss)
    box(u,9.785,side*1.11,1.47,.128,.48,fluor)
   }
  }
  const u=x<0?-3.94:3.8
  box(u,10.22,0,3.7,1.14,2.73,truss)
  for(const v of [-1,1]){
    for(const side of [-1,1])rod([u+1.31*side,10,.8*v],[u+1.04*side,7.48,.66*v],.045,tire,true)
    box(u,7.41,.65*v,3,.233,.224,safety)
  }
  box(u,7.12,0,1.17,.46,1.47,ochre)
  box(7.91,9.16,.6,2.04,1.9,2.5,safety)
  box(7.91,9.32,.64,2.08,1.05,2.52,windowBlue)
  for(const i of [-1,0,1])box(7.91+i*.983,9.32,1.926,.065,1.22,.053,truss)
  box(7.91,10.02,.6,2.29,.145,2.837,ochre)
  for(const i of [-1,1])box(i*10.63,11.58,1.1,.23,.38,.23,amber)
 }
 // A pump gallery with alternating painted silos and a pipe bridge.
 const drum=new T.CylinderGeometry(1,1,1,low?14:28),collar=new T.TorusGeometry(1,.014,5,low?16:36)
 for(const [x,z,h,r] of [[-8,14,10,2.8],[-8,22,12,3],[-9,47,10,3.2],[-10,56,13,3.3],[6,65,9,3.1],[course.dock===2?10:14,65,7,2.5]]){
   const y=Y(x,z),body=rand()>.5?ivory:gray
   k.solid(drum,[x,y+h*.5,z],[r,h,r],body)
   k.solid(drum,[x,y+h*.79,z],[r+.026,1.32,r+.026],ochre)
   k.solid(drum,[x,y+h+.15,z],[r+.16,.32,r+.16],truss)
   for(const v of [1.2,3.3,h-.25,h+.865,h+1.293])k.solid(collar,[x,y+v,z],[r+.067,r+.067,r+.067],v>h?safety:truss,[Math.PI*.5,0,0])
   for(let n=0;n<14;n++){
      const a=n*6.283/14
      k.box(x+r*Math.cos(a),y+h+.779,z+r*Math.sin(a),.068,1.13,.068,safety)
   }
   for(const sign of [-1,1])k.box(x-r-.14,y+h*.5,z+sign*.334,.08,h+.68,.063,truss)
   if(!low)for(let j=.43;j<h+.62;j+=.34)k.box(x-r-.14,y+j,z,.08,.05,.69,gray)
 }
 for(const x of [-12.96,-12.18]){
   k.beam([x,7.65,20],[x,7.65,52],.56,.56,gray,true)
   for(const z of [20,52])k.beam([x,1,z],[x,7.65,z],.54,.54,gray,true)
 }
 for(const z of [21,30,39,49]){
   k.box(-12.6,3.72,z,.31,7.439,.31,ochre);k.box(-12.6,7.25,z,2.108,.282,.39,truss)
 }
 // Strong graphic cues through the blind chicane.
 for(const s of [58,116,142,170,206,281]){
   const side=s===170?1:-1
   const {box}=station(k,course.at(s,side*(course.halfWidth+1.29)))
   for(const d of [-1,1])box(d*.717,1.75,0,.102,3.54,.09,gray)
   box(0,2.97,0,2.17,1.16,.083,ochre)
   for(const i of [-1,0,1])box(i*.655,2.98,.056,.32,1.03,.062,ivory,.49*side)
 }
}

