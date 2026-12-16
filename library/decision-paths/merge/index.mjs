// Read-only consumer of actionMenu(). Only reorders two *non-current* cards
// inside the active row. No new menu entries and no edits to the draft.
import {byId,offer} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {pinEdits} from '../../../studio/forge/arrange.mjs'
import {previewAction} from '../../../studio/forge/action-menu.mjs'
import {inspectGameplay} from '../../role-evidence/index.mjs'
import {scopeFor,dispatchFor} from '../../role-match/index.mjs'
import {raw} from '../../role-match/stage.mjs'
import {localizedWitness} from '../../store-zh/index.mjs'
import {actionsFor} from '../../actions/index.mjs'
import {operations} from '../../../fusion/weave/operations.mjs'
import {describeMechanism} from '../../decision-contracts/index.mjs'

// These effects have two executable paths in probes.mjs. Other rules remain
// accessible in their original positions, without making a runtime claim here.
export const effects=Object.freeze({
  'deck.switch':'选加牌会保留旧牌，选替换会移走旧牌。',
  'dispatch.switch':'分开备料能凑齐两种库存，只做一种会缺料。',
  'quest.switch':'邀请不同伙伴会改变跳跃、体力上限或恢复量。',
  'tactics.pulse':'选不同灯位会改变下一步能拦住几个目标。'
})
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const exact=(a,b)=>a?.length===3&&b?.length===3&&[0,1,2].every(i=>a[i]===b[i])
const fits=k=>k==='part'||k==='core'
const snapshots=v=>[v?.rule,v?.confidence,v?.engine,v?.pattern,v?.cues,v?.archive,v?.store,v?.witness]

// Re-read the responsible public extractor. Require this exact variant and
// source pointer instead of accepting a sibling's shared family fragment.
export function verifiedChoice(row,item){
  const v=item?.value
  if(!row||byId.get(row.id)!==row||!v||item.origin!=='source'||item.extra||
    v.mode!=='rule'||v.confidence!=='strong'||v.proof?.decision!=='pass'||
    v.key!==v.engine+'.'+v.pattern||item.code!==v.key||!Object.hasOwn(effects,v.key)||
    offer(row,0,v.key)!==v||!row.available[0].includes(v)||
    !same(item.rule,describeMechanism(v))||!fits(decisionScope(row,v)?.kind)||!fits(scopeFor(row,v)?.kind))return false
  const record=raw(row)
  if(!record)return false
  if(v.extractor==='localized'){
    const words=localizedWitness(record,0,v)
    return words.length>0&&same(words,v.witness?.words)
  }
  const xs=v.extractor==='actions'?actionsFor(record):v.extractor==='operation'?operations(record).play:
    v.engine==='dispatch'?dispatchFor(record):[]
  return xs.some(x=>same(snapshots(v),snapshots(x))&&!!(x.store||x.archive))
}

// Pass the live pin state: filtered versions alone cannot tell whether a
// player explicitly locked a slot. Omitting it deliberately returns no advice.
export function mergeActions(groups,{versions,index=0,edits,pinned,base,locked=false}={}){
  const keep=(reason,checked=null)=>({groups,reason,checked,advice:null})
  const version=versions?.[index],p=version?.plan
  if(!Array.isArray(groups)||!Number.isInteger(index)||!version||!p||!p.options||
     !Array.isArray(version.lost)||!Array.isArray(version.order)||!Array.isArray(versions)||
     !(edits instanceof Map)||!Array.isArray(pinned)||pinned.length!==3||
     ![0,1,2].every(k=>typeof pinned[k]==='boolean'))return keep('context')
  if(p.options.challenge||base?.options?.challenge)return keep('challenge')
  if(locked||base!=null||pinned.some(Boolean)||edits.size||p.options.picks!=null||
     version.lost.length||version.edited?.length||pinEdits(p).some(Boolean))return keep('locked')
  if(p.status!=='ready'||!p.config||p.missing.length||p.tentative.length||
     !p.selections.every(v=>v?.proof?.decision==='pass'&&v.mode!=='custom'))return keep('not-direct')
  if(new Set(p.ids).size!==3||!exact(p.rows,p.ids.map(id=>byId.get(id)))||
     !exact(p.selections,p.rows.map((row,i)=>offer(row,i))))return keep('stale')
  if(new Set(version.order).size!==3||![0,1,2].every(k=>version.order.includes(k)))return keep('stale')
  const row=p.rows[0],active=p.selections[0]
  const matches=groups.filter(g=>g?.index===index&&g.row===row)
  // A group with the same gameplay source can be a different permutation if
  // that permutation fills more gaps. Never reuse its button.
  if(matches.length!==1)return keep('different-order')
  const group=matches[0],xs=group.options
  if(group.manual||group.slot!==version.order[0]||!exact(group.order,version.order)||
     !Array.isArray(xs)||!xs.length||xs.some(x=>!x?.value||x.code!==x.value.engine+'.'+x.value.pattern||
       x.active!==(x.value===active)||!row.available[0].includes(x.value)&&x.origin!=='design')||
     new Set(xs.map(x=>x.code)).size!==xs.length||!xs.some(x=>x.active))return keep('stale')
  const {alternate}=inspectGameplay(row,{decisionScope,scopeFor})
  if(!alternate||scopeFor(row,active)?.kind!=='analogy')return keep('no-strong-alternative')
  const position=xs.findIndex(x=>x.value.key===alternate)
  if(position<0||!verifiedChoice(row,xs[position]))return keep('no-witness')
  const item=xs[position],checked={key:alternate,position,effect:effects[alternate]}
  if(position===0)return keep('already-first',checked)
  if(groups.some(g=>g!==group&&g?.options?.[0]?.code===alternate))return keep('duplicate-first',checked)
  if(xs[0].active||xs[0].origin==='author'||xs[0].scope?.kind==='core'||
    verifiedChoice(row,xs[0]))return keep('first-protected',checked)

  // Exercise the exact preview path before exposing a hint. Nothing is adopted.
  let trial
  try{trial=previewAction(versions,edits,group,item).trial}
  catch{return keep('stale')}
  const next=trial.plan
  if(next.status!=='ready'||trial.lost.length||next.tentative.length||
    !exact(next.ids,p.ids)||!exact(trial.order,version.order)||!exact(next.rows,p.rows)||
    !exact(next.selections,[item.value,...p.selections.slice(1)])||
    !same(next.config,{...p.config,engine:item.value.engine,pattern:item.value.pattern})||
    next.config.engine===p.config.engine)return keep('preview-changed')
  const options=xs.slice()
  // Swap (don't splice): keep the active option and every other position fixed.
  options[position]=xs[0]
  options[0]=item
  const proposed={...group,options}
  return {groups:groups.map(g=>g===group?proposed:g),reason:'offer',checked,
    advice:{index,slot:group.slot,requiresChoice:true,group:proposed,item,
      key:alternate,previous:xs[0].code,current:active.key,
      action:item.rule.verb,choice:item.rule.choice,effect:checked.effect,limit:item.rule.limit}}
}


// Optional locator for a UI with only three initial slots. Read at open,
// before any arrow is pressed. Never truncate or change the first slide.
export function activeHint(groups,index){
  if(!Array.isArray(groups)||!Number.isInteger(index))return null
  const selected=groups.filter(g=>g?.index===index&&!g.manual)
  if(selected.length!==1)return null
  const list=selected[0].options
  if(!Array.isArray(list)||list.filter(o=>o.active).length!==1)return null
  const position=list.findIndex(o=>o.active)
  if(position<3)return null
  const back=list.length-position,delta=back<position?-back:position
  return {position,key:list[position].value.key,delta,
    text:'当前选了第 '+(position+1)+' 项，点'+(delta<0?'左':'右')+'箭头 '+Math.abs(delta)+' 次可见。'}
}
