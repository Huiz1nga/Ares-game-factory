// 只读本轮指定的两种既有公开说明。上游名称比对不参与下游动作识别。
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../live-catalog.mjs'
import {file} from '../semantics/source.mjs'
import {matches} from '../semantics/extract.mjs'

export const digest=s=>createHash('sha256').update(s,'utf8').digest('hex')
export const count=records.length
export const split=id=>parseInt(digest('zc-beat19-1/'+id).slice(0,8),16)%4===0?'review':'develop'

function load(id,locale){
  try{return JSON.parse(readFileSync(file(id,locale),'utf8'))}
  catch(e){if(e.code==='ENOENT')return null;throw e}
}
export function valid(s,id,locale){
  return Number.isSafeInteger(id)&&id>0&&s?.id===id&&s.lang===locale&&
    (locale==='english'||locale==='schinese')&&typeof s.name==='string'&&!!s.name.trim()&&
    typeof s.summary==='string'&&typeof s.description==='string'&&!!(s.summary.trim()||s.description.trim())&&
    digest([s.name,s.summary,s.description].join('\n'))===s.digest
}
export function verifySources(record,en,zh){
  const app=record?.steamId,out=[]
  if(!Number.isSafeInteger(app)||app<=0||typeof record.url!=='string'||!record.url.startsWith('https://'))return out
  if(/^https:\/\/store\.steampowered\.com\//i.test(record.url)&&
     !record.url.startsWith('https://store.steampowered.com/app/'+app+'/'))return out
  const direct=valid(en,app,'english')&&matches(record,en)
  const pack=(s,nameCheck)=>({locale:s.lang,digest:s.digest,nameCheck,text:s.summary+'\n'+s.description})
  if(direct)out.push(pack(en,'direct'))
  if(valid(zh,app,'schinese')){
    if(matches(record,zh))out.push(pack(zh,'direct'))
    else if(direct)out.push(pack(zh,'same-app-english'))
  }
  return out
}
export function* corpus(group='all'){
  for(const record of records){
    const id=record.steamId
    if(!Number.isSafeInteger(id)||id<=0)continue
    const fold=split(id)
    if(group!=='all'&&fold!==group)continue
    const en=load(id,'english'),zh=load(id,'schinese')
    yield {record,fold,raw:{english:!!en,schinese:!!zh},sources:verifySources(record,en,zh)}
  }
}
