// Instrumented test, separate from the normal browser race recording.
// Play both roles at one fixed approach speed on the straight at the docks.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const dir=process.argv[2]||'qa/contact'
mkdirSync(dir,{recursive:true})
const entry=`
import {Race} from './src/race.js'
import {View} from './src/view.js'
import {drive} from './src/tyres.js'
import {place} from './src/dynamics.js'
import {step} from './src/config.js'
const striker=+location.hash.slice(1),r=new Race({},false,striker,true)
const a=r.hero,b=r.cars.find(c=>c.type===(striker===3?0:3))
for(const c of r.cars){
 const s=c===a?9:c===b?19.2:110+9*c.id
 c.s=s
 place(c,r.road.at(s,c===a||c===b?-1.2:0),r.soil)
}
const v=new View(document.querySelector('canvas'),r)
v.resize();v.shot='contact'
const cam=v.camera,update=cam.updateProjectionMatrix.bind(cam)
cam.updateProjectionMatrix=()=>{
  const z=(a.b.position.z+b.b.position.z)*.5
  cam.position.set(-21.77,2.26,z+1.47)
  cam.lookAt(-29.2,1.12,z)
  cam.fov=34.4;update()
}
a.b.velocity.z=-15.48
r.tape.length=0
let hit
window.drawContact=()=>{
 const speed=[a,b].map(c=>-3.6*c.b.velocity.z)
 r.t+=step
 for(const m of [a,b])drive(m,{},r.soil,r.t)
 r.rig.advance(r)
 const strike=r.hits.find(h=>h.b!=null)
 if(!hit&&strike)hit={t:r.t,speed,j:strike.j}
 r.store()
 const frame=r.sample()
 v.draw(frame,r,false,step,false)
 return {hit,kmh:[a,b].map(c=>-3.6*c.b.velocity.z),loss:[a.loss,b.loss],car:[a.spec.key,b.spec.key],time:r.t}
}`
const js=(await build({stdin:{contents:entry,resolveDir:process.cwd()},format:'iife',bundle:true,minify:true,write:false})).outputFiles[0].text
const path='work/impactlab.html'
writeFileSync(path,'<!doctype html><style>*{margin:0}</style><canvas></canvas><script>'+js+'</script>')
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:390}})
 p.on('pageerror',e=>console.error(e.message))
 for(const type of [3,0]){
  const row=[]
  await p.goto(pathToFileURL(path).href+'?trial='+type+'#'+type)
  for(let i=0;i<140;i++){
    const {image,...stats}=await p.evaluate(()=>{const s=drawContact();return {...s,image:document.querySelector('canvas').toDataURL('image/jpeg',.96).split(',')[1]}})
    row.push(stats)
    writeFileSync(dir+'/'+type+'-'+String(i).padStart(3,'0')+'.jpg',Buffer.from(image,'base64'))
  }
  console.log(row.at(-1));writeFileSync(dir+'/'+type+'.json',JSON.stringify(row))
 }
}finally{await browser.close()}
