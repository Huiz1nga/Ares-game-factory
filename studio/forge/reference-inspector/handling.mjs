// An optional, scene-specific way to TRY the third source. It never contributes
// to automatic coverage. Replaying and accepting are two separate gestures.
import {raw} from '../../../library/role-match/stage.mjs'
import {candidates,supportsScene} from '../../../library/tempo-bilingual19/index.mjs'
import {candidates as controls,comparisonFor,witnessFor} from '../../../library/handling20/index.mjs'
import {landingChoice} from '../../../library/handling20/author.mjs'
import {localizedWitness} from '../../../library/store-zh/index.mjs'
import {shortlist} from '../../../fusion/weave/evidence.mjs'
import {plan,compact,labels} from '../all.mjs'
import {comparable} from '../compare.mjs'

// A suggestion can advance only to a custom choice. It never unlocks C.
function offerChoice(p,options){
  for(const choice of options){
    const saved=compact(p),picks=saved.options.picks?.slice()||[null,null,null]
    picks[2]='~'+choice.feel+'.'+choice.tempo
    const draft=plan(p.ids,{...saved.options,picks})
    if(!draft.config||draft.selections[2].mode!=='custom'||!comparable(p.config,draft.config,2))continue
    if(draft.config.feel!==choice.feel||(draft.config.tempo||'steady')!==choice.tempo)continue
    return {found:true,config:draft.config,recipe:compact(draft),title:'试 '+labels[choice.feel]+(choice.label?' · '+choice.label:'')}
  }
}
function authorTrial(p,r,create){
  const [v]=controls(r,p.config)
  if(v&&witnessFor(r,2,v,p.config).length){
    const pair=comparisonFor(r,p.config)
    const alt=pair&&offerChoice(p,pair.choices)
    if(alt&&witnessFor(r,2,v,alt.config).length)return {...alt,rule:v.rule,source:v.source,
      info:'作者试选 · 原作没有规定本局参数',why:v.cues[0]+'。'+pair.question+' '+pair.limit}
  }
  if(!p.tentative?.includes(2)||p.config.engine!=='jump')return
  const exp=landingChoice(create,p.config)
  if(!exp)return
  const alt=offerChoice(p,exp.options)
  if(alt)return {...alt,rule:'author-landing',info:'作者试选 · 仅用本局实测',
    why:exp.question+' 同一时刻按下，平顺档可以连跳，灵敏档需再晚一点。'+exp.limit,
    localExperiment:exp.trials[1]}
}
export function guidedTouch(p,create){
  if(p?.status!=='ready'||!p.config||p.tentative?.includes(0))return
  const row=p.rows[2],r=raw(row)
  if(!r||r.title!==row.title)return
  const incoming=candidates(r).filter(x=>supportsScene(x,p.config)&&localizedWitness(r,2,x).length)
    .map(x=>({...x,mode:'rule',key:x.feel+'.'+x.tempo}))
  const offer=shortlist(r,2,incoming)[0]
  if(!offer)return authorTrial(p,r,create)
  const saved=compact(p)
  const picks=saved.options.picks?.slice()||[null,null,null]
  picks[2]='~'+offer.key
  const preview=plan(p.ids,{...saved.options,picks})
  if(!preview.config||preview.selections[2].mode!=='custom'||!supportsScene(offer,preview.config))return
  const found=comparable(p.config,preview.config,2)
  const title='试 '+labels[offer.feel]+' · '+offer.cues[0]
  return {title,found,config:preview.config,recipe:compact(preview),rule:offer.rule,source:offer.source,
    why:'从'+offer.origin+'提炼的方向是'+offer.cues[0]+'。'+offer.limit,
    info:offer.proof.decision==='pass'?'操作有依据 · 数值由造场设定':'作者试选 · 需要你判断是否合适'}
}
