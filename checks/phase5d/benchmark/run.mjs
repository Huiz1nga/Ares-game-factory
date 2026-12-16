// Public methods, a single reservation, candidate preflight, and a separate later operator command.
import {readdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {arch,release} from 'node:os'
import {H,local,here,read,doc,must,valid,sha,digest,save,verify,verifyH,safeDir} from './paths.mjs'
import {restoreH,stageNext,hPopulation,population,delta,engines} from './bundle.mjs'
import {pilot} from './lane.mjs'
import {seal,publicCommitment,approvedPacket} from './sample.mjs'
import {exclusive,journal} from './privacy.mjs'
export function methods(){
  const observationSHA=sha(read(join(here,'../../../.local/weave/frozen-h/checks/phase5c/audit/aggregate/observe.mjs')))
  must(observationSHA==='d97bce41bb0951f57a498968cf763c29b136341e7653dbd2f0ec96e1e46456d1','public observer')
  const list=[...readdirSync(here).filter(n=>n.endsWith('.mjs')).sort(),'PROTOCOL.md','INTENT.md']
  const scripts=Object.fromEntries(list.map(n=>[n,sha(read(join(here,n)))]))
  const record={name:'11i-independent-paired-v1',H:digest(verifyH()),observationSHA,scripts}
  return {record,method:digest(record)}
}
function host(){
  const p=spawnSync('pwsh.exe',['-NonInteractive','-NoProfile','-NoLogo','-Command',
    "[Console]::Write($PSVersionTable.PSVersion.ToString()+' '+(Get-Item -LiteralPath (Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe')).VersionInfo.FileVersion)"],
    {windowsHide:true,timeout:15000,encoding:'utf8'})
  const [pwsh,chrome]=p.stdout?.trim().split(' ')??[]
  must(p.status===0&&[pwsh,chrome].every(x=>/^[0-9]+(\.[0-9]+){2,3}$/.test(x)),'local tools')
  return {platform:release(),arch:arch(),chrome,pwsh,node:process.version}
}
export function parse(args){
  if(!args.length)return 'verify'
  if(args.length===1&&['restore','methods','seal','verify','prepare'].includes(args[0]))return args[0]
  if(args.length===2&&args[0]==='assess'&&valid(args[1]))return args[0]
  throw Error('invalid mode')
}
function once(path,v){
  if(!existsSync(path))save(path,v)
  must(digest(doc(path))===digest(v),'different binding')
}
export function accept(stored,context,expected){
  must(valid(expected)&&digest(stored)===expected&&digest(context.record)===expected&&
    context.record.method===methods().method,'candidate mismatch')
}
async function prepare(saved=null){
  const {method}=methods()
  const certificate=publicCommitment(method)
  const base=hPopulation(),before={dir:H,files:verifyH()}
  const after=saved?{dir:join(local,'V-'+digest(saved.next).slice(0,20)),files:saved.next}:stageNext()
  verify(after.dir,after.files)
  const diff=delta(base,population(after.dir))
  must(digest(base)===certificate.identity,'population mismatch')
  const ready=[await pilot(before),await pilot(after)]
  verify(before.dir,before.files);verify(after.dir,after.files)
  const record={method,certificate,old:before.files,next:after.files,identities:diff.counts,ready,
    engines:[engines(before.files),engines(after.files)],tools:host(),frame:1000,concurrency:4,paintWidth:5}
  return {base,before,after,bad:diff.bad,record}
}
let stage='command'
async function cli(args){
  const mode=parse(args)
  stage=mode
  if(mode==='restore'){console.log({publicSources:Object.keys(restoreH()).length});return}
  const {record,method}=methods()
  if(mode==='methods'){console.log({method});return}
  if(mode==='seal'){
    once(join(here,'method.json'),{record,method})
    console.log(seal(method,hPopulation()));return
  }
  must(digest(doc(join(here,'method.json')))===digest({record,method}),'methods')
  const certificate=publicCommitment(method)
  if(mode==='verify'){console.log(certificate);return}
  if(mode==='prepare'){
    const {record:v}=await prepare()
    const candidate=digest(v)
    once(join(here,'candidate-'+candidate+'.json'),v)
    console.log({diagnosticOnly:true,method,candidate,identity:v.identities,files:[Object.keys(v.old).length,Object.keys(v.next).length],
      engineCounts:v.engines.map(x=>x.length),identicalSources:digest(v.old)===digest(v.next)})
    return
  }
  // Only the subsequent explicit release of this exact public candidate can run the following branch.
  const expected=args[1]
  const saved=doc(join(here,'candidate-'+expected+'.json'))
  must(digest(saved)===expected,'wrong release')
  const {evaluate}=await import('./pipeline.mjs')
  const context=await prepare(saved)
  accept(saved,context,expected)
  await exclusive(certificate.registration,async guard=>{
    const proof={expected,certificate}
    const folder=safeDir(join(local,'evidence'))
    once(join(folder,'authority.json'),proof)
    guard();stage='internal verification'
    const t=approvedPacket({accepted:expected,scope:digest(context.record),population:context.base,certificate})
    try{
      const check=()=>{guard();must(digest(doc(join(folder,'authority.json')))===digest(proof),'session')}
      stage='paired processing'
      const report=await evaluate({cases:t.cases,H:context.before,next:context.after,bad:context.bad,
        log:journal(join(folder,'data'),t.key,expected,check),scope:expected,key:t.key,guard:check,
        progress:processed=>console.log({processed})})
      stage='terminal check'
      check()
      accept(saved,context,expected)
      must(digest(host())===digest(saved.tools)&&report.pairs===1000&&report.positions===3000,'closure')
      once(join(folder,'aggregate.json'),report)
      console.log({pairs:1000,sourceReview:'pending',humanEvidence:false})
    }finally{t.close()}
  })
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const halt=()=>{console.error({stopped:true,stage});process.exitCode=1}
  process.setUncaughtExceptionCaptureCallback(()=>{halt();process.exit(1)})
  process.on('unhandledRejection',()=>{halt();process.exit(1)})
  cli(process.argv.slice(2)).catch(halt)
}
