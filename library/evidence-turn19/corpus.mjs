// 离线读取本地正式商店快照。只允许本产品的简体中文正文参与提取。
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../live-catalog.mjs'
import {matches} from '../semantics/extract.mjs'
import {file} from '../semantics/source.mjs'
export const digest=s=>createHash('sha256').update(s,'utf8').digest('hex')
export function valid(snapshot,id,lang){
  if(!Number.isSafeInteger(id)||id<=0||!['schinese','english'].includes(lang)||snapshot?.id!==id||
    snapshot.lang!==lang||typeof snapshot.name!=='string'||!snapshot.name.trim()||
    typeof snapshot.summary!=='string'||typeof snapshot.description!=='string'||
    !(snapshot.summary.trim()||snapshot.description.trim()))return false
  return digest([snapshot.name,snapshot.summary,snapshot.description].join('\n'))===snapshot.digest
}
function snapshot(id,lang){
  const path=file(id,lang)
  if(!existsSync(path))return null
  const obj=JSON.parse(readFileSync(path,'utf8'))
  return valid(obj,id,lang)?obj:null
}
export function identify(r,z,e=null){
  if(!valid(z,r?.steamId,'schinese'))return null
  if(matches(r,z))return 'schinese'
  return valid(e,r.steamId,'english')&&matches(r,e)?'same-app-english':null
}
export function* corpus(group='all'){
  for(const r of records){
    const id=r.steamId
    if(!Number.isSafeInteger(id)||id<=0)continue
    const split=parseInt(digest('zc.turn.relation.19/'+id).slice(0,8),16)%4===0?'independent':'development'
    if(group!=='all'&&split!==group)continue
    const z=snapshot(id,'schinese')
    if(!z)continue
    const e=matches(r,z)?null:snapshot(id,'english')
    const identity=identify(r,z,e)
    if(!identity)continue
    yield {record:r,identity,split,digest:z.digest,text:z.summary+'\n'+z.description}
  }
}
export const count=records.length
