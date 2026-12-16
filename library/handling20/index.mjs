import {stamp} from '../actions/binding.mjs'
import {spans} from './spans.mjs'
import {contract} from './contract.mjs'

function fits(scene,config){
  return !!config&&!config.challenge&&!config.composition&&scene===config.engine+'.'+config.pattern
}
function pack(r){
  if(!r||!Number.isSafeInteger(r.steamId)||r.steamId<=0||typeof r.id!=='string'||typeof r.title!=='string'||
    !Array.isArray(r.aliases)||!Array.isArray(r.play)||typeof r.url!=='string')return null
  const row=spans.get(stamp(r))
  if(!row)return null
  const [appid,locale,digest,type,at,size,words,originalUrl]=row
  const link='https://store.steampowered.com/app/'+appid+'/'
  if(r.steamId!==appid||r.url!==(originalUrl||link)||!['english','schinese'].includes(locale)||
    !/^[0-9a-f]{64}$/.test(digest)||!Number.isSafeInteger(at)||at<0||!Number.isSafeInteger(size)||size<1||
    !Array.isArray(words)||words.length<3||words.some(w=>!w||typeof w!=='string'))return null
  const c=contract(type)
  if(!c)return null
  const zh=locale==='schinese',rule=(zh?'zh':'en')+'.control20.'+type+'.'+digest.slice(0,12)
  const option={feel:c.feel,tempo:c.tempo,extractor:'localized',confidence:c.direct?'strong':'partial',
    rank:0,cues:[c.cue],reason:c.cue+'。本局可试'+c.trial+'。',limit:c.limit,rule,
    origin:zh?'原作中文介绍':'原作英文介绍',source:link+'?l='+locale,
    witness:{relation:type,words:[...words]},store:{appid,locale,digest,evidence:[{code:rule,at,size}]}}
  return {option,c}
}
// 仅供 C 槽对照。省略 config 时枚举材料，不表示可挪用到当前玩法。
export function candidates(record,config){
  const p=pack(record)
  return p&&(config===undefined||fits(p.c.scene,config))?[p.option]:[]
}
// 同时比对产品、来源、指纹、位置、原词和承诺。仍须经宿主资格审核。
export function witnessFor(record,slot,v,config){
  if(slot!==2||!v||!config||v.engine!==undefined||v.pattern!==undefined||v.mode==='dossier')return []
  const [c]=candidates(record,config)
  if(!c||['feel','tempo','rule','confidence','extractor','source','origin','limit','reason','rank'].some(k=>c[k]!==v[k])||
    ['appid','locale','digest'].some(k=>c.store[k]!==v.store?.[k])||
    v.store.lang!==undefined&&v.store.lang!==c.store.locale||v.witness?.relation!==c.witness.relation||
    !Array.isArray(v.store.evidence)||v.store.evidence.length!==1||
    ['at','size','code'].some(k=>v.store.evidence[0]?.[k]!==c.store.evidence[0][k]))return []
  for(const [a,b] of [[c.witness.words,v.witness.words],[c.cues,v.cues]]){
    if(!Array.isArray(b)||a.length!==b.length||a.some((word,i)=>word!==b[i]))return []
  }
  return c.witness.words
}
// 仅提供两个作者可选的对照，不修改原局、字段或原排序。
export function comparisonFor(record,config){
  const p=pack(record)
  if(!p||!fits(p.c.scene,config))return null
  const {c,option}=p
  const choices=[c.feel,c.other].map(feel=>({feel,tempo:c.tempo}))
  const labels={flow:'平顺',snap:'灵敏',weight:'偏重'}
  return {scene:c.scene,relation:option.witness.relation,choices,question:c.trial+'。想试'+labels[c.feel]+'还是'+labels[c.other]+'？',
    limit:c.limit,needsConfirmation:true,source:option.source}
}
