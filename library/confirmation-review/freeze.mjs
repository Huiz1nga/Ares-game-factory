import assert from 'node:assert/strict'
import {readdirSync,existsSync} from 'node:fs'
import {hash,ranked,reg,read,once,get,ticket} from './shared.mjs'
import {matches} from '../semantics/extract.mjs'

const root='../../'
const files=['studio/forge/app.mjs','studio/forge/all.mjs','studio/forge/finish.mjs','studio/forge/runtime.mjs',
 'fusion/questions/index.mjs','fusion/weave/catalog.mjs','fusion/weave/evidence.mjs','fusion/weave/components.mjs',
 'production/goals/index.mjs','library/confirmation-review/preregister.json','library/confirmation-review/protocol-note.md',
 'library/confirmation-review/shared.mjs','library/confirmation-review/freeze.mjs','library/confirmation-review/trial.mjs',
 ...readdirSync(new URL('../../production/forge/',import.meta.url),{withFileTypes:true})
   .filter(x=>x.isDirectory()).map(x=>'production/forge/'+x.name+'/index.mjs').sort()]
const fingerprints=()=>Object.fromEntries(files.map(f=>[f,hash(read(root+f))]))
const versions=fingerprints()
const {records}=await import('../live-catalog.mjs')
const {profiles,byId,question}=await import('../../studio/forge/all.mjs')
const {trial}=await import('./trial.mjs')
assert.equal(records.length,reg.pool)
assert.equal(byId.size,reg.pool)
const material=new Map(records.map(r=>[r.id,r]))
const elig=(p,i)=>!p.available[i].length?'missing':p.available[i][0].proof.decision
const snapshot={protocol:hash(reg),versions,catalog:hash(records),poolMenus:hash(profiles.map(p=>[p.id,
  ...[0,1,2].map(i=>[elig(p,i),p.available[i][0]?.key,question(p,i)])])),groups:[],entries:[]}

for(let slot=0;slot<3;slot++)for(const state of reg.states){
  const pool=ranked(profiles.filter(p=>elig(p,slot)===state),slot,state)
  assert.ok(pool.length>=reg.perCell)
  snapshot.groups.push({slot,state,size:pool.length,ids:pool.map(p=>p.id)})
  for(const [i,row] of pool.slice(0,reg.perCell).entries()){
    const r=material.get(row.id)
    const f=root+'.local/semantics/english-'+r.steamId+'.json'
    let article=null
    if(Number.isSafeInteger(r.steamId)&&existsSync(new URL(f,import.meta.url))){
      const a=get(f)
      if(matches(r,a)&&a.lang==='english'&&a.digest===hash([a.name,a.summary,a.description].join('\n')))article=a.digest
    }
    const detail=await trial(row,slot)
    snapshot.entries.push({ticket:ticket(slot,state,i),id:row.id,slot,state,material:hash(r),article,...detail})
  }
}
assert.equal(hash(versions),hash(fingerprints()),'Files changed during capture; no write')
if(process.argv[2]==='--lock'){
  once('frozen.json',snapshot)
  once('seal.json',{sha256:hash(snapshot),created:new Date().toISOString(),protocol:hash(reg)})
}else{
  const sealed=get('seal.json')
  if(hash(snapshot)!==sealed.sha256){
    const old=get('frozen.json')
    console.log('Frozen version retained. Current product differs.',{
      files:files.filter(f=>versions[f]!==old.versions[f]),samePool:old.poolMenus===snapshot.poolMenus,
      sameTrials:hash(snapshot.entries)===hash(old.entries)})
    process.exitCode=1
  }else console.log('Current product matches frozen version')
}
const all=snapshot.entries, answers=all.flatMap(x=>x.branches)
console.log({hash:hash(snapshot),groups:snapshot.groups.map(({ids,...s})=>s),
 total:all.length,distinct:new Set(all.map(x=>x.id)).size,article:all.filter(x=>x.article).length,
 visible:all.filter(x=>x.before.visible).length,answers:answers.length,errors:answers.filter(x=>x.error||x.story?.error).length,
 failures:[...new Set(answers.map(x=>x.error||x.story?.error).filter(Boolean))]})
