import {stamp} from '../actions/binding.mjs'
import {spans} from './spans.mjs'
import {relations} from './relations.mjs'

// Read-only browser path. The envelope matches linkedActions. An inherited
// constant here is not an eligibility decision or a bilingual bonus.
export function candidates(record){
  if(!Number.isSafeInteger(record?.steamId)||record.steamId<=0)return []
  const pack=spans.get(stamp(record))
  if(!pack||pack[0]!==record.steamId)return []
  return pack[1].map(({type,locale,at,size,words,digest})=>{
    const [key,cue,effect,limit]=relations[type]
    const [engine,pattern]=key.split('.')
    const en=locale==='english',rule=(en?'en':'zh')+'.move19.'+type
    return {
      engine,pattern,extractor:'localized',confidence:'strong',rank:89,
      origin:en?'原作英文介绍':'原作中文介绍',
      source:'https://store.steampowered.com/app/'+record.steamId+'/?l='+locale,
      cues:[cue],rule,limit,reason:cue+'。这局改为'+effect+'。',
      witness:{relation:type,words:[...words]},
      store:{appid:record.steamId,locale,digest,evidence:[{code:rule,at,size}]}
    }
  })
}
