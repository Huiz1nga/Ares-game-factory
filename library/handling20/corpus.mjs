// 离线使用已有商店说明。名称、应用号、语言、全文摘要共同限定一份材料。
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../live-catalog.mjs'
import {matches} from '../semantics/extract.mjs'
import {inspect} from './extract.mjs'
import {contract} from './contract.mjs'
export const sha=x=>createHash('sha256').update(x,'utf8').digest('hex')
export function valid(s,appid,locale){
  return !!(s&&['english','schinese'].includes(locale)&&Number.isSafeInteger(appid)&&appid>0&&
    s.id===appid&&s.lang===locale&&typeof s.name==='string'&&s.name.trim()&&
    typeof s.summary==='string'&&typeof s.description==='string'&&(s.summary.trim()||s.description.trim())&&
    sha([s.name,s.summary,s.description].join('\n'))===s.digest)
}
function read(id,locale){
  try{return JSON.parse(readFileSync(new URL('../../.local/semantics/'+locale+'-'+id+'.json',import.meta.url),'utf8'))}
  catch(error){if(error.code==='ENOENT')return null;throw error}
}
export function verifySources(r,en,zh){
  const appid=r?.steamId
  if(!Number.isSafeInteger(appid)||appid<1||typeof r.title!=='string'||!Array.isArray(r.aliases)||
     typeof r.url!=='string'||!r.url.startsWith('https://')||
     (/^https:\/\/store\.steampowered\.com\//i.test(r.url)&&!r.url.startsWith('https://store.steampowered.com/app/'+appid+'/')))return []
  const direct=valid(en,appid,'english')&&matches(r,en)
  const result=[]
  function pack(s,nameCheck){return {locale:s.lang,hash:s.digest,nameCheck,text:s.summary+'\n'+s.description}}
  if(valid(zh,appid,'schinese')){
    if(matches(r,zh))result.push(pack(zh,'same'))
    else if(direct)result.push(pack(zh,'paired'))
  }
  if(direct)result.push(pack(en,'same'))
  return result
}
export function select(sources){
  const proposals=[],blocked=new Set()
  for(const source of sources){
    const {hits,denied}=inspect(source.text,source.locale)
    for(const code of denied)blocked.add(code)
    for(const hit of hits)proposals.push({hit,source})
  }
  // 任何一语明确否定相同关系就弃权。两种译文不能交叉拼出缺失的因果。
  // 仅靠对照语言认出的名称可供排除反证，不能用作候选的来源。
  const ok=proposals.filter(p=>p.source.nameCheck!=='paired'&&!blocked.has(p.hit.type))
  const distinct=new Set(ok.map(x=>x.hit.type))
  const direct=new Set(ok.filter(x=>contract(x.hit.type).direct).map(x=>x.hit.type))
  // 如有多个不兼容的直接动作，留给作者，不替他判断主要意图。
  const eligible=direct.size===1?ok.filter(x=>direct.has(x.hit.type)):distinct.size===1?ok:[]
  const first=eligible.slice().sort((a,b)=>Number(a.source.locale!=='schinese')-Number(b.source.locale!=='schinese')||
    a.hit.at-b.hit.at)[0]
  return {all:proposals,selected:first||null,blocked:proposals.length-ok.length,conflict:!!(ok.length&&!first)}
}
export function* inventory(){
  for(const r of records){
    const id=r.steamId
    if(!Number.isSafeInteger(id)||id<1)continue
    const en=read(id,'english'),zh=read(id,'schinese')
    yield {record:r,raw:[!!en,!!zh],sources:verifySources(r,en,zh)}
  }
}
