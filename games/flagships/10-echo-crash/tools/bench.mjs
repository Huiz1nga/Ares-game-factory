import {World,Vec3} from 'cannon-es'
import {writeFileSync} from 'node:fs'
import {Race} from '../src/race.js'
import {step} from '../src/config.js'
import {drive} from '../src/tyres.js'
import {place,direction} from '../src/dynamics.js'
import {names} from '../src/course.js'

// Use the actual 07 body, inertia, suspension and drivetrain on a fresh,
// non-yielding level patch. No steering assist, traffic, walls or old ruts.
const flat={height:()=>0,depth:()=>0,press(){}}
function rig(contact,setup=0){
  const m=new Race().hero,b=m.b
  const world=new World({gravity:new Vec3(0,-9.81,0)})
  b.world.removeBody(b)
  world.addBody(b)
  m.setup=setup
  place(m,{x:0,z:0,a:0},flat)
  let tick=0
  function advance(input){
    drive(m,input,flat,++tick*step,contact)
    world.step(step)
    if(!Number.isFinite(b.position.z+b.velocity.z+b.quaternion.w))throw Error('Non-finite rig state')
  }
  // Allow the suspension to take the static wheel loads before measurement.
  for(let i=0;i<120;i++)advance({})
  return {advance,b,z0:b.position.z}
}

const round=v=>+v.toFixed(3)
const initialSpeed=60/3.6
const surfaces=names.map((name,i)=>{
  const {advance,b,z0}=rig(()=>i)
  b.velocity.set(0,0,-initialSpeed)
  let ticks=0
  while(Math.hypot(b.velocity.x,b.velocity.z)>.75){
    if(ticks++>=1000)throw Error(`Failed to stop on ${name}`)
    advance({brake:1,ai:true})
  }
  return {name,seconds:round(ticks*step),metres:round(z0-b.position.z)}
})
const starts=[0,1].map(setup=>{
  const {advance,b,z0}=rig(()=>1,setup)
  for(let i=0;i<Math.round(3/step);i++)advance({gas:1,steer:0})
  return {setup,kph:round(-b.velocity.z*3.6),metres:round(z0-b.position.z)}
})
const mixed=[0,1].map(left=>{
  const {advance,b}=rig(x=>x<0?left:0)
  b.velocity.set(0,0,-initialSpeed)
  const heading=direction(b)
  for(let i=0;i<Math.round(.5/step);i++)advance({brake:1,ai:true})
  return {left,headingDegrees:round((direction(b)-heading)*180/Math.PI)}
})
const data={massKg:round(new Race().hero.b.mass),surfaces,starts,mixed}
console.log(data)
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(data,null,2))

