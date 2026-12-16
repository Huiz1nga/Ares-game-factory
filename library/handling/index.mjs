import {facts} from './facts.mjs'
import {fromRecord} from './chinese.mjs'
import {rules,nameFingerprint,candidate} from './rules.mjs'

// 同步前端入口。离线快照只在构建时读取，调用不向外请求信息。
export function handlingFor(record){
  if(!record||typeof record!=='object')return []
  const zh=fromRecord(record)
  const hits=zh.map(({code})=>({code}))
  const appid=record.steamId
  const stored=Number.isSafeInteger(appid)&&appid>0?facts.get(appid):undefined
  if(stored){
    const [fingerprint,digest,spans]=stored
    const names=[record.en,record.title,...(Array.isArray(record.aliases)?record.aliases:[])]
    if(names.some(s=>nameFingerprint(s)===fingerprint)){
      for(const [code,at,size] of spans)hits.push({code,store:{appid,digest,evidence:[{code,at,size}]}})
    }
  }
  hits.sort((a,b)=>rules[a.code].index-rules[b.code].index)
  const out=[],seen=new Set()
  for(const {code,store} of hits){
    const item=candidate(code,store)
    const control=item.feel+'.'+item.tempo
    if(seen.has(control))continue
    out.push(item)
    seen.add(control)
  }
  return out
}
