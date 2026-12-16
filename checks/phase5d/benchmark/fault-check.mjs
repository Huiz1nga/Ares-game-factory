// Synthetic off-course driving sequence, real scene and shell, no library plan or selected work.
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {H,ref,here,verifyH,validator,sha,read,must,save} from './paths.mjs'
import {reason,render} from './screen.mjs'
verifyH()
const {graph,openRestricted}=await validator(H,'commons/isolate')
const {incomplete}=await validator(H,'commons/partial-host')
const files=graph()
const program="import {mounted,clockTrace} from './"+ref+"bridge/clock.mjs';"+
  "import {shell} from './"+ref+"supplement/run.mjs';import {createScene} from './production/forge/drive/index.mjs';"+
  "const config={engine:'drive',pattern:'sweep',feel:'snap',world:'ink',seed:42,difficulty:'normal',target:5,tempo:'watch'};"+
  "const trace=mounted(await shell(),createScene,config,()=>1,{cap:3600});"+
  "process.stdout.write(JSON.stringify({config,screen:clockTrace(trace)}))"
const event=spawnSync(process.execPath,['--permission','--no-warnings','--disallow-code-generation-from-strings',
  ...Object.keys(files).map(p=>'--allow-fs-read='+join(H,p)),'--input-type=module','-e',program],
  {env:{},cwd:H,windowsHide:true,timeout:25000,encoding:'utf8',maxBuffer:4000000})
must(event.status===0,'artificial motion')
const {config,screen}=JSON.parse(event.stdout)
must(screen.status!=='won'&&screen.actual.length,'incomplete controller expected')
const artificial={D:{config:null},E:{status:'inconclusive',first:screen,issues:[],layered:{config},sidecar:{screen}},
  runtime:sha(read(join(H,'production/forge/drive/index.mjs')))}
const control=structuredClone(artificial)
control.D.config=config
const normal=incomplete([control])
let nullRead=false
try{incomplete([structuredClone(artificial)])}catch(e){nullRead=e instanceof TypeError&&e.message.includes('engine')&&e.stack.includes('partial-host.mjs')}
const client=openRestricted(files)
const companions=[]
try{
  await client.ready()
  for(const engine of ['merge','settle','logic','idle'])companions.push(await client.exercise({...config,engine}))
}finally{await client.close()}
render(H,[artificial,...companions])
const saved={synthetic:true,fixedDirectionEnd:screen.status,originalInputVerified:normal[0]?.matched===true,
  onlyFallbackConfigTriggersTypeError:nullRead,independentReason:reason(artificial),
  neighborMeasurementCount:companions.filter(r=>r.E?.art?.screenWorld&&!r.E.art.screenWorld.error).length,
  oldPrivateRecordsAccessed:false}
console.log(saved)
must(saved.originalInputVerified&&nullRead&&saved.neighborMeasurementCount===4,'fault control')
if(process.argv.includes('--record'))save(join(here,'fault-check.json'),saved)
