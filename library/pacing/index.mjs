import {table} from './facts.mjs'
import {encyclopedia} from './chinese.mjs'
import {nameKey,render} from './rules.mjs'

// 可离线同步调用。名称只在命中商品号后核对身份，不参与语义分类和排序。
export function pacingFor(record){
  if(!record||typeof record!=='object')return []
  const appid=record.steamId
  const row=Number.isSafeInteger(appid)&&appid>0?table.get(appid):null
  const en=[]
  if(row){
    const [fingerprint,digest,hits]=row
    const names=[record.en,record.title,...(Array.isArray(record.aliases)?record.aliases:[])]
    if(names.some(n=>nameKey(n)===fingerprint)){
      for(const [code,at,size] of hits)en.push({code,store:{appid,digest,evidence:[{code,at,size}]}})
    }
  }
  return render(record,encyclopedia(record),en)
}
