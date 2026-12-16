import {drawDirectory} from './move-shelf.mjs'
import {proposeWish} from './commission.mjs'
import {roles} from './all.mjs'
const el=(tag,cls,txt)=>{
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(txt)n.textContent=txt
  return n
}
const option=(cls,caption,doIt)=>{
  const b=el('button',cls,caption)
  b.type='button';b.onclick=doIt
  return b
}
function entry(cls,head,msg){
  const row=el('div',cls)
  row.append(el('b',null,head),el('span',null,msg))
  return row
}
export function wishEditor(dialog,{settings,setDraft,browse,reset,base}){
  const $=s=>dialog.querySelector(s)
  const area=$('#suggestion'),apply=$('#apply'),notes=$('#wish-back'),words=$('#words')
  function draw(answers={},advice=null){
    reset()
    const input=words.value
    const context={answers:{...answers,edit:!!$('#edit-current')?.checked},base:base?.(),settings:settings(),advice}
    let proposal=proposeWish(input,context)
    const q=proposal.x
    // Preview a single, explicit in-game fork in one step. The apply button
    // is still the only action that changes the user's project.
    if(!q.match&&!q.problem&&q.playerChoice&&!advice&&!q.limits.length&&!q.avoid.length&&!q.parked.length&&
       !answers.design&&!answers.code&&q.options.length===1&&q.options[0].code===q.playerChoice.code){
      const trial=proposeWish(input,{...context,answers:{...context.answers,code:q.playerChoice.code}})
      if(!trial.partial&&trial.p?.status==='ready'&&!trial.p.tentative.length&&trial.x.playerChoice?.code===q.playerChoice.code&&
         trial.p.config.engine+'.'+trial.p.config.pattern===q.playerChoice.code)proposal=trial
    }
    const {x,p,rows,partial}=proposal
    const data=x.match,children=[]
    if(x.advisor)children.push(el('p','wish-muted',x.advisor.detail))
    const retry=next=>{if(words.value===input&&dialog.open)draw({...answers,...next},advice)}
    const group=el('section','wish-options')
    if(x.question)group.append(el('strong','wish-question',x.question))
    if(x.explanation)group.append(el('p','wish-muted',x.explanation))
    if(x.contextNote)children.push(el('p','wish-muted',x.contextNote))
    if(x.problem)children.push(el('p','wish-problem',x.problem))
    if(x.skipUnknown)group.append(option('wish-step','保留原话，只按其他线索找',()=>retry({withoutNames:true})))
    if(x.focus)for(const {key,text}of x.focus){
      const step=option('wish-step',text,()=>retry({focus:key}))
      step.dataset.focus=String(key);group.append(step)
    }
    if(answers.withoutNames)children.push(el('p','wish-muted','未识别的作品名只留在原话里。'))
    if(answers.focus!==undefined){
      const pick=x.scope.parts.find(c=>c.id===answers.focus)
      if(pick)children.push(entry('wish-kept','这次先做',pick.text))
    }
    if(!x.revision.unresolved.length){
      if(x.revision.discarded.length)children.push(entry('wish-later','已撤回',x.revision.discarded.join('、')))
      for(const rule of x.bounds)if(rule.label!=='沿用')children.push(entry('wish-avoid',rule.label,rule.detail))
      if(x.preserved?.length)children.push(entry('wish-kept','沿用原版',x.preserved.map(k=>roles[k]).join('、')))
    }
    if(x.avoid.length&&!x.revision.unresolved.length){
      children.push(entry('wish-avoid','不要',x.avoid.join('、')))
      if(x.keep.length&&!x.parked.length)children.unshift(entry('wish-kept','保留',x.keep.join('、')))
    }
    if(x.parked.length)children.push(entry('wish-later','待续',x.parked.join('、')))
    if(data){
      if(x.playerChoice&&p.status==='ready'&&!partial&&p.config.engine+'.'+p.config.pattern===x.playerChoice.code){
        children.push(el('strong','wish-question',x.playerChoice.question),el('p','wish-muted',x.playerChoice.explanation))
      }
      const tr=el('section','wish-trio')
      tr.append(el('strong','wish-heading',data.reason||'建议组合'))
      for(const {role,title,proof,effect} of rows){
        const row=entry('wish-role',role,title)
        row.append(el('em',null,proof),el('small',null,effect))
        tr.append(row)
      }
      children.push(tr)
      const facts=[...data.gaps||[]]
      if(p.status==='blocked')facts.push('采用后可补选缺失特征。')
      if(p.tentative.length)facts.push('请检查'+p.tentative.map(i=>roles[i]).join('、')+'推测是否符合预期。')
      if(x.avoid.length)facts.push('请核对上方排除项。这里只能检查已识别的作品和特征。')
      if(facts.length)children.push(el('p','wish-muted',facts.join(' · ')))
      apply.textContent=p.status==='blocked'?'按这三款补选':x.limits.some(v=>['online','local','together'].includes(v.id))?(p.config?.engine==='relay'?'先试同屏轮流':'先试单人版'):partial?'只试这一步':x.explicit?'按这个动作改编':'确认这三款'
      if(x.playerChoice&&!partial&&p.status==='ready'&&x.playerChoice.code===p.config.engine+'.'+p.config.pattern)apply.textContent=x.playerChoice.reason
      if(x.editing&&!partial&&p.status==='ready')apply.textContent='确认修改这一版'
      apply.hidden=false
      setDraft(p,partial?'先试玩这一局。未实现的部分仍保留在「写一句想法」里。':'',x.editing)
    }
    if(x.limits.length||x.mechanism?.limit){
      const cap=el('section','wish-caps')
      cap.append(el('b',null,x.limits.length?'这一局暂时做不到':'这一步的范围'))
      for(const v of x.limits)cap.append(entry('wish-cap',v.label,v.detail))
      if(x.mechanism?.limit)cap.append(el('p',null,x.mechanism.limit+'。'))
      children.push(cap)
    }
    if(x.options.length&&!x.problem){
      if(data)group.append(el('strong','wish-question','也可以只改玩法'))
      for(const c of x.options){
        const b=option('wish-step',c.reason,()=>retry({code:c.code,design:undefined}))
        if(c.evidence)b.title='根据你的原话「'+c.evidence+'」'
        b.dataset.operation=c.code
        group.append(b)
      }
      group.append(el('p','wish-muted','点选的动作按你的想法改编。只改建议，确认后才会生成。'))
    }
    if(group.childElementCount)children.push(group)
    if(x.shelf?.length)children.push(drawDirectory(x.shelf,design=>retry({design,code:undefined})))
    const again=answers.code||answers.design||answers.focus!==undefined||answers.withoutNames
    notes.hidden=!(again||!data)
    notes.replaceChildren()
    if(again)notes.append(option(null,'重新看原话',()=>draw()))
    if(!data)notes.append(option(null,'自己挑三款',()=>{dialog.close();browse()}))
    area.replaceChildren(...children)
    // Keep focus on the proposed content, including limits, before the final action.
    area.focus({preventScroll:true})
    const scroller=$('.wish-body')
    scroller.scrollTop=area.offsetTop-scroller.offsetTop-5
  }
  return draw
}
