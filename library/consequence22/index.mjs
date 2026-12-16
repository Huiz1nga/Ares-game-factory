import {stamp} from '../actions/binding.mjs'
import {relations,menuKey} from './relations.mjs'
import {spans} from './spans.mjs'

// Read-only browser path for A, routes and timing. "strong" describes the documented relation only.
// No proof, decision scope, automatic selection, or role reassignment here.
export function reviewCandidates(record){
  const id=record?.steamId
  if(!Number.isSafeInteger(id)||id<=0||record.url!=='https://store.steampowered.com/app/'+id+'/'||
     typeof record.id!=='string'||typeof record.title!=='string'||!Array.isArray(record.play)||
     !Array.isArray(record.aliases))return []
  const entry=spans.get(stamp(record))
  if(!entry||entry[0]!==id)return []
  return entry[1].map(({type,locale,digest,at,size,words})=>{
    const en=locale==='english',rule=(en?'en':'zh')+'.consequence22.'+type
    const [key,cue,action,limit]=relations[type]
    const [engine,pattern]=key.split('.')
    return {
      engine,pattern,extractor:'localized',confidence:'strong',
      origin:en?'原作英文介绍':'原作中文介绍',source:record.url+'?l='+locale,
      rule,cues:[cue],reason:cue+'。这局改为'+action+'。',limit,
      witness:{relation:type,words:[...words]},
      store:{appid:id,locale,digest,evidence:[{code:rule,at,size}]}
    }
  })
}

// Default import stays narrow until the author view can describe a new
// expedition.sweep predicate. Keep both source claims available for review.
export function candidates(record){
  return reviewCandidates(record).filter(v=>menuKey(v.engine+'.'+v.pattern))
}
