// User-initiated input comparisons only. This module does not add catalogue
// candidates or change the evidence attached to an existing draft.
import {records} from '../../library/live-catalog.mjs'
import {supportFor} from '../../library/action-support18/index.mjs'
import {authorChoice} from '../../fusion/weave/intent.mjs'
const names={flow:'平顺',weight:'惯性',snap:'灵敏'}
const node=(tag,name,value)=>{
  const n=document.createElement(tag)
  n.className=name;n.textContent=value||''
  return n
}
export function readout(field,value){
  if(field==='hits')return value?'第一拍命中':'第一拍未中'
  if(field==='score')return value?'时机合适，回弹得分':'按早了，未得分'
  if(field==='airborne')return value?'第 12 帧仍在空中':'第 12 帧已落地'
  if(!Number.isFinite(value))throw Error('无可用对照')
  if(field==='releaseTravel')return '松开后再走 '+value.toFixed(1)+' 个画布单位'
  if(field==='steering')return '转向幅度 '+Math.round(100*value)+'%'
  if(field==='power')return '出手力度 '+Math.round(100*value)+'%'
  throw Error('未核对的输入')
}
export function offerTest(row,config,apply){
  const r=records.find(x=>x.id===row.id)
  const tests=supportFor(r,config)
  if(!tests.length)return null
  const el=node('details','feel-study source-feel')
  el.append(node('summary','','沿着《'+r.title+'》的操作试一试'))
  const view=node('section','response-choices')
  el.append(view)
  let run=false
  el.ontoggle=async()=>{
    if(run||!el.open)return
    run=true
    try{
      const {replay}=await import('../../library/action-support18/replay.mjs')
      if(!el.isConnected)return
      for(const q of tests){
        const experiment=replay(config,q.evidence.variant)
        if(!experiment.ok)continue
        view.append(node('p','response-action','原作介绍提到'+q.action+'。'+q.compare))
        for(const [i,f] of q.pair.entries()){
          const b=node('button','response-option')
          b.type='button'
          b.dataset.tryFeel=f
          b.disabled=f===config.feel
          b.append(node('strong','',names[f]+(b.disabled?' · 当前':' ↗')),
            node('span','',readout(experiment.field,i===0?experiment.left:experiment.right)))
          b.onclick=()=>apply(authorChoice(2,'~'+f+'.'+(config.tempo||'standard')),names[f])
          view.append(b)
        }
        view.append(node('small','response-context',q.limit))
      }
      if(!view.childElementCount)throw Error('没有稳定差异')
      view.append(node('small','response-note','只测这局的同一组按键。点选记为自定，不推断原作数值。'))
    }catch{view.textContent='这局无法做可靠的同键对照，手感保持原样。'}
  }
  return el
}
