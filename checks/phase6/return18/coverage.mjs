// This evaluates editor choices, not fidelity or human approval.
// Every route uses the registered draw, unchanged seed, target and role order.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {blind,opts,digest} from '../../phase5/common.mjs'
import {plan,readRecipe,compact} from '../../../studio/forge/all.mjs'
import {rehearsal} from '../../../studio/forge/decision-lab/session.mjs'
import {decisions} from '../../../studio/forge/brief.mjs'
import {trace,apply,factory} from '../../phase5c/playback.mjs'
const source=blind()
const configs=new Map(),records=[],problems=[]
async function proof(c){
  const key=digest(c)
  if(!configs.has(key)){
    const make=await factory(c)
    const result=await trace(c)
    const trial=make(c)
    const end=apply(trial,result.runs)
    delete end.ticksExecuted
    assert.equal(digest(end),result.end)
    const inactive=apply(make(c),result.runs,()=>0)
    delete inactive.ticksExecuted
    const rule=c.engine+'.'+c.pattern
    configs.set(key,{key,rule,reset:result.reset,status:result.status,frame:result.frame,score:result.score,target:c.target,
      route:digest(result.runs),idle:inactive.status,changed:digest(end)!==digest(inactive),
      won:result.reset&&result.status==='won'&&inactive.status!=='won'&&result.runs.some(([k])=>k!==0)})
  }
  return configs.get(key)
}
function expand(questions){
  return questions.reduce((rows,q)=>rows.flatMap(row=>q.choices.map(x=>[...row,x.key])),[[]])
}
for(const {n,ids} of source.rows){
  const original=plan(ids,opts),initial=digest(original),s=rehearsal(original)
  assert(s)
  const record={n,ids,baseline:original.status==='blocked'?'blocked':s.required?'confirm':'direct',pending:decisions(original).map(q=>q.i),
    questions:s.questions.map(q=>({i:q.i,choices:q.choices.map(c=>c.key)})),trials:[]}
  let first=true
  for(const answer of expand(s.questions)){
    const editor=rehearsal(original)
    assert.throws(()=>editor.choose('__proto__'))
    assert.equal(editor.back(),false)
    let chosen=null
    for(const [i,key] of answer.entries()){
      if(i>0&&first){
        assert.equal(editor.back(),true);assert.equal(editor.snapshot().page,i-1)
        assert.equal(editor.finish(),null)
      }
      assert.equal(editor.snapshot().page,i)
      editor.choose(key)
      const state=editor.snapshot()
      assert.deepEqual(state.preview.ids,ids)
      assert.equal(state.choice.key,key)
      assert.equal(state.upcoming.length,answer.length-i-1)
      chosen=editor.finish()
      if(state.another)assert.equal(chosen,null)
    }
    first=false
    const p=chosen.next
    assert.equal(p.status,'ready')
    assert.equal(p.tentative.length,0)
    assert.deepEqual(p.ids,ids)
    for(const k of Object.keys(opts))assert.equal(p.options[k],opts[k])
    const recovered=readRecipe(JSON.parse(JSON.stringify(compact(p))))
    assert.deepEqual(recovered.config,p.config)
    assert.deepEqual(recovered.ids,ids)
    for(let i=0;i<3;i++){
      const approved=chosen.choices.find(x=>x.slot===i)
      if(approved&&approved.key!=='keep'){
        assert.equal(p.selections[i].mode,'custom')
        assert.equal(p.selections[i].proof,undefined)
        assert.equal(p.options.picks[i],approved.key)
      }
      else assert.deepEqual(p.selections[i],original.selections[i])
    }
    assert.equal(digest(original),initial)
    const t=await proof(p.config)
    record.trials.push({answer,config:t.key,won:t.won})
    if(!t.won)problems.push({n,answer,rule:t.rule,reason:t.status,score:t.score})
  }
  records.push(record)
}
const summaries=Object.fromEntries(['direct','confirm','blocked'].map(mode=>{
  const group=records.filter(r=>r.baseline===mode),routes=group.flatMap(x=>x.trials)
  return [mode,{questions:group.length,withWinningRoute:group.filter(x=>x.trials.some(y=>y.won)).length,routes:routes.length,won:routes.filter(x=>x.won).length}]
}))
const review={internal:true,humanEvidence:false,authorApproval:false,creditForAutomaticMatching:false,
  note:'Full cartesian product of visible dialogue choices. No input injection. Preserving an already direct draft is one route. Measures reachable outcomes under a scripted player, not desirability.',
  drawHash:source.drawHash,opts,questions:records.length,multiStep:records.filter(r=>r.questions.length>1).length,
  unique:configs.size,summaries,problems,configs:[...configs.values()],records}
if(process.argv.includes('--write')){
  const path=new URL(process.env.ZC_REVIEW_EDITION==='20'?'../../../.local/p20/':process.env.ZC_REVIEW_EDITION==='19'?'../../../.local/p19/':'../../../.local/p18/',import.meta.url)
  await mkdir(path,{recursive:true})
  await writeFile(new URL('dialogues.json',path),JSON.stringify(review,null,2)+'\n')
}
console.log({unique:configs.size,multiStep:review.multiStep,summaries,problems:problems.length})
if(problems.length)console.log(problems.slice(0,10))
assert.equal(records.length,100)
assert.equal(problems.length,0)
