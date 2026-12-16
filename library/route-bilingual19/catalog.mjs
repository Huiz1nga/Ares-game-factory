// Offline verification only. Never let a translated name license an English action.
import {readFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {matches} from '../semantics/extract.mjs'
import {stamp} from '../actions/binding.mjs'
import {valid,sha} from '../reserve-turn19/catalog.mjs'
export {valid,sha}

function read(id,locale){
  try{return JSON.parse(readFileSync(new URL('../../.local/semantics/'+locale+'-'+id+'.json',import.meta.url),'utf8'))}
  catch(e){if(e.code==='ENOENT')return null;if(e instanceof SyntaxError)return {};throw e}
}
export function verify(r,locale,doc,en=null){
  if(!['english','schinese'].includes(locale)||!valid(doc,r.steamId,locale))return null
  const bridge=!matches(r,doc)
  if(bridge&&(locale!=='schinese'||!valid(en,r.steamId,'english')||!matches(r,en)))return null
  return {locale,digest:doc.digest,bridge:bridge?en.digest:null,text:doc.summary+'\n'+doc.description,split:doc.summary.length}
}
export function catalog(){
  const base=()=>({missing:0,invalid:0,wrongName:0,verified:0,bridge:0})
  const stats={total:records.length,noApp:0,english:base(),schinese:base(),neither:0,both:0}
  const rows=[]
  for(const r of records){
    const id=r.steamId
    if(!Number.isSafeInteger(id)||id<=0){stats.noApp++;continue}
    const en=read(id,'english')
    const docs=[]
    for(const locale of ['schinese','english']){
      const doc=locale==='schinese'?read(id,locale):en,out=stats[locale]
      if(!doc){out.missing++;continue}
      if(!valid(doc,id,locale)){out.invalid++;continue}
      const source=verify(r,locale,doc,en)
      if(!source){out.wrongName++;continue}
      if(source.bridge)out.bridge++
      out.verified++
      docs.push(source)
    }
    if(docs.length===2)stats.both++
    if(!docs.length){stats.neither++;continue}
    rows.push({r,stamp:stamp(r),docs})
  }
  return {stats,rows}
}
