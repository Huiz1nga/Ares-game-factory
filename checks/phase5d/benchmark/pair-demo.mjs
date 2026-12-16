// Two synthetic arms only. No true subject is provided to either default plan.
import {randomBytes} from 'node:crypto'
import {mkdtempSync,realpathSync,rmSync} from 'node:fs'
import {join,resolve,dirname,basename} from 'node:path'
import {H,local,here,verifyH,digest,must,save,safeDir} from './paths.mjs'
import {stageNext,engines} from './bundle.mjs'
import {journal,mac} from './privacy.mjs'
import {evaluate} from './pipeline.mjs'
import {pilot} from './lane.mjs'
const home=mkdtempSync(join(safeDir(local),'demo-')),key=randomBytes(32),scope=digest(['artificial',Date.now()])
try{
  const old={dir:H,files:verifyH()},next=stageNext()
  const opening=performance.now(),start=await pilot(old),end=await pilot(next)
  const kinds=['drive','jump','fly','pulse','stealth','merge','settle','logic','idle','quest']
  const cases=kinds.map((engine,i)=>({token:mac(key,['mock',i]),request:{op:'invented',
    config:{engine,world:'ink',pattern:'sweep',feel:'snap',tempo:'watch'}}}))
  const input={cases,H:old,next,synthetic:true,log:journal(home,key,scope),scope,key}
  const before=performance.now()
  const first=await evaluate(input)
  const after=performance.now()
  const second=await evaluate(input)
  const done=performance.now()
  must(digest(first)===digest(second),'resume mismatch')
  const result={synthetic:true,workers:20,engineCounts:[engines(old.files).length,engines(next.files).length],
    oldInputs:digest(old.files),alternativeInputs:digest(next.files),pilot:[start,end],
    sampleNotPublicScores:true,readyOnEach:[first.H.ready,first.next.ready],errors:[first.H.error,first.next.error],
    ms:{pilot:Math.round(before-opening),first:Math.round(after-before),resume:Math.round(done-after)},identicalResume:true}
  console.log(result)
  if(process.argv.includes('--record'))save(join(here,'paired-dry.json'),result)
  if(process.argv.includes('--current'))save(join(here,'paired-current.json'),result)
}finally{
  key.fill(0)
  if(realpathSync(home)===resolve(home)&&dirname(home)===local&&/^demo-[a-z0-9]+$/i.test(basename(home)))
    rmSync(home,{recursive:true,maxRetries:4,retryDelay:250})
}
