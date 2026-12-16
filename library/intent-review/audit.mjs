import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {equal,ok,deepStrictEqual} from 'node:assert/strict'
import {catalogueDigest,digestDraw,marks,categories,causes} from './marks.mjs'
import {assess} from './index.mjs'

const mode=process.argv[2]||'--verify'
ok(['--freeze','--verify','--live'].includes(mode))
const path=new URL('./snapshot.json',import.meta.url)
const saved=mode==='--freeze'?null:JSON.parse(readFileSync(path,'utf8'))
const source=(mode==='--verify'?null:await import('./sample.mjs'))
const snap=source?.snapshot||saved.snapshot
const checksum=name=>createHash('sha256').update(readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n')).digest('hex')
const tally=()=>({有效:0,偏弱:0,错误:0})
const add=(map,key,n=1)=>map[key]=(map[key]||0)+n
const verdictRows=snap.strata.map(row=>[row,marks[row.name]?.split(' ')||[]])
function assessRows() {
  const roles={}, origins={}, levels={}, filters={}, possible={}, slotLinks={}
  const totals=tally(), causesCount={}, ruleRisk={}
  let pos=0
  const strata=[]
  for(const [row,tokens] of verdictRows) {
    equal(tokens.length,row.drawn)
    const byClass={...tally(),other:0}
    const slot=row.slot
    roles[slot]??={...tally(),other:0}
    for(const token of tokens) {
      const grade=categories[token[0]]
      ok(grade&&/^[vsgamrxzfb][2-9]?$/.test(token))
      add(totals,grade);add(byClass,grade);add(roles[slot],grade)
      add(causesCount,causes[token[0]])
      const better=Number(token[1]||0)
      if(better){roles[slot].other++;byClass.other++}
      if(source){
        const {r,i,first,alternatives}=source.sample[pos]
        const origin=first.origin
        const level=first.confidence
        const rule=first.rule
        const originKey=slot+'/'+origin, levelKey=slot+'/'+level
        for (const [map,name] of [[origins,originKey],[levels,levelKey],[ruleRisk,slot+'/'+rule]]) {
          map[name]??=tally()
          add(map[name],grade)
        }
        if(better){
          ok(alternatives[better-1] && better>1)
          const other=alternatives[better-1]
          const otherClass=other.engine||other.look||other.tempo||other.world||other.feel
          add(possible,slot+'/'+row.name+' → '+otherClass)
        }
        const item=first.store?JSON.parse(readFileSync(new URL('../../.local/semantics/english-'+r.steamId+'.json',import.meta.url),'utf8')):null
        for (const [variant,raw] of [['catalogue',undefined],['withVerifiedExcerpt',item]]) {
          const {decision,issue}=assess(r,i,first,raw)
          const id=variant+'/'+decision
          filters[id]??=tally()
          add(filters[id],grade)
          if(issue) add(slotLinks,variant+'/'+issue)
        }
      }
      pos++
    }
    strata.push({...row,...byClass})
  }
  equal(pos,snap.productsSampled)
  const review={roles,totals,causesCount,strata}
  return {review, diagnostics:{origins,levels,ruleRisk,possible,filters,issueCounts:slotLinks}}
}
function fullAudit(){
  const all={}
  for(const p of source.profilesForAudit){
    const {r,profile}=p
    for(const [i,list] of profile.available.entries()){
      const choice=list[0]
      if(!choice) continue
      const key=['play','visual','touch'][i]
      const {decision,issue}=assess(r,i,choice)
      all[key]??={pass:0,confirm:0,veto:0,issues:{}}
      all[key][decision]++
      if(issue)add(all[key].issues,issue)
    }
  }
  return all
}
const signatures={guard:checksum('index.mjs'),marks:checksum('marks.mjs')}
if (snap.catalogueDigest!==catalogueDigest || snap.digestDraw!==digestDraw) {
  console.log('当前候选已变化，不沿用旧判读。',snap.stageNames,snap.summary.map(x=>x.eligible),snap.digestDraw)
  process.exitCode=2
} else {
  const {review,diagnostics}=assessRows()
  const report=source?{snapshot:snap,signatures,review,diagnostics,wholeCatalogueGuard:fullAudit()}:saved
  if(mode==='--freeze') writeFileSync(path,JSON.stringify(report,null,2)+'\n','utf8')
  else {
    deepStrictEqual(saved.signatures,signatures)
    deepStrictEqual(saved.review,review)
    if(source)deepStrictEqual(report,saved)
  }
  console.log(mode,review.roles,review.totals,review.causesCount,report.diagnostics.filters,report.diagnostics.possible)
}
