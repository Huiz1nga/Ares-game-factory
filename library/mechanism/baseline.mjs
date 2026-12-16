// 仅构建与复验用。显式重算本轮开始时玩法候选，避免接入后从自身结果生成证据。
import {byId as editorial} from '../../studio/forge/extended.mjs'
import {audit,shortlist} from '../../fusion/weave/evidence.mjs'
import {operations} from '../../fusion/weave/operations.mjs'
import {sense} from '../../fusion/weave/verbs.mjs'
import {facts} from '../semantics/facts.mjs'
import {actionsFor} from '../actions/index.mjs'
import {inspect} from '../signals/index.mjs'

export function baseline(record){
  const prev=editorial.get(record.id)
  if(prev?.engine)return {kind:'pass',current:'pass',raw:[]}
  const source=facts.get(record.steamId)
  const {play}=sense(record,source,inspect(record))
  const actions=actionsFor(record).map(x=>{
    const similar=play.find(v=>v.engine===x.engine&&v.pattern===x.pattern)
    const rank=x.confidence==='strong'?Math.max(89,similar?.rank||0)+(similar?6:0):58
    return {...x,extractor:'actions',rank}
  })
  actions.push(...operations(record).play)
  const raw=[...actions.filter(x=>x.confidence==='strong'),...play,...actions.filter(x=>x.confidence!=='strong')].map(x=>{
    const item={key:x.engine+'.'+x.pattern,mode:'rule',...x}
    if(x.codes?.length&&source)item.store={appid:record.steamId,digest:source.hash,
      evidence:x.codes.map(code=>({code,at:source.hits[code][0],size:source.hits[code][1]}))}
    return item
  })
  const first=raw.map(v=>({...v,proof:audit(record,0,v)})).filter(v=>v.proof.decision!=='veto')
    .sort((x,y)=>Number(y.proof.decision==='pass')-Number(x.proof.decision==='pass')||(y.rank||0)-(x.rank||0))[0]
  const choices=shortlist(record,0,raw)
  const kind=item=>!item?'missing':item.proof.decision==='pass'?'pass':item.proof.issue
  return {kind:kind(first),current:kind(choices[0]),raw,choices}
}
// 建议延用 actions 的核验入口，不能把 partial 因新提取器名称不同而自动放行。
export function proposed(x,raw){
  const key=x.engine+'.'+x.pattern
  const same=raw.find(v=>v.key===key)
  const rank=x.confidence==='strong'?Math.max(89,same?.rank||0)+(same?6:0):58
  return {...x,key,mode:'rule',extractor:'actions',rank}
}
export function simulate(record,prior,items){
  return shortlist(record,0,[...items.map(x=>proposed(x,prior.raw)),...prior.raw])
}
