// 仅离线核验。R17 看过的线索和同一应用的两种语言都不会进入独立组。
import {readFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {read,scan as previousSignal,sha} from '../grounded-roles17/scan.mjs'
const reviewed=new Set(JSON.parse(readFileSync(new URL('../grounded-roles17/candidates.json',import.meta.url),'utf8')).rows.map(r=>r.id))
export const groupId=appid=>parseInt(sha('zc-18-gesture-v1/'+appid).slice(0,8),16)%5<2?'independent':'development'
export const pass=list=>list.some(v=>v.proof?.decision==='pass')
export const status=r=>{
  const [a,b,c]=byId.get(r.id).available
  return {c:pass(c)?'supported':c.length?'weak':'empty',onlyC:pass(a)&&pass(b)&&!pass(c)}
}
export function* inventory(scope='all'){
  for(const record of records){
    let group=groupId(record.steamId)
    if(scope==='development'&&group!=='development'&&!reviewed.has(record.id))continue
    const sources=['schinese','english'].map(l=>read(record,l)).filter(Boolean)
    if(reviewed.has(record.id)||sources.some(s=>previousSignal(s.value).length))group='previous'
    if(scope!=='all'&&group!==scope)continue
    yield {record,sources,group,...status(record)}
  }
}
export {sha}
