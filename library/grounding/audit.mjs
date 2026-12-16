import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {data,sha,originals,seal} from './opinions.mjs'

const round=n=>Math.round(n*100)/100
const tally=(list,key)=>Object.fromEntries([...new Set(list.map(key))].sort().map(k=>[k,list.filter(x=>key(x)===k).length]))
export const usable=x=>x.grade==='A'||x.grade==='B'
export function stats(list){
  if(!list.length)return {n:0}
  const total=list.reduce((n,x)=>n+x.weight,0)
  const percent=check=>round(100*list.reduce((n,x)=>n+(check(x)?x.weight:0),0)/total)
  return {n:list.length,...Object.fromEntries([...'ABCD'].map(g=>[g,list.filter(x=>x.grade===g).length])),
    supported:list.filter(usable).length,frame:round(total),weightedCore:percent(x=>x.grade==='A'),weightedSupported:percent(usable)}
}
const breakdown=(list,k)=>Object.fromEntries(Object.keys(tally(list,x=>x[k])).map(v=>[v,stats(list.filter(x=>x[k]===v))]))
export function summarize(ledger){
  const report=[]
  for(const slot of [0,1,2]){
    const list=ledger.filter(x=>x.slot===slot&&x.period==='after')
    const pairs=ledger.filter(x=>x.slot===slot&&x.period==='before').map(x=>{
      const y=list.find(t=>t.ticket===x.partner)
      assert.equal(y.partner,x.ticket)
      return {from:x.ticket,to:y.ticket,previous:x.grade,current:y.grade,change:y.grade===x.grade?'equal':y.grade<x.grade?'better':'worse'}
    })
    const earlier=ledger.filter(x=>x.period==='before'&&x.slot===slot)
    report.push({all:stats(list),product:breakdown(list,'product'),source:breakdown(list,'source'),
      risk:breakdown(list,'risk'),shift:breakdown(list,'shift'),machine:breakdown(list,'precheck'),
      weakPass:tally(list.filter(x=>!usable(x)&&x.product==='pass'),x=>x.theme),
      trace:tally(list,x=>x.trace),brief:tally(list,x=>x.brief),
      previous:stats(earlier),pairs,direction:tally(pairs,x=>x.change)})
  }
  return report
}
export async function audit(){
  // Unmask only after original opinions have been sealed.
  const opinions=originals(),sign=data('opinions.json'),lock=data('lock.json')
  assert.equal(sign.opinions,sha(opinions))
  assert.equal(sign.draw,sha(lock))
  assert.equal(sign.check,sha(data('precheck.json')))
  const {verify,shift}=await import('./draw.mjs')
  const {before,after,samples,frames}=verify()
  const checks=data('../../.local/grounding/precheck.json')
  assert.equal(sha(checks),data('precheck.json').digest)
  const ledger=samples.map(t=>{
    const cell=frames.find(f=>f.i===t.i&&f.group===t.group)
    const f=(t.time==='after'?after:before).output[t.key][t.i].first
    const {trace,status,flags,brief}=checks[t.ticket].precheck
    const [,risk,change]=t.group.split('/')
    const partner=samples.find(x=>x.key===t.key&&x.i===t.i&&x.time!==t.time)
    assert.ok(opinions[t.ticket])
    assert.equal(Boolean(partner),change==='changed')
    return {ticket:t.ticket,slot:t.i,period:t.time,partner:partner?.ticket||null,shift:change,
      target:f.key,source:f.source,risk:t.time==='after'?risk:'paired',weight:cell.N/cell.n,
      product:f.decision,issue:f.issue,precheck:status,flags,trace,brief,...opinions[t.ticket]}
  })
  const movement=[]
  for(const slot of [0,1,2]){
    const rows=Object.keys(before.output).map(key=>{
      const p=before.output[key][slot],q=after.output[key][slot]
      const a=p.first,b=q.first
      const change=b?shift(a,b):a?'removed':'empty'
      const delta=q.count-p.count
      return {change,delta,transition:(a?.decision||'absent')+'-'+(b?.decision||'absent'),unchangedTarget:a&&b&&a.key===b.key&&a.target===b.target,
        more:delta>0,unchangedFirst:a&&b&&a.fingerprint===b.fingerprint}
    })
    movement.push({changes:tally(rows,x=>x.change),decisions:tally(rows,x=>x.transition),
      withMore:rows.filter(x=>x.more).length,fewer:rows.filter(x=>x.delta<0).length,
      withMoreSameTarget:rows.filter(x=>x.more&&x.unchangedTarget).length,
      withMoreSameFirst:rows.filter(x=>x.more&&x.unchangedFirst).length,
      addedCandidates:rows.reduce((n,x)=>n+x.delta,0)})
  }
  const report={distinct:new Set(samples.map(x=>x.key)).size,main:samples.filter(x=>x.time==='after').length,
    paired:samples.filter(x=>x.time==='before').length,movement,roles:summarize(ledger),digest:sha(ledger)}
  return {ledger,report}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {ledger,report}=await audit()
  if(process.argv.includes('--save')){
    seal('ledger.json',ledger)
    seal('summary.json',report)
  }else{
    assert.deepEqual(data('summary.json'),report)
    assert.deepEqual(data('ledger.json'),ledger)
  }
  console.log(JSON.stringify({movement:report.movement,roles:report.roles.map(({all,product,trace,brief,shift,direction})=>({all,product,trace,brief,shift,direction}))},null,1))
}
