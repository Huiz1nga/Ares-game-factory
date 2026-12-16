import {candidates as businessChoices} from '../../library/consequence21/index.mjs'
import {candidates as offer22} from '../../library/consequence22/index.mjs'
import {candidates as controls22,fitsHandling} from '../../library/handling22/index.mjs'
// Build role-specific offers instead of requiring one complete editorial dossier for each title.
import {records} from '../../library/live-catalog.mjs'
import {byId as previous, profiles as dossiers,roles, labels as classic} from '../../studio/forge/extended.mjs'
import {facts} from '../../library/semantics/facts.mjs'
import {inspect} from '../../library/signals/index.mjs'
import {sceneryFor} from '../../library/visual-parts/index.mjs'
import {pacingFor} from '../../library/pacing/index.mjs'
import {mechanismsFor} from '../../library/mechanism/index.mjs'
import {handlingFor} from '../../library/handling/index.mjs'
import {actionsFor} from '../../library/actions/index.mjs'
import {operations} from './operations.mjs'
import {dispatchFor} from '../../library/role-match/index.mjs'
import {chainsFor} from './chains.mjs'
import {deduceFor} from '../../library/cross-evidence/index.mjs'
import {questionsFor,isPreviousAnswer,variantsFor} from '../questions/index.mjs'
import {localized} from '../../library/store-zh/index.mjs'
import {linkedActions} from '../../library/decision-links18/index.mjs'
import {candidates as comparisons} from '../../library/evidence-turn19/index.mjs'
import {candidates as reserves} from '../../library/reserve-turn19/index.mjs'
import {candidates as consequences} from '../../library/consequence20/index.mjs'
import {candidates as routes} from '../../library/route-bilingual19/index.mjs'
import {pairedChoices} from '../../library/decision-pairs17/index.mjs'
import {groundedChoices,preferConcrete} from '../../library/choice-actions16/index.mjs'
import {authorChoice} from './intent.mjs'
import {manualGame} from './designed.mjs'
import {appearances,finishes} from './appearance.mjs'
import {lighting} from './color.mjs'
import {sense} from './verbs.mjs'
import {games,tempos} from './components.mjs'
import {shortlist} from './evidence.mjs'
import {preferAction} from './action-choice.mjs'
const recordMap=new Map(records.map(r=>[r.id,r]))
function dossier(row,key,i){
  if(!row?.[key])return null
  const config=i===0?{engine:row.engine,pattern:row.pattern}:i===1?{world:row.world}:{feel:row.feel}
  const reason=row[['play','art','touch'][i]]
  return {...config,mode:'dossier',origin:'编辑档案',cues:[reason],reason,confidence:'editorial',rule:'manual.'+key,limit:row.limit,source:row.source}
}
export const code=(item,i)=>i===0?item.engine+'.'+item.pattern:i===1?item.world+'.'+(item.look||'base'):item.feel+'.'+(item.tempo||'standard')
function options(list,i,record,source){
  const result=[]
  for(const x of list){
    if(!x||i===0&&manualGame(x.engine))continue
    const key=code(x,i)
    if(x.mode!=='dossier'&&i===0&&result.some(y=>y.mode==='dossier'&&y.engine===x.engine))continue
    const evidence=x.codes?.length&&source?x.codes.map(c=>({code:c,at:source.hits[c][0],size:source.hits[c][1]})):null
    const e=evidence?{store:{appid:record.steamId,digest:source.hash,evidence}}:{}
    result.push({key,mode:'rule',source:evidence||x.store?'https://store.steampowered.com/app/'+record.steamId+'/':record.url,...x,...e})
  }
  return shortlist(record,i,result)
}
function sceneChoices(r,editorial,source){
  const palette=lighting(r)
  const scenery=palette&&sceneryFor(r)
  const place=scenery&&{...palette,scenery,world:scenery.motif,origin:'环境与取色',
    label:scenery.cue+' · '+palette.label,rule:'art.place-lighting',
    cues:[scenery.cue,...palette.cues],reason:scenery.summary+' '+palette.reason,
    description:'借'+scenery.cue+'的轮廓，并使用截图里的明暗和配色',
    limit:palette.limit+' 环境另据文字记录，色样和环境未必出自同一个场景。'}
  // The old palette key stays selectable when the new evidence points to another world.
  const choices=options([dossier(editorial,'world',1),...appearances(r),place,palette],1,r,source)
  // Retain the actual technique when the reference gives a concrete one. Colour evidence
  // augments (but cannot promote) a technique, and never overwrites an editorial recipe.
  if(!palette)return choices
  return choices.map(x=>{
    if(x.mode==='dossier'||x.measurement||x.proof.decision!=='pass'||!x.look||
      x.look==='mono'||x.look==='noir'||x.look==='vintage')return x
    return {...x,measurement:palette.measurement,grade:palette.grade.slice(),source:palette.source,
      description:finishes[x.look][1]+'，叠加截图光色',
      origin:'画风与取色',cues:[...x.cues,...palette.cues],reason:x.reason+'；'+palette.reason,
      limit:x.limit+' 色彩来自 '+palette.measurement.count+' 张商店截图。'}
  })
}
// A second description of the same product cannot add a vote. Add new
// operations, or replace a tentative suggestion with a better grounded one.
// Keep editorial and already grounded choices at the front.
const originalLists=new WeakMap()
// Keep each published menu boundary, not just the earliest and latest. For
// example a manual detail can be added in edition I and become a rule in J.
function* historyOf(list){
  for(let xs=list;xs;xs=originalLists.get(xs))yield xs
}
function enrich(record,base,incoming,i,source){
  if(!incoming.length)return base
  const prior=base[0]
  const fresh=options(incoming.filter(v=>!(i===0&&prior?.mode==='dossier'&&prior.engine===v.engine)),i,record,source)
  const joined=base.slice()
  for(const item of fresh){
    const pos=joined.findIndex(x=>x.key===item.key)
    if(pos<0)joined.push(item)
    else if(item.proof.decision==='pass'&&joined[pos].proof.decision!=='pass')joined[pos]=item
  }
  joined.sort((a,b)=>Number(b.proof.decision==='pass')-Number(a.proof.decision==='pass'))
  if(joined.length===base.length&&joined.every((x,k)=>x===base[k]))return base
  originalLists.set(joined,base)
  return joined
}
function convert(r){
  const editorial=previous.get(r.id)
  const words=inspect(r)
  const source=facts.get(r.steamId)
  const candidates=sense(r,source,words)
  const grounded=operations(r)
  const handling=[...pacingFor(r).map(x=>({...x,extractor:'pacing'})),...handlingFor(r).map(x=>({...x,extractor:'handling'})),...grounded.touch]
  const actions=actionsFor(r).map(x=>{
    const matched=candidates.play.find(v=>v.engine===x.engine&&v.pattern===x.pattern)
    const rank=x.confidence==='strong'?Math.max(89,matched?.rank??0)+(matched?6:0):58
    return {...x,extractor:'actions',rank}
  })
  // A direct assignment is a distinct action from driving a vehicle or choosing a party.
  const orders=[...dispatchFor(r),...deduceFor(r)].map(x=>({...x,rank:x.confidence==='strong'?42:24,
    ...(x.store?.lang==='schinese'?{source:'https://store.steampowered.com/app/'+r.steamId+'/?l=schinese'}:{})}))
  const local=localized(r)
  actions.push(...grounded.play,...mechanismsFor(r).map(x=>({...x,extractor:'mechanism',rank:x.confidence==='strong'?94:56})))
  const available=[
    options([dossier(editorial,'engine',0),...actions.filter(x=>x.confidence==='strong'),
      ...candidates.play,...actions.filter(x=>x.confidence!=='strong')],0,r,source),
    sceneChoices(r,editorial,source),
    options([dossier(editorial,'feel',2),...handling.filter(x=>x.confidence==='strong'),
      ...candidates.touch,...handling.filter(x=>x.confidence!=='strong')],2,r,source)
  ]
  available[0]=enrich(r,available[0],[...orders,...local.play],0,source)
  available[0]=enrich(r,available[0],chainsFor(r),0,source)
  const direct=groundedChoices(r)
  if(direct.length){
    const joined=enrich(r,available[0],direct,0,source)
    const ordered=preferConcrete(available[0],joined)
    if(ordered!==joined)originalLists.set(ordered,joined)
    available[0]=ordered
  }
  available[0]=enrich(r,available[0],pairedChoices(r),0,source)
  const linked=linkedActions(r)
  if(linked.length){
    const joined=enrich(r,available[0],linked,0,source)
    const ordered=preferConcrete(available[0],joined)
    if(ordered!==joined)originalLists.set(ordered,joined)
    available[0]=ordered
  }
  // New local decisions must pass the same agency, source and context gates.
  // Preserve every former menu for reopening older explicit answers.
  const turn=[...comparisons(r),...reserves(r),...routes(r),...consequences(r)]
  if(turn.length){
    const joined=enrich(r,available[0],turn,0,source)
    const ordered=preferAction(r,available[0],joined,options(turn,0,r,source))
    if(ordered!==joined)originalLists.set(ordered,joined)
    available[0]=ordered
  }
  // Standard source and confirmation checks apply. A validated action
  // precedes an analogy, without displacing a prior validated selection.
  available[0]=enrich(r,available[0],businessChoices(r),0,source)
  available[0]=enrich(r,available[0],offer22(r),0,source)
  available[2]=enrich(r,available[2],local.touch,2,source)
  const [a,b,c]=available.map(xs=>xs[0])
  return {id:r.id,title:r.title,en:r.en,source:r.url,aliases:r.aliases||[],genre:r.genre,tags:r.play||[],
    engine:a?.engine||null,pattern:a?.pattern||null,world:b?.world||null,look:b?.look,feel:c?.feel||null,tempo:c?.tempo,
    play:a?.reason||'缺少明确的可操作动作',art:b?.reason||'只有视角或宽泛的风格词',touch:c?.reason||'没有明确的操作节奏线索',
    available,editorial:Boolean(editorial),orchard:editorial?.orchard||false,
    search:[r.title,r.en,r.series,r.genre,...r.aliases||[],...r.play||[],...r.art||[],...available.flat().map(o=>o.reason)].join(' ').normalize('NFKC').toLowerCase().replace(/[\s《》：·:,，。.!！\-]/g,'')}
}
export const profiles=[...dossiers.map(d=>recordMap.get(d.id)),...records.filter(r=>!previous.has(r.id))].map(convert)
export const byId=new Map(profiles.map(p=>[p.id,p]))
export const counts=roles.map((_,i)=>profiles.filter(r=>r.available[i].length).length)
export function label(v,i){
  if(i===0&&manualGame(v?.engine))return manualGame(v.engine).label
  return !v?'待补充':i===0?games[v.engine].label:i===1?(v.label||(v.look?finishes[v.look][0]:classic[v.world])):v.tempo?classic[v.feel]+' · '+tempos[v.tempo][0]:classic[v.feel]
}
export function describe(v,i){
  const extra=i===0&&manualGame(v?.engine)
  if(extra)return Object.hasOwn(extra.variants,v.pattern)?extra.variants[v.pattern]:'待补充'
  if(!v)return ['缺少能独立试玩的动作，请选定玩法。','现有视角或题材不足以决定画面。','未找到明确的动作节奏，请指定手感。'][i]
  return i===0?games[v.engine].variants[v.pattern]:i===1?(v.description||(v.look?finishes[v.look][1]:v.reason)):v.tempo?tempos[v.tempo][1]:v.reason
}
export function search(q,p){
  const s=q.normalize('NFKC').trim().toLowerCase().replace(/[\s《》：·:,，。.!！\-]/g,'')
  return !s||p.search.includes(s)||p.id.toLowerCase().replace(/-/g,'').includes(s)||p.available.some((list,i)=>list.some(v=>label(v,i).toLowerCase().includes(s)))
}
export function question(row,i,choice){
  if(!row||!row.available[i]||i===0&&manualGame(choice?.engine))return null
  const record=recordMap.get(row.id),list=row.available[i]
  if(i===0&&choice&&choice.key!==list[0]?.key&&list.includes(choice)&&choice.proof?.decision==='confirm'){
    const chosen=variantsFor(record,choice,games[choice.engine].label)
    if(chosen)return chosen
  }
  const branch=questionsFor(record,i,list)
  if(choice?.rule==='author-answer'&&!branch?.choices.some(c=>'?'+c.value===choice.key)){
    for(const previous of historyOf(originalLists.get(list))){
      const prior=questionsFor(record,i,previous)
      if(prior?.choices.some(c=>'?'+c.value===choice.key))return prior
    }
  }
  return branch
}
function preference(row,i,key){
  const value=key.slice(1)
  const prompt=question(row,i)
  if(!prompt?.choices.some(c=>c.value===value)){
    const record=recordMap.get(row.id)
    const accepts=previous=>questionsFor(record,i,previous)?.choices.some(c=>c.value===value)||isPreviousAnswer(record,i,previous,key)
    if(!Array.from(historyOf(originalLists.get(row.available[i])||row.available[i])).some(accepts))return null
  }
  const [engine,pattern]=value.split('.')
  const payload=i===0&&games[engine]?.variants[pattern]?{engine,pattern}:
    i===1&&['ink','dusk','neon','alpine'].includes(value)?{world:value}:
    i===2&&['weight','snap','flow'].includes(value)?{feel:value}:null
  if(!payload)return null
  return {...payload,key,mode:'custom',confidence:'manual',origin:'作者回答',rule:'author-answer',
    reason:'按你的回答确定'+roles[i],cues:[],limit:'这项按你的回答改编，未算作原选参考的命中。'}
}
// A direction-before-press or a timed response is only meaningful with a
// compatible action. Keep these out of the generic C list and default census.
function fromGuide(row){
  const r=recordMap.get(row?.id)
  if(!r||byId.get(r.id)!==row)return null
  const source=controls22(r)
  if(!source.length)return null
  const x=options(source,2,r)[0]
  return x?.proof?.decision==='pass'&&!row.available[2].some(v=>v.key===x.key)?x:null
}
export function guideChoice(row,config){
  const x=fromGuide(row)
  return x&&fitsHandling(x,config)?x:null
}
export function matchGuide(v,host){
  if(!v?.rule?.startsWith('en.handling22.')||fitsHandling(v,host))return v
  // An author may later change the game underneath a selected control.
  // Preserve the chosen settings but explicitly release the attribution.
  return {key:v.key,mode:'custom',rule:'separate-control',origin:'自定手感',confidence:'manual',
    feel:v.feel,tempo:v.tempo,cues:[],reason:'保留你选择的灵敏常速。',limit:'换玩法后没有对应动作。这组手感按自定保留，不归给参考作。'}
}
export function offer(row,i,selected){
  if(!row)return null
  const list=row.available[i]
  if(!selected)return i===0&&manualGame(list[0]?.engine)?null:list[0]||null
  if(typeof selected!=='string'||selected.length>52)return null
  if(i===2&&selected==='snap.steady'){
    const guide=fromGuide(row)
    if(guide?.key===selected)return guide
  }
  if(selected[0]==='~')return authorChoice(i,selected)
  // An old or externally supplied menu cannot turn a manual-only design into a match.
  if(i===0&&manualGame(selected.replace(/^[?@]/,'').split('.')[0]))return null
  if(selected[0]==='?')return preference(row,i,selected)
  if(selected[0]!=='@')return list.find(item=>item.key===selected&&(i!==0||!manualGame(item.engine)))||null
  // Only explicit choices carry @. Never call a custom variation original evidence.
  const value=selected.slice(1)
  const menus=Array.from(historyOf(list))
  if(i===0&&/^[a-z]+\.(sweep|pulse|switch)$/.test(value)){
    const [engine,pattern]=value.split('.')
    if(!Object.hasOwn(games,engine))return null
    const mayAdapt=xs=>(!xs.length||xs.some(v=>v.engine===engine))&&!xs.some(v=>v.key===value)
    if(!menus.some(mayAdapt))return null
    return {key:selected,engine,pattern,mode:'custom',origin:'自己改编',rule:'manual-variant',confidence:'manual',cues:[],
      reason:'改成'+games[engine].variants[pattern],limit:'这个具体规则来自你的改编，不计作《'+row.title+'》的原有特征。'}
  }
  if(menus.every(xs=>xs.length))return null
  const detail=i===0&&Object.hasOwn(games,value)?{engine:value,pattern:'sweep'}:
    i===1&&['ink','dusk','neon','alpine'].includes(value)?{world:value}:
    i===2&&['snap','flow','weight'].includes(value)?{feel:value}:null
  if(!detail)return null
  const reason='由你指定'+roles[i]+'为「'+label(detail,i)+'」'
  return {...detail,key:selected,mode:'custom',origin:'主动指定',rule:'manual-choice',confidence:'manual',cues:[],reason,limit:'未找到《'+row.title+'》在此处的明确特征，保留选题，不计原选命中。'}
}
