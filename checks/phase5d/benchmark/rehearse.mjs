// Standalone imaginary cases. No original or future draw files. Do not use these observations as scores.
import {performance} from 'node:perf_hooks'
import {join} from 'node:path'
import {H,here,verifyH,validator,digest,must,save,sha,read} from './paths.mjs'
import {render,reason,processFault} from './screen.mjs'
verifyH()
const {supported,openRestricted,graph}=await validator(H,'commons/isolate')
const {draw}=await validator(H,'commons/rehearse')
const {incomplete}=await validator(H,'commons/partial-host')
const fixture=(k,i,j)=>({engine:k,pattern:['sweep','switch','pulse'][j%3],feel:['flow','snap','weight'][j%3],
  world:['ink','alpine','dusk','neon'][(i+j)%4],tempo:['steady','watch','quick','relaxed','strike','think'][(i+j)%6]})
function legacyProbe(){
  const config={...fixture('drive',0,0),difficulty:'normal',seed:42,target:5}
  const screen={actual:[[2,8]],status:'playing',score:0,final:digest('intentionally incomplete mock')}
  const r={n:0,D:{config:null},E:{status:'inconclusive',issues:[],layered:{config},sidecar:{screen}}}
  let observed=false
  try{incomplete([r])}catch(e){
    observed=e instanceof TypeError&&e.message.includes('engine')&&e.stack.includes('partial-host.mjs')
  }
  const control=structuredClone(r)
  control.D.config=config
  let controlReturns=false
  try{controlReturns=incomplete([control]).length===1}catch{}
  must(observed&&controlReturns,'inconclusive mock mechanism')
  return {fallbackConfigPresent:true,olderConfigNull:true,secondaryReaderTypeError:observed,controlReturns,
    newClassificationWithoutSecondaryReader:reason(r),inference:'possible mechanism only'}
}
const legacy=legacyProbe()
const width=5,items=[],stats={},calibration=[]
const t=performance.now()
let actionsMs=0,drawMs=0,bootMs=0
for(let j=0;j<6;j++){
  const start=performance.now()
  const client=openRestricted(graph())
  try{
    must(await client.ready(),'worker')
    const begin=performance.now()
    bootMs+=begin-start
    for(const [i,k] of supported.entries()){
      const r=await client.exercise(fixture(k,i,j))
      items.push(r)
      if(j===0&&i<5||k==='jump'&&j===2)calibration.push(structuredClone(r))
    }
    actionsMs+=performance.now()-begin
  }finally{await client.close()}
}
const reference=structuredClone(calibration)
draw(reference)
const begin=performance.now()
for(let i=0;i<items.length;i+=width){
  const rows=items.slice(i,i+width)
  render(H,rows)
  for(const r of rows){const k=reason(r);stats[k]=(stats[k]??0)+1}
  if((i+width)%25===0)console.log('synthetic',i+width)
}
drawMs=performance.now()-begin
for(let i=0;i<calibration.length;i+=width)render(H,calibration.slice(i,i+width))
let identical=0,typedDifference=0
for(const [i,a] of reference.entries()){
  const prev=a.E?.art?.screenWorld,next=calibration[i].E?.art?.screenWorld
  if(prev&&!prev.error&&digest(prev)===digest(next))identical++
  else if(prev?.error==='unmatched_frames_or_paint'&&next?.error==='short_tape')typedDifference++
}
const bad=structuredClone(calibration[0]),good=structuredClone(calibration[1])
bad.E.artInput={ticks:Array(60).fill(1),actual:[]}
delete good.E.art
render(H,[bad,good])
const separate=reason(bad)==='bad_schedule'&&!good.E.art?.screenWorld?.error&&!!good.E.art?.screenWorld
const byFault=[{error:{code:'ETIMEDOUT'}},{error:{code:'ENOMEM'}},{status:1}].map(processFault)
verifyH()
const result={mode:'invented-mechanical-configurations-only',cases:items.length,engines:supported.length,width,
  firstAttempt:items.filter(r=>r.E.first).length,motion:items.filter(r=>r.E.status==='observed').length,
  display:stats,legacy,calibration:{cases:calibration.length,identical,typedDifference,separate,simulatedExitReasons:byFault},
  timingMs:{boot:Math.round(bootMs),action:Math.round(actionsMs),draw:Math.round(drawMs),all:Math.round(performance.now()-t)},
  lowMemory:items.filter(r=>r.I?.lowMemory).length,methods:Object.fromEntries(['rehearse.mjs','screen.mjs','paths.mjs'].map(k=>[k,sha(read(join(here,k)))]))}
console.log(JSON.stringify(result))
if(process.argv[2]==='--record')save(join(here,'rehearsal.json'),result)
must(separate&&identical>=4&&typedDifference>=1&&identical+typedDifference===calibration.length,'calibration')
