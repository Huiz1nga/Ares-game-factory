import {choicesFor} from '../../library/feel-forks/using.mjs'
import {wrapGoal} from '../../production/goals/index.mjs'
import {authorChoice} from '../../fusion/weave/intent.mjs'
const names={flow:'平顺',snap:'灵敏',weight:'惯性'}
const el=(tag,cls,copy)=>{
  const n=document.createElement(tag);if(cls)n.className=cls;if(copy)n.textContent=copy;return n
}
export function readings(create,config){
  const cards=choicesFor(wrapGoal(create),config)
  if(!cards)return null
  const rows=Object.keys(names).filter(f=>cards[f]).map(f=>({f,label:names[f],card:cards[f]}))
  if(rows.length<2)return null
  const first=rows[0].card
  return {rows,action:first.action,context:first.measurement.context,input:first.measurement.input,limit:first.measurement.limit}
}
// Each tap explicitly sets just the response. Keep the previous speed, even for
// a fixed musical clock, so returning to another mechanism restores that speed.
export function feelStudy(config,load,apply){
  const shell=el('details','feel-study')
  const header=el('summary',null,'同一组按键，三种手感差多少？')
  const panel=el('section','response-choices')
  shell.append(header,panel)
  let busy=false
  shell.ontoggle=async()=>{
    if(!shell.open||busy)return
    busy=true
    panel.textContent='正在用本局的操作做对照…'
    try{
      const {createScene}=await load(config.engine)
      const report=readings(createScene,config)
      if(!shell.isConnected)return
      if(!report)throw Error('unavailable')
      const {action,rows,context,input,limit}=report
      panel.replaceChildren(el('p','response-action',action+'。'))
      for(const {f,label,card} of rows){
        const entry=el('button','response-option')
        entry.type='button'
        const selected=f===config.feel
        entry.dataset.selectFeel=f
        entry.disabled=selected
        entry.append(el('strong',null,label+(selected?' · 当前':' ↗')),el('span',null,card.result),el('small',null,card.cost))
        if(!selected)entry.onclick=()=>{
          const choice=authorChoice(2,'~'+f+'.'+(config.tempo||'standard'))
          if(choice)apply(choice,label)
        }
        panel.append(entry)
      }
      panel.append(el('small','response-context',context+'。'+input+'。'+limit+'。'),
        el('small','response-note','只测本局。点选会按原节奏改手感，记为你的设定。'))
    }catch{panel.textContent='这局还没有可比较的读数。可用下方选项自己设定。'}
    finally{if(shell.open)shell.scrollIntoView({block:'nearest'})}
  }
  return shell
}
