import {games,compile} from '../../library/database.mjs'
import {tagMap} from '../../library/capabilities/index.mjs'
import {chooseGame} from '../../production/choice.mjs'
import {engines,options} from '../../production/rules.mjs'
import {parse} from '../../fusion/parse.mjs'
import {MAX_TEXT,makePlan,resolve,restore,limits,isParams} from '../model.mjs'
import {contact,reference,multiplayer,residuals} from './policy.mjs'

const fields=['format','intent','picks','references','sourceCount','prototype','original','choice','synthetic','note']
const info=['applied','conflicts','questions','gaps']
const plan=input=>makePlan(input,games,compile)
const record=value=>value!==null && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype
const allowed=(obj,keys)=>record(obj)&&Object.keys(obj).every(key=>keys.includes(key))

// 输入为 JSON 值。保持列表顺序，忽略对象键的书写顺序。
function same(a,b){
  if(Object.is(a,b))return true
  if(Array.isArray(a)){
    if(!Array.isArray(b)||a.length!==b.length)return false
    for(let i=0;i<a.length;i++)if(!Object.hasOwn(a,i)||!same(a[i],b[i]))return false
    return true
  }
  if(!record(a)||!record(b)||Object.keys(a).length!==Object.keys(b).length)return false
  return Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]))
}

function validText(text){
  return typeof text==='string' && text.length<=MAX_TEXT &&
    !/[\uD800-\uDFFF]/u.test(text) && !contact.test(text.normalize('NFKC'))
}

// 分流前后都要保留相同原话和选择。航线二选一只接受共享模块的等价输入。
function selected(original,choice,input){
  const route=chooseGame(original,choice)
  return route.kind==='standard' && route.choice===choice &&
    same(route.original,original) && same(route.input,input)
}

function split(brief){
  const {picks,references,sourceCount}=brief
  if(!Array.isArray(picks)||!picks.length||picks.length>24||
    !Array.isArray(references)||references.length!==picks.length)return null
  const kept=[],skipped=[],effects=[],seen=new Set(),gameIds=new Set()
  for(const [i,pick] of picks.entries()){
    if(!allowed(pick,['gameId','momentId','priority']))return null
    const {gameId,momentId,priority}=pick
    if(![gameId,momentId].every(id=>typeof id==='string'&&reference.test(id))||
      !['prefer','must','exclude'].includes(priority))return null
    const key=gameId+'/'+momentId
    if(seen.has(key))return null
    seen.add(key)
    gameIds.add(gameId)
    const ref=resolve(games,pick)
    if(!ref)return null
    const {game,moment}=ref
    const design=moment.tag==='unsupported'
    const actual={gameId,momentId,priority,title:game.title,year:game.year,source:game.url,
      aspect:moment.kind,label:moment.label,mapping:design?null:moment.tag,
      scope:design?'design-only':'prototype-option'}
    if(!same(references[i],actual))return null
    if(design){
      if(priority!=='prefer'||multiplayer.test(moment.label))return null
      skipped.push(pick)
    }else{
      kept.push(pick)
      effects.push({priority,tag:moment.tag})
    }
  }
  if(!skipped.length||gameIds.size>3||gameIds.size!==sourceCount)return null
  return {kept,skipped,effects}
}

function runtime(engine,params,chain){
  return engines.includes(engine) && allowed(params,Object.keys(options)) && isParams(params) &&
    Object.entries(options).every(([key,values])=>values.includes(params[key])) &&
    (!chain||params.forgiving)
}

// 与严格交付相同，除了可玩，还要检查句中剩余要求、明确选中的参数与排除项。
function complete(input,base,effects){
  if(!base.playable||base.gaps.length||base.conflicts.length||base.questions.length||
    !allowed(base,['title','summary','engine','params','chain','playable',...info])||
    ('chain' in base && typeof base.chain!=='boolean')||
    !runtime(base.engine,base.params,base.chain)||residuals(input.text,base.engine).length)return false
  const explicit=parse(input.text).requests.filter(r=>r.tag&&r.slot)
  return [...effects,...explicit].every(({tag,priority})=>{
    if(!Object.hasOwn(tagMap,tag))return priority==='exclude'
    const [field,value]=tagMap[tag]
    const selected=(field==='engine'||field==='chain'?base:base.params)[field]===value
    return selected!==(priority==='exclude')
  })
}

function canEdit(input,reduced,base,params){
  const {engine,chain}=base
  if(!runtime(engine,params,chain))return false
  for(const draft of [input,reduced]){
    const blocked=limits(draft,games,compile,base.params)
    if(Object.entries(params).some(([key,value])=>blocked.has(key+':'+value)))return false
  }
  const recovered=restore({...input,engine,cover:engine,editions:[base.params,params],current:1},games)
  return recovered && same(recovered.editions[recovered.current],params)
}

function candidate(brief){
  if(!allowed(brief,fields)||brief.format!=='zaochang/reference-brief/1'||
    ('synthetic' in brief && typeof brief.synthetic!=='boolean')||
    ('note' in brief && typeof brief.note!=='string')||!validText(brief.intent))return null
  const preview=brief.prototype
  if(!allowed(preview,['engine','params',...info])||!Array.isArray(preview.gaps)||!preview.gaps.length)return null
  const parts=split(brief)
  if(!parts)return null
  const {kept,skipped,effects}=parts
  const input={text:brief.intent,picks:brief.picks}
  const hasChoice='original' in brief || 'choice' in brief
  const choice=hasChoice?'route':null
  const original=hasChoice?brief.original:input
  if(hasChoice && (brief.choice!=='route'||preview.engine!=='route'||!validText(original?.text)||
    !same(original,{text:original.text,picks:input.picks})))return null
  if(!selected(original,choice,input))return null
  const full=plan(input)
  if(!full.playable||preview.engine!==full.engine||info.some(key=>!same(preview[key],full[key])))return null

  const reduced={text:input.text,picks:kept}
  if(!selected({text:original.text,picks:kept},choice,reduced))return null
  const base=plan(reduced)
  if(!complete(reduced,base,effects)||!same({...full,gaps:[]},base))return null
  // 每一项单独加回只能新增一个缺口，合并后应精确解释原单全部缺口。
  const gaps=new Set()
  for(const pick of skipped){
    const single=plan({...reduced,picks:[...kept,pick]})
    if(single.gaps.length!==1||!same({...single,gaps:[]},base))return null
    gaps.add(single.gaps[0])
  }
  if(!same(full.gaps,[...gaps])||!canEdit(input,reduced,base,preview.params))return null
  const partial={accepted:true,omitted:skipped.map(({gameId,momentId})=>({gameId,momentId}))}
  if(new TextEncoder().encode(JSON.stringify({...brief,partial},null,2)).length>256*1024)return null
  return partial
}

/**
 * 只为尚未确认的创作室 v1 设计单计算候选。无候选、无缺口、数据失效都返回 null。
 * 这里不记录授权。调用方须在作者明确同意当前版本和清单后，才将候选写入导出副本。
 */
export function offerPartial(brief){
  try{return candidate(brief)}catch{return null}
}
