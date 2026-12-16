// No formal command exists. Exercise 25 synthetic role matrices and discard every source row.
import {spawnSync,execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {here,method,closure,save} from './closure.mjs'
import {syntheticOnly} from './isolate.mjs'
import {SingleDispatch,checkConfig} from './sealed-state.mjs'
import {summarize,failure,evidence,primary} from './score.mjs'
import {capture,maxFrames} from './capture.mjs'
import {modes,trialFrames} from '../paired-protocol/register.mjs'
function environment(){
  const chrome=execFileSync('pwsh.exe',['-NoProfile','-NonInteractive','-Command',
    "[Console]::Write((Get-Item -LiteralPath (Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe')).VersionInfo.FileVersion)"],
    {windowsHide:true,cwd:here,encoding:'utf8',timeout:12000})
  assert.match(chrome,/^\d+(\.\d+){3}$/)
  return {node:process.version,chrome,parallel:2,displayHz:60,trialFrames,maxFrames,reuse:false}
}
async function rehearsal(){
  const begin=Date.now()
  const host=environment(),impl=method()
  const {sources,manifest}=await closure()
  const candidate=save('public-closure',manifest)
  console.log('public closure',manifest.digest,'files',Object.keys(manifest.files).length,'identities',manifest.pool.count)
  const n=25,groups=Object.fromEntries(modes.map(k=>[k,Array(n)])),book=new SingleDispatch(n)
  const requests=[]
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){
    const k=modes[(i+j)%3]
    requests.push({i,k,ticket:book.claim(i,k)})
  }
  const answers=syntheticOnly(manifest)
  const times=[]
  let cursor=0,done=0
  const started=Date.now()
  async function worker(){
    while(cursor<requests.length){
      const {i,k,ticket}=requests[cursor++]
      const link=i+1
      const begin=Date.now()
      let reason='completed'
      try{
        const a=answers[i][k]
        assert.equal(a.mode,k)
        const observation=a.flags.ready?await capture(sources,checkConfig(a.config)):null
        if(observation&&(observation.error||observation.action?.error||observation.visual?.error||observation.long?.error))reason='invalid'
        groups[k][i]=evidence(link,a,observation)
      }catch{
        reason='invalid'
        groups[k][i]=failure(link,k,'invalid-answer')
      }
      book.settle(ticket,reason)
      times.push(Date.now()-begin)
      if(++done%15===0)console.log('aggregate progress',done,'/',requests.length)
    }
  }
  await Promise.all([worker(),worker()])
  const elapsed=Date.now()-started
  const dispatch=book.finish(),stats=summarize(groups,n)
  const post=await closure().then(x=>x.manifest.digest).catch(()=>null)
  assert.equal(method().methodDigest,impl.methodDigest,'method changed, result not released')
  assert.deepEqual(environment(),host)
  times.sort((a,b)=>a-b)
  const report={kind:'public-only-W',formal:false,groups:n,primary,dispatch,host,
    candidate,candidateDigest:manifest.digest,method:impl,stableSource:post===manifest.digest,
    ms:{total:Date.now()-begin,play:elapsed,p50:times[37],p90:times[67],max:times.at(-1)},...stats}
  const result=save('aggregate',report)
  console.log('summary',result.name,'integrity',result.digest,'stable',report.stableSource,dispatch,report.ms)
  console.table(Object.fromEntries(modes.map(k=>[k,Object.fromEntries(
    ['supported','trial','progress','win5','legacy','strict','jointProgress','longVerified','longGain','longWin'].map(metric=>[metric,stats.totals[k].flags[metric].yes])
  )])))
  if(dispatch.invalid||!report.stableSource)process.exitCode=1
}
if(process.argv.length!==3||process.argv[2]!=='--dry'){
  console.error('Only --dry is supported. No sample, plan or input file is accepted.');process.exitCode=2
}else if(!vm.SourceTextModule){
  const child=spawnSync(process.execPath,['--experimental-vm-modules','--no-warnings',fileURLToPath(import.meta.url),'--dry'],
    {cwd:here,windowsHide:true,stdio:'inherit',env:{SystemRoot:process.env.SystemRoot,ProgramFiles:process.env.ProgramFiles,Path:process.env.Path}})
  process.exitCode=child.status??1
}else{
  try{await rehearsal()}catch{console.error('Stopped before release. Check public closure, runtime and method consistency.');process.exitCode=1}
}
