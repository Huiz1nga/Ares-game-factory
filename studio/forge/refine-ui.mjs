import {roles,offer} from './all.mjs'
import {choicesFor,entryKey,revise} from './refine.mjs'
import {decisionScope,designPanel} from './intent.mjs'
import {describeMechanism} from '../../library/decision-contracts/index.mjs'
import {pickerCopy,selectionName} from './picker.mjs'
import {responseFor,artFor} from '../../fusion/weave/evidence.mjs'
import {measureFeel,chooseFeel} from './feel-meter.mjs'
import {actionList} from './action-menu.mjs'
import {advanceClock} from './runtime.mjs'
import {paired,comparable,observation,boardStep} from './compare.mjs'

const make=(tag,cls,copy)=>{
  const item=document.createElement(tag)
  if(cls)item.className=cls
  if(copy)item.textContent=copy
  return item
}
const button=(cls,txt,run)=>{
  const b=make('button',cls,txt)
  b.type='button';b.onclick=run
  return b
}
const blank=()=>{
  const c=make('canvas')
  c.width=960;c.height=540;c.hidden=true
  return c
}
const titles=['借哪种玩法？','想借哪种画面？','想要怎样的手感？']
const nouns=['动作','画面','手感']
function summarize(value,i,p){
  const manual=value.mode==='custom'
  const action=i===0&&describeMechanism(value)
  const scope=i===0&&decisionScope(p.rows[0],value)
  const tier=manual?'由你设定':scope?scope.title:value.proof?.decision==='pass'?'有局部依据':'联想待确认'
  const ctx=p.selections[0]
  const effect=i===0?action?.verb:i===1?artFor(value):ctx?responseFor({...ctx,feel:value.feel,tempo:value.tempo}):null
  return {tier,action,what:effect||pickerCopy(value,i,ctx).description,name:selectionName(value,i,ctx),scope}
}
// A secondary surface, confined to the current dialog. Nothing is saved until
// the main "用这个分工试玩" action, even if the player compares multiple recipes.
export function refineFeature(dialog,{source,edits,slot,paint,back,preselect,routeNote}){
  const $=q=>dialog.querySelector(q)
  const panel=$('#mix-fit'),foot=$('#fit-actions'),p=revise(source,edits).plan
  const heading=$('#pairing-title'),oldTitle=heading.textContent
  const row=p.rows[slot],key=entryKey(p,slot),current=p.selections[slot]
  let chosen,token=0,sample=null
  const controls=[],body=$('.mix-body'),parts=[$('.mix-accept'),body]
  const title=make('div','fit-header')
  const name=make('b',null,'《'+row.title+'》')
  const note=make('small',null,'这一步只改'+roles[slot]+'。三款不换，回到分工后再决定要不要用。')
  if(routeNote)note.textContent=routeNote
  title.append(name,note)
  const grid=make('div','fit-grid'),stage=make('section','fit-screen'),options=make('section','fit-options')
  const frames=make('div','fit-takes'),status=make('p','fit-status'),reason=make('p','fit-reason')
  const tip=make('div','fit-caption'),copy=make('strong'),cost=make('small')
  const alert=make('p','fit-alert')
  alert.setAttribute('role','status')
  const play=button('fit-play','同一操作，看两版',()=>sample?.())
  play.hidden=true
  tip.append(copy,cost)
  const meter=make('div','fit-meter')
  meter.hidden=true
  stage.append(frames,status,play,meter,tip,reason,alert)
  grid.append(stage,options);panel.replaceChildren(title,grid)
  const cancel=button('fit-cancel','‹ 返回分工',()=>leave())
  const use=button('primary','用这项预览',()=>{
    if(!chosen||use.disabled)return
    if(chosen.key===source.plan.selections[slot]?.key)edits.delete(key)
    else edits.set(key,chosen.key)
    leave(true)
  })
  foot.replaceChildren(cancel,use)
  function cleanup(e){
    if(e?.type==='close'&&dialog.open)return
    token++;sample=null
    body.hidden=false
    heading.textContent=oldTitle
    panel.hidden=foot.hidden=true
    panel.replaceChildren();foot.replaceChildren()
    dialog.removeEventListener('cancel',escape)
    dialog.removeEventListener('close',cleanup)
  }
  function leave(accepted=false){
    cleanup()
    for(const el of parts)el.hidden=false
    back(slot,accepted)
  }
  function escape(e){e.preventDefault();leave()}
  function valid(t){return t===token&&dialog.open&&!panel.hidden&&panel.isConnected}
  function reveal(){
    if(matchMedia('(min-width:661px) and (max-height:540px)').matches){
      panel.scrollTop+=grid.getBoundingClientRect().top-panel.getBoundingClientRect().top
    }else panel.scrollTop=0
  }
  let readings=null
  function showReadings(create,c){
    if(slot!==2||!p.config)return
    if(!readings)readings=measureFeel(p.config,create)
    if(!readings)return
    const target=make('div','meter-options')
    const title=make('b',null,readings.question)
    for(const d of readings.options){
      const mine=chooseFeel(p.config,d.feel)
      const candidate=mine?offer(row,slot,mine.key):current
      if(!candidate)continue
      const b=button('',d.label,()=>select(candidate,true))
      b.dataset.response=d.feel
      b.setAttribute('aria-pressed',String(chosen.key===candidate.key))
      b.append(make('small',null,d.caption))
      b.title=mine?'按原来的时间设置自定手感':'原来的手感和来源'
      target.append(b)
    }
    const metadata=make('small',null,readings.unit+' · '+readings.clock+'。换档标为自己设计。')
    const details=make('details'),more=make('summary',null,'读数怎么看？')
    details.append(more,make('small',null,readings.exercise+' '+readings.boundary))
    meter.replaceChildren(title,target,metadata,details)
    meter.hidden=false
  }
  async function picture(selected){
    const t=++token
    sample=null;play.hidden=true;frames.replaceChildren()
    const delta=slot>0&&comparable(p.config,selected.config,slot)
    const cfg=selected.config
    frames.classList.toggle('split',!!delta)
    if(!cfg){
      status.textContent='还缺'+selected.missing.map(i=>roles[i]).join('、')+'。可以先定下这一项，再补齐开局。'
      return
    }
    const panels=(delta?[p,selected]:[selected]).map((plan,j)=>{
      const c=blank(),entry=make('figure'),caption=make('figcaption',null,delta?['原来','现在'][j]:plan.title)
      entry.append(c,caption);frames.append(entry)
      return {c,caption,plan}
    })
    status.textContent='正在准备实景…'
    try{
      const [create]=await Promise.all(panels.map(({c,plan})=>paint(c,plan.config,()=>valid(t))))
      if(!valid(t))return
      showReadings(create,cfg)
      if(!delta){
        status.textContent=selected.options.challenge?'进阶目标 · '+cfg.target+' 分':'开局 · '+cfg.target+' 分'
        return
      }
      const build=()=>slot===2&&cfg.engine==='logic'&&boardStep(create,p.config,cfg)||paired(create,p.config,cfg,slot)
      const clip=build()
      status.textContent=clip.demo.guide
      play.hidden=false;play.disabled=false;play.textContent='同一操作，看两版'
      sample=()=>{
        if(!valid(t)||play.disabled)return
        reveal()
        const short=build()
        let last=0,debt=0
        play.disabled=true;play.textContent='同步演示中'
        status.textContent=short.demo.guide
        function tick(now){
          if(!valid(t))return
          if(last)debt=advanceClock(debt,(now-last)/1000*(short.demo.speed||1),()=>{short.step()})
          last=now
          for(const [i,{c,caption}] of panels.entries()){
            const side=short.sides[i]
            side.scene.draw(c.getContext('2d'))
            caption.textContent=(i?'现在':'原来')+' · '+side.metric
          }
          if(short.tick<short.demo.frames){requestAnimationFrame(tick);return}
          play.disabled=false;play.textContent='再看一次'
          status.textContent=observation(short,slot)
        }
        requestAnimationFrame(tick)
      }
    }catch{if(valid(t))status.textContent='这一项暂时无法预览。换个选项试试。'}
  }
  function select(v,scroll=false){
    if(!dialog.open||!v||panel.hidden)return
    const {action,what,scope}=summarize(v,slot,p)
    const trial=new Map(edits)
    trial.set(key,v.key)
    const next=revise(source,trial).plan
    chosen=v
    for(const b of controls)b.setAttribute('aria-pressed',String(b.dataset.featureKey===v.key))
    copy.textContent=action?.choice||what
    cost.textContent=action?action.cost+'。'+action.visible+'。':v.mode==='custom'?(v.limit||''):v.limit||v.description||''
    reason.textContent=v.mode==='custom'?(action?action.limit+'。':''):scope?scope.why+' '+scope.loss:(v.reason||'')
    if(reason.textContent===cost.textContent)reason.textContent=''
    alert.textContent=p.options.challenge&&!next.options.challenge?'这一项会改回基础目标。返回分工仍可放弃更改。':''
    use.disabled=chosen.key===current?.key
    use.textContent=use.disabled?'正在使用':current?'换成这个'+nouns[slot]:'选定'+nouns[slot]
    picture(next)
    if(scroll)reveal()
  }
  let tag=''
  for(const {item,caption} of choicesFor(p,slot)){
    const own=item.mode==='custom'
    const {tier,name,what}=summarize(item,slot,p)
    const group=current?.key===item.key?'当前选择':own?'自己改编':'还可以借'
    if(tag!==group){options.append(make('h3',null,group));tag=group}
    const b=button('fit-choice',null,()=>select(item,true))
    b.dataset.featureKey=item.key
    const head=make('div')
    head.append(make('b',null,caption||name),make('em',own?'self':null,tier))
    b.append(head,make('span',null,what))
    if(!own&&item.cues?.length)b.append(make('small',null,'线索 · '+item.cues.join('、')))
    controls.push(b);options.append(b)
  }
  if(slot===0){
    const values=actionList(row).filter(x=>x.extra&&!controls.some(b=>b.dataset.featureKey===x.value.key))
    if(values.length){
      options.append(make('h3',null,'从标签出发，自己改编'))
      for(const {extra:x,value:v} of values){
        const b=button('fit-choice',null,()=>select(v,true))
        b.dataset.featureKey=v.key
        b.append(make('b',null,x.reason),make('small',null,'从「'+x.tag+'」联想 · '+x.limit))
        controls.push(b);options.append(b)
      }
    }
  }
  const custom=designPanel(slot,current,p.selections[0],v=>select(offer(row,slot,v.key),true),true)
  custom.open=false
  options.append(custom)
  for(const el of parts)el.hidden=true
  panel.hidden=foot.hidden=false
  heading.textContent=titles[slot]
  dialog.addEventListener('cancel',escape);dialog.addEventListener('close',cleanup)
  panel.scrollTop=options.scrollTop=0
  heading.focus({preventScroll:true})
  if(preselect)select(offer(row,slot,preselect))
  else if(current)select(current)
  else{
    use.disabled=true;use.textContent='请先选一项'
    status.textContent='这款参考还没有明确的'+roles[slot]+'依据。选择你的偏好，再预览这一局。'
  }
}
