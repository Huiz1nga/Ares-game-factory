import {decisions,applyDecisions,lineFor} from './brief.mjs'
const el=(tag,text,cls)=>{
  const node=document.createElement(tag)
  if(text)node.textContent=text
  if(cls)node.className=cls
  return node
}
// Previews show the initial state of the selected mechanism. They are ephemeral,
// have no input, and cannot export, confirm or advance a game.
export function authorBrief(p,{onPause,onApply,paint}){
  const questions=decisions(p)
  if(!questions.length)return null
  const gaps=questions.filter(q=>q.missing).length
  const total=questions.length,multiple=total>1
  const form=el('details',null,'decision-sheet')
  form.open=gaps>0
  form.dataset.pending=String(total)
  const summary=el('summary',multiple?'选定'+questions.map(v=>v.role).join('、')+' · 共 '+total+' 项':
    questions[0].role+' · '+questions[0].question)
  const picked=[null,null,null],buttons=[],pictures=[],feels=[]
  const deck=el('section',null,'choice-section')
  const footer=el('div',null,'choice-actions')
  const submit=el('button','完成选择','primary')
  const reset=el('button','清空本次选择','clear-brief')
  reset.type=submit.type='button'
  submit.dataset.commitAnswers=''
  const status=el('small',null,'choice-note')
  status.setAttribute('role','status')
  const rule=el('small',multiple?'这些选项会记为你的改编。选好后一起应用，可一次撤销。':'点选后记为你的改编。保留另外两项，可撤销。','choice-rule')
  function commit(){
    try{
      const next=applyDecisions(p,picked)
      const summary=questions.map(q=>q.role+'「'+q.choices.find(v=>v.key===picked[q.i]).text+'」').join('、')
      onApply(next,'你选了'+summary+'。原来的三款分工不变，可撤销。'+(p.options.challenge&&!next.options.challenge?'新玩法改用基础目标。':''))
    }catch{status.textContent='选择未生效，原方案已保留。请重新选一次。'}
  }
  let render=0,last=''
  function refresh(){
    const play=questions.find(q=>q.i===0)?.choices.find(v=>v.key===picked[0])?.value||p.selections[0]
    const count=picked.filter(Boolean).length
    for(const {button,choice,i} of buttons)button.setAttribute('aria-pressed',String(picked[i]===choice.key))
    for(const {span,choice} of feels)span.textContent=lineFor(choice,play,2)
    submit.disabled=count!==total
    const missing=questions.filter(q=>!picked[q.i]).map(q=>q.role)
    submit.textContent=count===total?'用这 '+total+' 项开始试作':'还需选'+missing.join('、')
    reset.disabled=count===0
    status.textContent=multiple?'已选 '+count+' / '+total:''
    if(!pictures.length)return
    if(!form.open)return
    const key=play?play.engine+'.'+play.pattern:'empty'
    if(key===last)return
    last=key
    const stamp=++render
    for(const {canvas} of pictures)canvas.hidden=true
    if(!play)return
    // Take a single thumbnail per visual option, with the same controls and
    // initial seed. This display-only fixture never enters the user's draft.
    const feel=p.selections[2]
    for(const {canvas,choice} of pictures){
      const art=choice.value
      const config={engine:play.engine,pattern:play.pattern,seed:p.options.seed,difficulty:p.options.difficulty,target:p.options.target,
        world:art.world,feel:feel?.feel||'flow',...(art.look?{look:art.look}:{}),...(feel?.tempo?{tempo:feel.tempo}:{})}
      Promise.resolve().then(()=>paint(canvas,config,()=>form.isConnected&&stamp===render)).catch(()=>{})
    }
  }
  for(const q of questions){
    const group=el('section',null,'role-question')
    group.dataset.slot=String(q.i)
    const heading=el('div',null,'question-heading')
    heading.append(el('strong',q.role),el('span','《'+q.title+'》'),el('small',q.missing?'请指定':'待确认'))
    const pin=q.choices.find(c=>c.pinned)
    const hint=q.choices.some(v=>v.suggested)?'这些都是可试玩的改编，保留原来的三款分工。':pin?[
      '沿用会保留当前的操作规则，其他选项会改玩法。',
      '沿用会保留当前画法，其他选项只采用所选场景。',
      '沿用会保留当前响应和节奏，其他选项采用默认节奏。'
    ][q.i]:q.scope.retains+' '+q.scope.cost
    const explain=el('p',(multiple?q.question+' ':'')+hint)
    group.append(heading,explain)
    const options=el('div',null,'choice-grid')
    group.append(options)
    for(const choice of q.choices){
      const button=el('button'),span=el('span',choice.detail)
      button.type='button'
      button.dataset.answer=choice.key.slice(1)
      button.dataset.key=choice.key
      button.dataset.slot=String(q.i)
      if(q.i===1){
        const canvas=el('canvas')
        canvas.width=256;canvas.height=144;canvas.hidden=true
        canvas.setAttribute('aria-hidden','true')
        button.append(canvas);pictures.push({canvas,choice})
      }
      if(q.i===2)feels.push({span,choice})
      if(choice.pinned)button.dataset.currentIdea=''
      button.append(el('b',(choice.pinned?'沿用 · ':'')+choice.text),span)
      button.onclick=()=>{
        picked[q.i]=choice.key
        if(!multiple)return commit()
        refresh()
        if(!submit.disabled&&innerWidth<650)footer.scrollIntoView({block:'nearest',behavior:'instant'})
      }
      buttons.push({button,choice,i:q.i})
      options.append(button)
    }
    deck.append(group)
  }
  if(multiple){
    submit.onclick=commit
    footer.append(status,reset,submit)
    reset.onclick=()=>{picked.fill(null);refresh()}
  }else footer.append(status)
  form.append(summary,rule,deck,footer)
  form.ontoggle=()=>{
    if(!form.open)return
    onPause();refresh()
    if(!gaps&&form.isConnected&&innerWidth<650&&form.querySelector('button[data-answer]')?.getBoundingClientRect().bottom>innerHeight)
      summary.scrollIntoView({block:'start',behavior:'instant'})
  }
  refresh()
  return form
}
