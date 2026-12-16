import {stamp} from '../actions/binding.mjs'
import {spans} from './spans.mjs'
import {mappings} from './mapping.mjs'

// Browser path. No product prose, file or network access. Return a fresh object
// for every call. Candidate rank mirrors linkedActions, never a pass decision.
export function candidates(record){
  if(!Number.isSafeInteger(record?.steamId)||record.steamId<=0)return []
  const pack=spans.get(stamp(record))
  if(!pack||pack[0]!==record.steamId)return []
  return pack[2].map(({type,at,size,words})=>{
    const [key,cue,effect,limit]=mappings[type]
    const [engine,pattern]=key.split('.'),rule='zh.reserve.'+type
    return {engine,pattern,extractor:'localized',confidence:'strong',rank:89,origin:'原作中文介绍',
      source:'https://store.steampowered.com/app/'+record.steamId+'/?l=schinese',cues:[cue],rule,limit,
      reason:cue+'。这局改为'+effect+'。',witness:{relation:type,words:[...words]},
      store:{appid:record.steamId,locale:'schinese',digest:pack[1],evidence:[{code:rule,at,size}]}}
  })
}
