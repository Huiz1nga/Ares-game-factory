import assert from 'node:assert/strict'
import {failure,evidence,summarize,primary} from './score.mjs'
import {planner} from './isolation.mjs'
import {modes} from './register.mjs'
import {capture} from './capture.mjs'
import {checkConfig} from './config.mjs'
const extra=['changedArt','changedFeel','core','part','originalCore','originalPart','originalDossier',
  'shortLost','shortOpen','shortClosed','usableFirst','technicalError']
const tri=v=>v===true?'yes':v===false?'no':'unknown'
const tally=k=>({yes:+(k===true),no:+(k===false),unknown:+(typeof k!=='boolean')})
const stages=['measured','blocked','invalid-answer','no-response','timeout','interrupted','action','visual','short','long','renderer','bad-envelope','not-dispatched']
export function absent(mode,why){
  return {row:failure(1,mode,why),stage:why,extra:{usableFirst:false,technicalError:true}}
}
export function measure(q,o,issue=null){
  const row=evidence(1,q,o),{flags}=q
  const stage=issue??(!flags.ready?'blocked':o?.error?'short':o?.action?.error?'action':
    o?.visual?.error?'visual':o?.long?.error?'long':'measured')
  assert.ok(stages.includes(stage))
  const known=o?.action&&!o.action.error&&['won','playing','lost'].includes(o.action.status)
  return {row,stage,extra:{
    changedArt:q.order[1]!==1,changedFeel:q.order[2]!==2,core:q.scope==='core',part:q.scope==='part',
    originalCore:!flags.changedPlay&&q.scope==='core',originalPart:!flags.changedPlay&&q.scope==='part',
    originalDossier:!flags.changedPlay&&q.scope==='dossier',
    shortLost:known?o.action.status==='lost':null,shortOpen:known?o.action.status==='playing':null,
    shortClosed:known?o.action.status==='won':null,usableFirst:true,technicalError:!['measured','blocked'].includes(stage)
  }}
}
export function one(results){
  assert.equal(results.length,3)
  const table=Object.fromEntries(modes.map((k,i)=>[k,results[i]]))
  const report=summarize(Object.fromEntries(modes.map(k=>[k,[table[k].row]])),1)
  for(const k of modes){
    const r=table[k],t=report.totals[k]
    assert.ok(stages.includes(r.stage))
    t.stages=Object.fromEntries(stages.map(x=>[x,Number(r.stage===x)]))
    for(const label of extra)t.flags[label]=tally(r.extra[label])
  }
  for(const [pair,t] of Object.entries(report.differences)){
    const [a,b]=pair.split('_')
    for(const label of extra){
      const x=tri(table[a].extra[label]),y=tri(table[b].extra[label])
      const key=x==='unknown'||y==='unknown'?'unknown':x==='yes'?y==='yes'?'both':'loss':y==='yes'?'gain':'neither'
      t.table[label]={both:0,gain:0,loss:0,neither:0,unknown:0,[key]:1}
    }
  }
  return report
}
export function add(target,delta){
  if(typeof delta==='number'){
    assert.ok(Number.isSafeInteger(delta)&&delta>=0)
    return (target??0)+delta
  }
  const out=target??(Array.isArray(delta)?[]:{})
  for(const [k,v] of Object.entries(delta)){
    assert.ok(!['__proto__','constructor','prototype'].includes(k))
    out[k]=add(out[k],v)
  }
  return out
}
const closure=(row,n)=>assert.equal(Object.values(row).reduce((x,y)=>x+y,0),n)
export function validate(r,n){
  if(n===0)return assert.equal(r,null)
  assert.equal(Object.keys(r.totals).length,3)
  for(const mode of modes){
    const t=r.totals[mode],f=t.flags
    assert.equal(t.n,n);assert.equal(t.humanUnknown,n)
    assert.ok(f[primary]&&f[primary].yes<=f.supported.yes)
    for(const v of [...Object.values(f),...t.roles,t.stages,t.scope,t.burden,t.reasons,t.longReason,t.legacy_strict,t.short_long_gain,t.short_long_win])closure(v,n)
    assert.equal(t.roles.length,3)
    assert.equal(f.changedPlay.yes,mode==='auto'?f.changedPlay.yes:0)
    if(mode==='original')assert.equal(f.swapped.yes+f.changedArt.yes+f.changedFeel.yes,0)
    assert.equal(f.technicalError.no,t.stages.measured+t.stages.blocked)
    assert.equal(f.ready.unknown,f.usableFirst.no)
  }
  assert.equal(Object.keys(r.differences).length,3)
  for(const [key,p] of Object.entries(r.differences)){
    assert.equal(p.n,n)
    const [a,b]=key.split('_')
    for(const [label,v] of Object.entries(p.table)){
      closure(v,n)
      const x=r.totals[a].flags[label],y=r.totals[b].flags[label]
      assert.ok(x.yes>=v.both+v.loss&&y.yes>=v.both+v.gain&&x.unknown<=v.unknown&&y.unknown<=v.unknown)
      if(!v.unknown)assert.equal(y.yes-x.yes,v.gain-v.loss)
    }
  }
}
export function interrupted(){return one(modes.map(k=>absent(k,'interrupted')))}
export async function dispatch(work,sources,trio){
  let answers
  try{answers=planner(work,sources,trio)}
  catch(e){return one(modes.map(k=>absent(k,e.message==='timeout'?'timeout':'no-response')))}
  let cleanup=false
  async function run(mode,i){
    const q=answers[i]
    if(!q)return absent(mode,'invalid-answer')
    try{
      if(!q.flags.ready)return measure(q,null)
      checkConfig(q.config)
      let row
      try{row=await capture(sources,q.config,work)}
      catch(e){
        if(e.message==='cleanup')cleanup=true
        const kind=e.message==='timeout'?'timeout':['envelope','missing'].includes(e.message)?'bad-envelope':'renderer'
        return measure(q,{error:'process'},kind)
      }
      try{return measure(q,row)}
      catch{return measure(q,{error:'process'},'bad-envelope')}
    }catch{return absent(mode,'invalid-answer')}
  }
  // No reuse. Each branch gets an isolated browser. A group is a single dispatch transaction.
  const results=await Promise.all(modes.map(run))
  if(cleanup)throw Error('profile cleanup')
  return one(results)
}
