// A separate author-chosen experiment. Never rank, rewrite or refill a fixed draw.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {profiles,plan,compact,defaults,readRecipe} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {filterChoices,pickFeature,fitsChoice} from '../../../studio/forge/picker.mjs'
import {trace,apply,factory} from '../../phase5c/playback.mjs'
import {digest} from '../../phase5/common.mjs'
const report={testOnly:true,people:0,automaticCredit:false,profiles:profiles.length,tests:[],faults:[],summary:{}}
const memo=new Map()
async function tryRecipe(c){
  const id=digest(c)
  if(memo.has(id))return memo.get(id)
  const make=await factory(c),t=await trace(c)
  const main=apply(make(c),t.runs),silent=apply(make(c),t.runs,()=>0)
  assert.equal(main.ticksExecuted,t.frame)
  delete main.ticksExecuted
  assert.equal(t.status,'won');assert.equal(t.score,c.target);assert(t.reset)
  assert.equal(digest(main),t.end);assert.notEqual(silent.status,'won')
  const result={id,won:true,reset:true,idle:silent.status,ticks:t.frame,rule:c.engine+'.'+c.pattern}
  memo.set(id,result)
  return result
}
const old=digest(profiles.map(r=>r.available.map(xs=>xs.map(v=>v.key))))
for(const f of ['mainPlay','partPlay']){
  const q=filterChoices(0,f,'')
  const wanted=(r,v)=>v.mode!=='custom'&&v.proof?.decision==='pass'&&
      (f==='mainPlay'?['core']:['core','part']).includes(decisionScope(r,v).kind)
  const expected=profiles.filter(r=>r.available[0].some(v=>wanted(r,v))).map(r=>r.id)
  const inOrder=q.matches.map(x=>x.row.id)
  assert.deepEqual(inOrder.slice().sort(),expected.slice().sort())
  const families=ids=>new Set(ids.map(id=>q.matches.find(x=>x.row.id===id).value.engine)).size
  const available=new Set(q.matches.map(x=>x.value.engine)).size
  assert.equal(families(inOrder.slice(0,available)),available)
  for(const i of [1,2])assert.equal(filterChoices(i,f,'').matches.length,0)
  const tally={families:available,originalTop12:families(expected.slice(0,12)),variedTop12:families(inOrder.slice(0,12)),titles:q.matches.length,defaultEligible:0,extra:0,withSavedChoice:0,verified:0,distinct:0,rules:0}
  const current=new Set(),rules=new Set()
  for(const {row:r,value:v} of q.matches){
    try{
      assert(wanted(r,v))
      const original=pickFeature(r,0,'')
      const broader=pickFeature(r,0,'grounded')
      assert.equal(broader.proof.decision,'pass')
      if(wanted(r,original))tally.defaultEligible++
      else tally.extra++
      assert.equal(fitsChoice(r,v,0,f),true)
      assert(!fitsChoice(r,{...v,mode:'custom'},0,f))
      for(const a of ['veto','confirm'])assert(!fitsChoice(r,{...v,proof:{decision:a}},0,f))
      const ids=[r.id,...['SKY','F2','A3'].filter(x=>x!==r.id).slice(0,2)]
      // Fix the other roles to isolate an action. They are controls, never
      // substituted for the references requested by an actual author.
      const p=plan(ids,{...defaults,picks:[v.key,null,null]})
      assert.equal(p.status,'ready')
      assert.equal(p.selections[0].key,v.key)
      assert.equal(p.config.engine,v.engine);assert.equal(p.config.pattern,v.pattern)
      const reopen=readRecipe(JSON.parse(JSON.stringify(compact(p))))
      assert.deepEqual(reopen.ids,ids)
      assert.deepEqual(reopen.config,p.config)
      assert.equal(reopen.selections[0].key,v.key)
      tally.withSavedChoice++
      const t=await tryRecipe(p.config)
      report.tests.push({f,ids,pick:v.key,automatic:original?.key,scope:decisionScope(r,v).kind,...t})
      current.add(t.id);rules.add(t.rule);tally.verified++
    }catch(e){
      report.faults.push({f,id:r.id,choice:v.key,problem:e.message.slice(0,115)})
    }
  }
  tally.distinct=current.size;tally.rules=rules.size
  report.summary[f]=tally
}
assert.equal(old,digest(profiles.map(r=>r.available.map(xs=>xs.map(v=>v.key)))))
assert.equal(filterChoices(0,'','').matches.length,profiles.length)
for(const [f,name]of [['mainPlay','赛博朋克2077'],['partPlay','GTA'],['partPlay','使命召唤']]){
  const scoped=filterChoices(0,f,name)
  assert(scoped.hiddenName>0&&scoped.other>=scoped.hiddenName)
  const all=filterChoices(0,'',name)
  assert.equal(all.matches[0].rank,0)
  assert(!filterChoices(0,f,name,{exclude:all.matches.filter(t=>t.rank===0).map(t=>t.row.id)}).hiddenName)
}
report.uniqueTrials=memo.size;report.menuPreserved=old
console.log(report.summary,'unique',memo.size,report.faults.length,report.faults.slice(0,3))
if(process.argv[2]==='--record')writeFileSync(new URL('../../../docs/pm/evidence/round22/discover.json',import.meta.url),JSON.stringify(report)+'\n',{flag:'wx'})
assert.equal(report.faults.length,0)
