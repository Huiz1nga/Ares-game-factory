import {bytes,sha,local} from './sources.mjs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
export const main=['native','world','paper','pixel','spectrum','deep','deepGrade']
export const guarded=['pixel','spectrum','deep','deepGrade']
export const sides=['H','I','C']
export const median=x=>x.every(n=>n!=null)?x.slice().sort((a,b)=>a-b)[1]:null
export const hit=x=>x.filter(n=>n!==null&&n>=.25).length>=2
const unresolved=new Set(['absent','renderer','calibration','drift','unstable','short','mutation','state','sparse','clock'])
export function classify(r){
  if(r.missing)return 'absent'
  if(r.failed)return 'renderer'
  if(r.error)return /short|unmatched visual/.test(r.error)?'short':r.error.includes('mutated')?'mutation':'renderer'
  if(!r.calibrated)return 'calibration'
  if(!r.locked)return 'drift'
  if(!r.stateOK)return 'state'
  if(!r.stable)return 'unstable'
  if(r.clock==='screen'&&r.clockDrift)return 'clock'
  const a=hit(r.structure),b=hit(r.edges)
  assert.equal(a&&b,r.geometry)
  if(a&&b)return 'pass'
  if([r.structure,r.edges].some(a=>a.filter(n=>n!==null).length<2))return 'sparse'
  return !a&&!b?'both':a?'edges':'structure'
}
export const matched=r=>!!r&&!unresolved.has(r.reason)
export const yes=r=>r?.reason==='pass'
export const idOf=r=>[r.side,r.engine,r.pattern,r.clock,r.style,r.world].join('/')
export function readRun(path){
  const info=JSON.parse(bytes(path)),actions=[],rows=[]
  for(const {side,engine,key,missing} of info.slots){
    const failed=info.errors.some(x=>{const a=info.slots.find(s=>s.side===x.tag&&s.engine===x.engine);return a?.key===key&&key})
    if(missing||failed){
      for(const pattern of info.spec.patterns)for(const [style] of info.spec.looks)
        for(const clock of ['fixed','screen'])for(const [i,world] of info.spec.worlds.entries()){
          const r={side,engine,pattern,style,clock,world,to:info.spec.worlds[(i+1)%4],missing,failed}
          rows.push({...r,reason:classify(r)})
        }
      continue
    }
    const record=JSON.parse(bytes(join(local,'runs',key+'.json')))
    assert.ok(record.key===key&&record.digest===sha(JSON.stringify(record.result)))
    const data=record.result
    actions.push(...data.actions.map(a=>({side,engine,...a})))
    for(const row of data.rows){
      const clockDrift=data.actions.filter(a=>a.pattern===row.pattern&&[row.world,row.to].includes(a.world)).some(a=>a.clockDrift)
      const r={side,engine,...row,clockDrift,calibrated:data.calibrated}
      rows.push({...r,reason:classify(r)})
    }
  }
  const index=new Map(rows.map(r=>[idOf(r),r]))
  assert.equal(index.size,info.slots.length*3*4*2*info.spec.looks.length)
  const get=(r,changes)=>index.get(idOf({...r,...changes}))
  return {info,actions,rows,get,engines:[...new Set(info.slots.map(s=>s.engine))]}
}
export function tally(rows){
  const counts={n:rows.length,eligible:0,pass:0,structure:0,edges:0,both:0,absent:0,unresolved:0}
  for(const r of rows){
    if(matched(r)){counts.eligible++;counts[r.reason]++}
    else if(r.reason==='absent')counts.absent++
    else counts.unresolved++
  }
  assert.equal(counts.pass+counts.structure+counts.edges+counts.both,counts.eligible)
  assert.equal(counts.n,counts.eligible+counts.absent+counts.unresolved)
  return counts
}
export function pairs(rows,other){
  const out={n:rows.length,passBoth:0,gain:0,loss:0,neither:0,unmatched:0}
  for(const x of rows){
    const y=other(x)
    if(!matched(x)||!matched(y)){out.unmatched++;continue}
    out[yes(x)?yes(y)?'passBoth':'loss':yes(y)?'gain':'neither']++
  }
  assert.equal(out.n,out.passBoth+out.gain+out.loss+out.neither+out.unmatched)
  return out
}
const group=(xs,fn)=>Object.fromEntries([...new Set(xs.map(fn))].map(k=>[k,xs.filter(x=>fn(x)===k)]))
const count=(xs,f)=>xs.filter(f).length
export function stats(run){
  const {info,actions,rows,get,engines}=run
  const stats={},versionPairs={}
  for(const side of sides){
    const selected=rows.filter(r=>r.side===side)
    const subset=selected.filter(r=>main.includes(r.style))
    const played=actions.filter(r=>r.side===side)
    const movement=xs=>({n:xs.length,clockOK:count(xs,r=>!r.clockDrift),replay:count(xs,r=>r.matches),reset:count(xs,r=>r.reset),
      score:count(xs,r=>r.score>0),vsIdle:count(xs,r=>r.vsIdle),vsNoAction:count(xs,r=>r.vsNoAction),early:count(xs,r=>r.wall<180)})
    const result={actions:movement(played),byAction:Object.fromEntries(engines.map(k=>[k,movement(played.filter(r=>r.engine===k))])),
      gaps:Object.fromEntries(Object.entries(group(selected.filter(r=>!matched(r)),r=>r.error||r.reason)).map(([k,v])=>[k,v.length]))}
    for(const clock of ['fixed','screen']){
      const base=subset.filter(r=>r.clock===clock)
      const variants=selected.filter(r=>r.clock===clock)
      const change=(from,to)=>pairs(variants.filter(r=>r.style===from),r=>get(r,{style:to}))
      const effects={world:change('native','world'),paper:change('world','paper'),grade:change('world','spectrumPlain'),
        pixel:change('world','pixelPlain'),deep:change('world','deepPlain'),secondGrade:change('deepPlain','deepGradePlain'),
        gradeWithGuard:change('deep','deepGrade')}
      for(const name of guarded)effects['protect_'+name]=change(name+'Plain',name)
      const by=f=>Object.fromEntries(Object.entries(group(base,f)).map(([k,v])=>[k,tally(v)]))
      result[clock]={all:tally(base),byEngine:by(r=>r.engine),byLook:by(r=>r.style),byPattern:by(r=>r.pattern),
        byWorld:by(r=>r.world),effects}
    }
    result.clock=pairs(subset.filter(r=>r.clock==='fixed'),r=>get(r,{clock:'screen'}))
    stats[side]=result
  }
  for(const [a,b] of [['H','I'],['I','C'],['H','C']]){
    const compare=xs=>pairs(xs,r=>get(r,{side:b}))
    const play=actions.filter(r=>r.side===a)
    const counterpart=play.map(r=>[r,actions.find(t=>t.side===b&&r.engine===t.engine&&r.pattern===t.pattern&&r.world===t.world)]).filter(p=>p[1])
    const v={actionsCompared:counterpart.length,
      changedScoreEvents:count(counterpart,([u,v])=>JSON.stringify(u.events)!==JSON.stringify(v.events)),
      changedOpeningTicks:count(counterpart,([u,v])=>u.steps!==v.steps)}
    for(const clock of ['fixed','screen']){
      const source=rows.filter(r=>r.side===a&&r.clock===clock&&main.includes(r.style))
      const by=f=>Object.fromEntries(Object.entries(group(source,f)).map(([k,v])=>[k,compare(v)]))
      v[clock]={all:compare(source),byEngine:by(r=>r.engine),byLook:by(r=>r.style)}
    }
    versionPairs[a+'_'+b]=v
  }
  return {versions:info.versions.map(x=>({tag:x.tag,digest:x.version})),chrome:info.chrome,api:info.api,stats,versionPairs}
}

