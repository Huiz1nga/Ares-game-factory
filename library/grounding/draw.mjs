import {readFileSync, existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {cache,local,read,once,hash,snapshot,byToken} from './frame.mjs'

export const seed='zc-grounding-E|2026-12-15|v1'
export const order=(task,i,k)=>hash([seed,task,i,k])
const sort=(a,b)=>a<b?-1:a>b?1:0
const sha=f=>hash(readFileSync(local(f),'utf8').replace(/^\uFEFF/,'').replaceAll('\r\n','\n'))
const roles=[0,1,2]
export function prior(){
  const keys=[...byToken.keys()]
  const ranking=roles.map(i=>keys.toSorted((a,b)=>sort(order('priority',i,a),order('priority',i,b))))
  return {seed,n:120,baseline:read(cache('before.json')).summary,plan:sha('PLAN.md'),design:sha('draw.mjs'),
    axes:sha('frame.mjs'),priorities:ranking.map(hash)}
}
export function risk(x,i){
  if(x.decision!=='pass')return 'confirm'
  if(i===1&&x.measurement?.count===1)return 'single'
  if(i===0&&/^(?:quest|workshop|story|logic|tactics|survive|aim|settle|duel|collect|traverse)\./.test(x.key)
    ||i===1&&x.source==='visualTags'&&!/\.(?:pixel|paper|mono|manga|clean|anime)$/.test(x.key)
    ||i===2&&x.confidence!=='strong'&&x.source!=='dossier')return 'limited'
  return 'ordinary'
}
export function shift(a,b){
  if(!a)return 'added'
  if(a.key!==b.key||a.target!==b.target)return 'changed'
  return a.fingerprint!==b.fingerprint?'evidence':'stable'
}
export function quotas(groups,n){
  const cells=Object.keys(groups).sort()
  assert.ok(cells.length<=n&&Object.values(groups).reduce((a,b)=>a+b.length,0)>=n)
  const slots=Object.fromEntries(cells.map(k=>[k,1]))
  for (let t=cells.length;t<n;t++){
    const score=k=>Math.sqrt(groups[k].length)*(k.includes('/confirm/')?1.7:k.includes('/limited/')?1.35:1)/(slots[k]+1)
    const free=cells.filter(k=>slots[k]<groups[k].length)
    const best=free.reduce((a,b)=>score(b)>score(a)?b:a)
    slots[best]++
  }
  return slots
}
export function choose(before,after){
  const samples=[], frames=[]
  for(const i of roles){
    const groups={}
    for(const [k,items] of Object.entries(after.output)){
      const a=before.output[k][i].first,b=items[i].first
      if(!b)continue
      const group=[b.source,risk(b,i),shift(a,b)].join('/')
      ;(groups[group]??=[]).push(k)
    }
    const slots=quotas(groups,120)
    const entrants=[]
    for (const [group,n] of Object.entries(slots)){
      const sorted=groups[group].toSorted((a,b)=>sort(order('priority',i,a),order('priority',i,b)))
      frames.push({i,group,N:sorted.length,n})
      for(const key of sorted.slice(0,n)){
        entrants.push({i,key,group,time:'after'})
        if(group.endsWith('/changed'))entrants.push({i,key,group,time:'before'})
      }
    }
    const shuffled=entrants.toSorted((a,b)=>sort(order('mask'+a.time,i,a.key),order('mask'+b.time,i,b.key)))
    for(const [j,item] of shuffled.entries()) samples.push({...item,ticket:'PVT'[i]+String(j+1).padStart(3,'0')})
  }
  return {frames,samples}
}
export function verify(){
  const pre=read(local('preregister.json')),lock=read(local('lock.json'))
  assert.deepEqual(prior(),pre.protocol)
  assert.equal(hash(pre),lock.preregistration)
  const before=read(cache('before.json')),after=read(cache('after.json'))
  assert.deepEqual(before.summary,pre.protocol.baseline)
  assert.deepEqual(after.summary,lock.version)
  for(const data of [before,after])assert.equal(hash(data.output),data.summary.digest)
  const sample=choose(before,after)
  assert.deepEqual(sample.frames,lock.frames)
  assert.equal(hash(sample.samples),lock.tickets)
  assert.deepEqual(sample.samples,read(cache('tickets.json')))
  return {...sample,before,after}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const flag=process.argv[2]
  if(flag==='--register'){
    const protocol=prior()
    once(local('preregister.json'),{at:new Date().toISOString(),protocol})
    console.log(protocol)
  }else if(flag==='--draw'){
    const pre=read(local('preregister.json'))
    assert.deepEqual(prior(),pre.protocol)
    assert.ok(!existsSync(local('lock.json'))&&!existsSync(cache('after.json')))
    const before=read(cache('before.json')),after=snapshot()
    assert.equal(after.summary.source,before.summary.source)
    assert.ok(after.summary.matches&&after.summary.firsts,'Actions not connected')
    const {samples,frames}=choose(before,after)
    const modules=['catalog','evidence','verbs','appearance','color','components'].map(k=>'../../fusion/weave/'+k+'.mjs')
      .concat(['../actions/proofs.mjs','../handling/facts.mjs','../semantics/facts.mjs','../photometry/facts.mjs'])
    once(cache('after.json'),after)
    once(cache('tickets.json'),samples)
    once(local('lock.json'),{version:after.summary,at:new Date().toISOString(),preregistration:hash(pre),tickets:hash(samples),
      modules:Object.fromEntries(modules.map(k=>[k,sha(k)])),frames})
    console.log(after.summary,frames.length,samples.length)
  }else {
    const {samples,frames}=verify()
    console.log(frames,samples.length)
  }
}
