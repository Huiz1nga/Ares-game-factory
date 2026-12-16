// Create a temporary experiment. Only finish() returns a draft for the host.
// This module never persists a guess, rearranges titles or awards evidence.
import {applyDecisions,decisions} from '../brief.mjs'
import {describe,offer,plan} from '../all.mjs'
import {detailKeys} from '../../../fusion/weave/intent.mjs'
import {describeMechanism} from '../../../library/decision-contracts/index.mjs'
import {invitations} from './routes.mjs'

function alternatives(p){
  if(!p.config||p.options.challenge||p.options.composition)return []
  const [a]=p.selections, row=p.rows[0]
  const current={key:'keep',text:'保留当前玩法',value:a,detail:describe(a,0),pinned:true}
  const choices=[current]
  function add(code,text,detail){
    const key='~'+code,value=offer(row,0,key)
    if(!value||choices.some(x=>x.value.engine===value.engine&&x.value.pattern===value.pattern))return
    const rule=describeMechanism(value)
    if(rule)choices.push({key,text:text||rule.verb,detail:detail||rule.cost,value})
  }
  for(const x of invitations(row))add(x.code,x.text,x.detail)
  for(const pattern of detailKeys(0,a.engine))add(a.engine+'.'+pattern)
  return choices.length>1?[{i:0,role:'玩法',title:row.title,question:'这一局，你最想做什么？',choices}]:[]
}

export function rehearsal(p){
  if(!p?.rows?.every(Boolean)||p.rows.length!==3||new Set(p.ids).size!==3)return null
  const pending=decisions(p),required=!!pending.length
  const questions=required?pending.map(q=>{
    if(q.i!==0||!q.choices.some(x=>x.suggested))return q
    const focus=q.choices.filter(x=>x.suggested||x.pinned)
    if(focus.length<2){
      const other=q.choices.find(v=>!focus.includes(v))
      if(other)focus.push(other)
    }
    return focus.length>1?{...q,choices:focus}:q
  }):alternatives(p)
  if(!questions.length||questions.some(q=>!q.choices.length))return null
  const answers=[null,null,null],accepted=new Set()
  let page=0
  for(const q of questions){
    // A suggestion is foregrounded for comparison but never accepted on load.
    answers[q.i]=(q.choices.find(x=>x.suggested)||q.choices[0]).key
  }
  function read(){
    if(required)return applyDecisions(p,answers)
    if(answers[0]==='keep')return p
    const picks=[...p.options.picks||[null,null,null]]
    picks[0]=answers[0]
    return plan(p.ids,{...p.options,picks})
  }
  function snapshot(){
    const question=questions[page],choice=question.choices.find(c=>c.key===answers[question.i])
    const preview=read()
    if(preview.status!=='ready'||p.ids.some((id,i)=>preview.ids[i]!==id))throw Error('无法保留当前参考')
    if(p.options.composition&&preview.options.composition!==p.options.composition)throw Error('原构图需要先单独保留')
    if(p.options.challenge&&preview.options.challenge!==p.options.challenge)throw Error('请先关闭进阶目标，再试这项改编')
    // A later role is a visible placeholder until the author explicitly approves it.
    return {page,question,choice,preview,required,total:questions.length,another:page+1<questions.length,
      upcoming:questions.slice(page+1).map(q=>({role:q.role,text:q.choices.find(c=>c.key===answers[q.i]).text}))}
  }
  function choose(key){
    const q=questions[page]
    if(!q.choices.some(c=>c.key===key))throw Error('该选项不属于当前问题')
    answers[q.i]=key
    for(const row of questions.slice(page))accepted.delete(row.i)
  }
  function back(){
    if(page===0)return false
    page--
    for(const row of questions.slice(page))accepted.delete(row.i)
    return true
  }
  function finish(){
    const current=snapshot()
    accepted.add(current.question.i)
    if(current.another){page++;return null}
    if(!questions.every(q=>accepted.has(q.i)))throw Error('先确认每个问题')
    return {next:current.preview,kept:!required&&answers[0]==='keep',choices:questions.map(q=>({
      role:q.role,slot:q.i,key:answers[q.i],text:q.choices.find(c=>c.key===answers[q.i]).text
    }))}
  }
  return {snapshot,choose,back,finish,required,questions}
}
