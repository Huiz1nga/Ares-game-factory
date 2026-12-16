import {extract,contradicted} from './extract.mjs'
import {describe} from './contract.mjs'

// Same product, at most one proposal. Eligibility, scores and previous choices are not inputs.
// A direct timing constraint is preferred to a translation of a partial analogy.
// Within a tier, keep the first explicit Chinese relation, then the first English one.
export function resolve(sources){
  const all=[]
  for(const source of sources){
    const hits=extract(source.text,source.locale)
    for(const hit of hits)all.push({source,hit})
  }
  const suppressed=new Set(all.filter(({hit})=>
    sources.some(s=>contradicted(s.text,s.locale,hit.type))).map(({hit})=>hit.type))
  const retained=all.filter(({hit})=>!suppressed.has(hit.type))
  for(const strength of ['strong','partial']){
    for(const lang of ['schinese','english']){
      const selected=retained.filter(({source,hit})=>source.locale===lang&&
        describe(hit.type).confidence===strength).sort((a,b)=>a.hit.at-b.hit.at)[0]
      if(selected)return {all,suppressed,selected}
    }
  }
  return {all,suppressed,selected:null}
}
