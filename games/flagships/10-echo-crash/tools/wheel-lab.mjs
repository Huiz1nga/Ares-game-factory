// Dedicated left-front strike, using the game solver and renderer. This is
// an isolated, repeatable two-car experiment, not a capture of a full race.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const preview=process.argv.includes('--preview')
const dir='qa/look08/lab',tmp='work/fleet08/lab'
for(const folder of [dir,tmp])mkdirSync(folder,{recursive:true})
const count=126
const entry=`
import {View} from './src/view.js'
import {Race} from './src/race.js'
import {drive} from './src/tyres.js'
import {place} from './src/dynamics.js'
import {step} from './src/config.js'
import {Vec3} from 'cannon-es'
const r=new Race({},false,0,true)
for(const m of r.cars)if(m.id&&m.type!==3)r.world.removeBody(m.b)
r.cars=r.cars.filter(m=>m.b.world)
r.help=false
const [a,b]=r.cars
place(a,{x:-26.5,z:56,a:0},r.soil)
place(b,{x:-31.6,z:53.3,a:Math.PI*.5},r.soil)
b.b.velocity.x=14
r.tape.length=0
const corner=new Vec3(-.845,-a.spec.cg,-1.43)
const rotor=new Vec3(-.845,.31-a.spec.cg,-1.43)
function advance(){
 r.t+=step
 for(const m of [a,b])drive(m,{},r.soil,r.t)
 r.rig.advance(r)
 r.store()
 // The roost renderer reads all eight track channels, even in a two-car test.
 while(r.tape.at(-1).cars.length<8)r.tape.at(-1).cars.push({contact:0})
}

const v=new View(document.querySelector('canvas'),r)
v.shot='contact'
const cam=v.camera,update=cam.updateProjectionMatrix.bind(cam)
let i=-1
const smooth=(x,start,end)=>{
  const t=Math.max(0,Math.min(1,(x-start)/(end-start)))
  return t*t*(3-2*t)
}
// Follow the exposed brake until the truck draws level, then crane above
// the approaching grille to keep the separated wheel and sill in sight.
cam.updateProjectionMatrix=()=>{
 const hub=a.b.pointToWorldFrame(rotor),u=smooth(i,0,80)
 const rise=smooth(i,39,109)
 const fx=hub.x-.44+.41*u+.28*rise,fy=.87-.308*u-.23*rise,fz=hub.z+.35-.59*u-.22*rise
 cam.position.set(fx+2.18-.6*u-1.14*rise,1.15+.24*u+3.52*rise,fz-5.7+1.89*u+1.29*rise)
 cam.lookAt(fx,fy,fz)
 cam.fov=31.3;update()
}
window.next=render=>{
 i++
 advance()
 const frame=r.sample(),w=a.dropped[4]?.b
 if(!render)return
 v.draw(frame,r,false,step,false)
 return {
  image:v.r.domElement.toDataURL('image/jpeg',.984).split(',')[1],
  i,t:r.t,cam:cam.position.toArray(),body:a.b.position.toArray(),truck:b.b.position.toArray(),
  corner:a.b.pointToWorldFrame(corner).toArray(),hub:a.b.pointToWorldFrame(rotor).toArray(),
  damage:a.damage.length,loss:a.loss,hubs:a.hubs.slice(),contact:a.contact,mass:a.b.mass,
  wheel:w&&{p:w.position.toArray(),q:w.quaternion.toArray(),v:w.velocity.toArray(),kg:w.mass},
  hits:r.hits.map(h=>({t:h.t,j:h.j,car:h.b}))
 }
}`
const out=await build({stdin:{contents:entry,resolveDir:process.cwd()},format:'iife',bundle:true,minify:true,write:false})
const path=tmp+'/wheel.html'
writeFileSync(path,'<!doctype html><style>*{margin:0}</style><canvas></canvas><script>'+out.outputFiles[0].text+'</script>')
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu']})
const row=[],errors=[]
try{
 const p=await browser.newPage({viewport:{width:preview?800:1440,height:preview?450:810}})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(pathToFileURL(path).href)
 for(let i=0;i<count;i++){
  const render=!preview||[0,6,10,17,25,33,42,54,65,72,84,97,108,count-1].includes(i)
  const frame=await p.evaluate(render=>window.next(render),render)
  if(!render)continue
  const {image,...stats}=frame
  row.push(stats)
  writeFileSync(tmp+'/'+(preview?'pre':'frame')+String(i).padStart(3,'0')+'.jpg',Buffer.from(image,'base64'))
  if(!preview&&i%30===0)console.log(i,count)
 }
}finally{await browser.close()}
assert.deepEqual(errors,[])
if(preview)process.exit(0)
const shed=row.find(f=>f.wheel)
assert(shed&&shed.hubs[0]===1&&shed.wheel.kg>0)
assert(shed.hits.some(h=>h.car!=null&&h.j>10000))
assert(row.every(f=>!f.wheel||f.wheel.q.every(Number.isFinite)))
const drop=row[0].corner[1]-Math.min(...row.map(f=>f.corner[1]))
assert(drop>.08)
const distance=Math.max(...row.filter(f=>f.wheel).map(f=>Math.hypot(...f.wheel.p.map((p,k)=>p-f.hub[k]))))
assert(distance>1)
const film=dir+'/Wheel-08.mp4'
execFileSync('ffmpeg',['-v','error','-y','-framerate','30','-i',tmp+'/frame%03d.jpg','-frames:v',String(count),'-an','-c:v','libx264','-crf','16','-preset','fast','-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p','-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',film])
const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=width,height,codec_name,pix_fmt,duration,nb_frames,r_frame_rate','-of','json',film],{encoding:'utf8'})).streams[0]
assert.equal(+probe.nb_frames,count)
assert.equal(probe.codec_name,'h264')
assert.equal(probe.pix_fmt,'yuv420p')
const result={mode:'controlled left-front strike',physicsHz:120,captureHz:30,initialTruckSpeedMps:14,shed:shed.i,peakDropMetres:drop,maxSeparationMetres:distance,maxWheelCentreY:Math.max(...row.map(f=>f.wheel?.p[1]||0)),hits:row.at(-1).hits,probe,errors}
console.log(result)
writeFileSync(dir+'/Wheel-08.json',JSON.stringify({...result,frames:row},null,2))

