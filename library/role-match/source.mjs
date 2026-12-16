// Build-time reads only. Missing snapshots are never fetched.
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {matches} from '../semantics/extract.mjs'
export const sha=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex')
export const read=name=>readFileSync(new URL(name,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')
export function verified(r,p,lang){
  return ['english','schinese'].includes(lang)&&Number.isSafeInteger(r?.steamId)&&r.steamId>0&&p?.lang===lang&&
    [p.name,p.summary,p.description].every(v=>typeof v==='string')&&!!(p.summary||p.description)&&
    matches(r,p)&&sha([p.name,p.summary,p.description].join('\n'))===p.digest
}
export function get(r,lang){
 if(!Number.isSafeInteger(r?.steamId)||r.steamId<=0||!['english','schinese'].includes(lang))return
 const path='../../.local/semantics/'+lang+'-'+r.steamId+'.json'
 if(!existsSync(new URL(path,import.meta.url)))return
 const item=JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
 return verified(r,item,lang)?item:null
}
