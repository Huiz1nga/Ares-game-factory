import {consequenceWitness} from '../consequence21/witness.mjs'
import {consequenceWitness as witness22} from '../consequence22/witness.mjs'
import {handlingWitness} from '../handling22/witness.mjs'
import {moves,rhythm,bind,lexicon} from './rules.mjs'
import {facts} from './facts.mjs'
import {linkedActions} from '../decision-links18/index.mjs'
import {candidates as comparisons} from '../evidence-turn19/index.mjs'
import {candidates as consequences} from '../consequence20/index.mjs'
import {candidates as routes} from '../route-bilingual19/index.mjs'
import {candidates as beats} from '../tempo-bilingual19/index.mjs'
import {candidates as reserves} from '../reserve-turn19/index.mjs'
import {pairedChoices} from '../decision-pairs17/index.mjs'
import {groundedChoices} from '../choice-actions16/index.mjs'
// One language can make an action more explicit, but is not an additional vote.
export function localized(record){
  const empty={play:[],touch:[]}
  const row=facts.get(record?.steamId)
  if(!row||row[0]!==bind(record))return empty
  const source='https://store.steampowered.com/app/'+record.steamId+'/?l=schinese'
  for(const [name,at,size,priority,strength,words] of row[2]){
    const active=Object.hasOwn(moves,name)
    const [key,cue,limit]=(active?moves:rhythm)[name]
    const [a,b]=key.split('.')
    const action=active?{engine:a,pattern:b}:{feel:a,tempo:b}
    const code='zh.'+name
    const item={...action,extractor:'localized',confidence:strength===2?'strong':'partial',rule:code,origin:'原作中文介绍',source,
      cues:[cue],reason:cue+'。'+limit,limit,rank:strength===2?50+priority:22+priority,
      witness:{words:words.map(i=>lexicon[i])},
      store:{appid:record.steamId,locale:'schinese',digest:row[1],evidence:[{code,at,size}]}}
    empty[active?'play':'touch'].push(item)
  }
  return empty
}

// Only a verified compact location can extend the source context. Never treat our
// proposed controls, omissions or UI labels as source material.
export function localizedWitness(record,i,v){
  if(/^(?:zh|en)\.consequence22\./.test(v?.rule))return witness22(record,i,v)
  if(/^en\.handling22\./.test(v?.rule))return handlingWitness(record,i,v)
  if(/^(?:zh|en)\.consequence21\./.test(v?.rule))return consequenceWitness(record,i,v)
  if((i!==0&&i!==2)||v?.extractor!=='localized'||!['schinese','english'].includes(v.store?.locale)||typeof v.rule!=='string')return []
  const lang=v.store.locale==='english'?'en':'zh'
  if(!v.rule.startsWith(lang+'.')||v.store.lang&&v.store.lang!==v.store.locale)return []
  const fromRole=(i===0?[[lang+'.consequence20.',consequences],[lang+'.move19.',routes],['zh.compare.',comparisons],['zh.reserve.',reserves],['zh.link.',linkedActions],['zh.pair.',pairedChoices],['zh.focus.',groundedChoices]]:[[lang+'.beat19.',beats]]).find(([prefix])=>v.rule.startsWith(prefix))
  if(lang==='en'&&!fromRole)return []
  const candidates=fromRole?fromRole[1](record):localized(record)[i===0?'play':'touch']
  const item=candidates.find(x=>x.rule===v.rule)
  if(!item||item.store.appid!==v.store.appid||item.store.digest!==v.store.digest||item.store.locale!==v.store.locale||
    item.source!==v.source||item.witness.relation!==v.witness?.relation||JSON.stringify(item.witness.words)!==JSON.stringify(v.witness?.words)||
    item.confidence!==v.confidence||item.engine!==v.engine||item.pattern!==v.pattern||
    item.feel!==v.feel||item.tempo!==v.tempo)return []
  if(fromRole?.[1]===consequences&&(['reason','origin','limit','rank'].some(k=>item[k]!==v[k])||
     JSON.stringify(v.cues)!==JSON.stringify(item.cues)||!Array.isArray(v.store.evidence)))return []
  const a=item.store.evidence[0],b=v.store.evidence?.[0]
  return b&&v.store.evidence.length===1&&b.at===a.at&&b.size===a.size&&b.code===a.code?item.witness.words:[]
}
