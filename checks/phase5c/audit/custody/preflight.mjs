// Mock custodian, independent of the private input paths. Zero genuine catalogue IDs in the simulated packet.
import {fileURLToPath} from 'node:url'
import {mkdtempSync,writeFileSync,unlinkSync,rmdirSync,realpathSync,existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {engine} from './adapter.mjs'
import {directory,checkSources} from './expect.mjs'
import {collect,exclusive,loadMaterial} from './session.mjs'
import {journal} from './ledger.mjs'
import {digest,must,same} from '../bridge/plan.mjs'
import {synthetic,unpack} from './packet.mjs'
import {cleanup} from './flight.mjs'
import {pathToFileURL} from 'node:url'

export async function practice(issued,progress){
  must([12,1000].includes(issued),'mock length')
  const h=await engine(),inventory=h.inventory(),sources=checkSources(inventory.doc)
  const s=synthetic(),{meta,claim,pub}=s
  const protocols=digest({source:'practice',meta:meta.registration})
  const doc={inventory,sources,protocols,concurrency:4,mode:'simulation'}
  const expectation=digest(doc)
  const current={doc,expectation,identities:{bad:new Set()},metadata:{meta,claim,pub,protocols}}
  const scope={expected:inventory.key,protocols:digest({mode:'simulation',registration:meta.registration,
    expectation,expected:inventory.key,protocols})}
  const f=unpack(s,scope)
  const area=fileURLToPath(directory('.private'))
  const dirs=['raw-','art-','out-'].map(k=>join(area,k+f.frame.slice(0,28)))
  must(dirs.every(d=>!existsSync(d)),'mock collision')
  const temp=mkdtempSync(join(area,'simulation-'))
  const path=pathToFileURL(temp+'/')
  must(realpathSync(temp)===resolve(temp),'mock path')
  const read=name=>{
    if(name==='historical.json')return Buffer.from('[]')
    if(name==='pool.json')return Buffer.from(JSON.stringify(s.pool))
    if(name==='cipher')return Buffer.from(s.blob)
    throw Error('mock input')
  }
  const started=performance.now(),elapsed=()=>Math.round(performance.now()-started)
  try{
    // A short exercise pre-claims the other slots as interrupted. No fabricated answers.
    if(issued!==1000){
      const raw=journal({run:'raw-'+f.frame.slice(0,28),build:digest(f.grant),key:f.key})
      for(let n=issued+1;n<=1000;n++)raw.claim(n,f.read(n))
    }
    f.close()
    const once=log=>exclusive(meta.registration,check=>collect({approval:expectation,current,mode:'simulation',path,
      load:()=>loadMaterial(meta,read),check,progress:log,verifyEnvironment:async()=>{
        must(h.inventory().key===inventory.key,'candidate or methods changed')
      }}))
    const first=await once(progress),collectMs=elapsed()
    const second=await once()
    const r=second.result
    must(same(first,second)&&r.exceptions===0&&r.orphans===1000-issued&&r.unknown===1000&&r.received===1000&&
      !r.claims&&r.counts.missingSources===1000,'incorrect recovery')
    return {mode:'fictional-only',at:new Date().toISOString(),sources,expected:inventory.key,
      collectMs,resumeMs:elapsed()-collectMs,concurrency:4,issued,archived:r.received,interrupted:r.orphans,
      exceptions:r.exceptions,repeatIdentical:true,encryptedSummaryRead:true,unscored:r.counts.missingSources}
  }finally{
    f.close();s.blob.fill(0)
    cleanup(dirs)
    for(const file of ['release-'+meta.registration+'.json','aggregate-'+meta.registration+'.bin']){
      const p=join(temp,file)
      if(existsSync(p)&&realpathSync(p)===resolve(p))unlinkSync(p)
    }
    rmdirSync(temp)
  }
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const all=process.argv.includes('--full')
  try{
    const result=await practice(all?1000:12,all?(stage,n)=>console.log(stage,n):undefined)
    console.log(result)
    if(process.argv.includes('--record'))writeFileSync(new URL(all?'rehearsal.json':'interruption.json',import.meta.url),
      JSON.stringify(result,null,2)+'\n',{flag:'wx'})
  }catch(e){
    const diagnostic=['candidate or methods changed','changed allowlist','incorrect recovery','different session','changed summary']
    console.error(diagnostic.includes(e.message)?e.message:'预飞失败，保持隔离。')
    process.exitCode=1
  }
}
