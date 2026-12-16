// Node only. Read the already downloaded source snapshots; this file never fetches.
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../live-catalog.mjs'
import {matches} from '../semantics/extract.mjs'
import {stamp} from '../actions/binding.mjs'
export const sha=text=>createHash('sha256').update(text).digest('hex')
export function valid(data,id,lang){
  return Number.isSafeInteger(id)&&id>0&&data?.id===id&&data.lang===lang&&
    typeof data.name==='string'&&!!data.name.trim()&&typeof data.summary==='string'&&typeof data.description==='string'&&
    !!(data.summary.trim()||data.description.trim())&&data.digest===sha([data.name,data.summary,data.description].join('\n'))
}
export function identity(record,zh,en){
  if(!valid(zh,record.steamId,'schinese'))return null
  if(matches(record,zh))return 'schinese'
  return valid(en,record.steamId,'english')&&matches(record,en)?'english':null
}
function read(id,lang){
  const path=new URL('../../.local/semantics/'+lang+'-'+id+'.json',import.meta.url)
  try{return JSON.parse(readFileSync(path,'utf8'))}
  catch(e){if(e.code==='ENOENT')return null;if(e instanceof SyntaxError)return {};throw e}
}
export function catalog(){
  const stats={records:records.length,noSteam:0,missing:0,invalid:0,unmatched:0,byChineseName:0,byEnglishBridge:0}
  const rows=[]
  for(const r of records){
    const id=r.steamId
    if(!Number.isSafeInteger(id)||id<=0){stats.noSteam++;continue}
    const zh=read(id,'schinese')
    if(!zh){stats.missing++;continue}
    if(!valid(zh,id,'schinese')){stats.invalid++;continue}
    const en=matches(r,zh)?null:read(id,'english')
    const mode=identity(r,zh,en)
    if(!mode){stats.unmatched++;continue}
    stats[mode==='schinese'?'byChineseName':'byEnglishBridge']++
    rows.push({r,mode,digest:zh.digest,bridge:en?.digest??null,stamp:stamp(r),
      text:zh.summary+'\n'+zh.description,boundary:zh.summary.length})
  }
  return {rows,stats}
}
