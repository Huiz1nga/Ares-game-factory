// Scan every public row in isolation. Do not construct any production trio or select a proposal.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {cohorts,distinct,classify,identity,compute} from './counts.mjs'

const root=new URL('../../../',import.meta.url)
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const inputs=['library/live-catalog.mjs','fusion/weave/catalog.mjs','fusion/weave/evidence.mjs',
  'fusion/questions/index.mjs','studio/forge/all.mjs','studio/forge/picker.mjs','studio/forge/app.mjs']
const hashes=()=>Object.fromEntries(inputs.map(k=>[k,digest(readFileSync(new URL(k,root)))]))
const add=(obj,key)=>{obj[key]=(obj[key]||0)+1}
const productSlots=['玩法','画面','手感']
export async function scan(){
  const sources=hashes()
  const {profiles,offer,question}=await import('../../../fusion/weave/catalog.mjs')
  const {records}=await import('../../../library/live-catalog.mjs')
  const unique=new Set(records.map(r=>r.id))
  assert.equal(profiles.length,3341,'公开目录规模变化，不能直接沿用 P 批分母')
  assert.equal(unique.size,profiles.length)
  assert.equal(records.length,profiles.length)
  assert.equal(new Set(profiles.map(p=>p.id)).size,profiles.length)
  const slots=productSlots.map(role=>({role,S:0,W:0,G:0,dossier:0,passedRule:0,passPartial:0,
    strongButConfirm:0,withQuestion:{S:0,W:0,G:0},answerOptions:0,undisplayedStrong:0}))
  const base=[],strict=[],source=[]
  for(const p of profiles){
    assert.ok(unique.has(p.id))
    const codes=[],cautious=[],origins=[]
    for(const i of identity){
      const d=slots[i]
      const v=offer(p,i)
      assert.equal(v,p.available[i][0]??null)
      const state=classify(v)
      add(d,state)
      codes.push(state)
      cautious.push(classify(v,true))
      origins.push(v?.mode==='dossier'?'S':'G')
      if(v?.mode==='dossier'){assert.equal(state,'S');d.dossier++}
      if(state==='S'&&v?.mode==='rule')d.passedRule++
      if(state==='S'&&v?.confidence==='partial')d.passPartial++
      if(state==='W'&&v?.confidence==='strong')d.strongButConfirm++
      if(state!=='S'&&p.available[i].some(o=>o.proof?.decision==='pass'))d.undisplayedStrong++
      // Check only the public preference menu and validation of each button. This never applies an answer.
      const q=question(p,i)
      if(q){
        assert.ok(q.choices.length>=2)
        const distinctKeys=new Set(q.choices.map(o=>o.value))
        assert.equal(distinctKeys.size,q.choices.length)
        for(const {value} of q.choices){
          const key='?'+value
          const opt=offer(p,i,key)
          assert.ok(opt?.mode==='custom'&&opt.rule==='author-answer'&&opt.key===key,
            '回答未对应到明确的作者改编')
          d.answerOptions++
        }
        add(d.withQuestion,state)
      }
    }
    base.push(codes.join(''))
    strict.push(cautious.join(''))
    source.push(origins.join(''))
  }
  for(const d of slots){
    assert.equal(d.S+d.W+d.G,profiles.length)
    assert.equal(d.S,d.dossier+d.passedRule)
    assert.equal(d.undisplayedStrong,0,'首选未代表最强判据，保留另行核算')
  }
  assert.deepEqual(hashes(),sources,'读取期间公开判据变更，请在一致快照上运行')
  const aggregate={slots,baseline:cohorts(base),cautious:cohorts(strict),dossierMask:cohorts(source)}
  return {aggregate,sha256:digest(JSON.stringify(aggregate)),sources}
}

export function calculate(snapshot){
  const {aggregate,sha256}=snapshot
  assert.equal(digest(JSON.stringify(aggregate)),sha256)
  const {slots,baseline,cautious,dossierMask}=aggregate
  const main=compute(baseline)
  const stricter=compute(cautious)
  const editorial=distinct(dossierMask,'SSS')
  assert.equal(main.size,stricter.size)
  assert.ok(editorial<=main.stats.original.fields[0])
  const free=main.stats.original
  const factor=(main.n-1)*(main.n-2)
  for(const i of identity)for(const state of 'SWG'){
    const slotWeight=Object.entries(free.shape).reduce((n,[s,count])=>n+(s[i]===state?count:0),0)
    assert.equal(slotWeight,slots[i][state]*factor)
  }
  assert.equal(free.decisions,slots.reduce((n,d)=>n+d.G+d.W,0)*factor)
  for(let k=0;k<4;k++)for(const method of ['original','permitted','keepPlay','askMove']){
    assert.ok(stricter.stats[method].atMost[k]<=main.stats[method].atMost[k])
  }
  return {editorial,nonEditorialPass:free.fields[0]-editorial,main,stricter}
}

