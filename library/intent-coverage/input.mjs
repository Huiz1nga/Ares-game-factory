// Project-local reads only. No use of evaluation samples, saved feedback or the network.
import {readFileSync, existsSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
export const digest=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex')
export const read=path=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n')
export const json=path=>JSON.parse(read(path))
export const protocol=json('protocol.json')
export function publish(file,data,save=false){
  const body=(typeof data==='string'?data:JSON.stringify(data,null,2))+'\n'
  if(save)writeFileSync(new URL(file,import.meta.url),body,{flag:'wx'})
  else if(read(file)!==body)throw Error('Mismatch with frozen '+file+'. Keep prior results unchanged.')
}
export async function* source(){
  const {records}=await import('../live-catalog.mjs')
  const {byId}=await import('../../fusion/weave/catalog.mjs')
  const {matches}=await import('../semantics/extract.mjs')
  if(new Set(records.map(r=>r.id)).size!==protocol.scope||byId.size!==protocol.scope)throw Error('Catalog changed')
  for(const r of records){
    let a=null
    if(Number.isSafeInteger(r.steamId)){
      const path='../../.local/semantics/english-'+r.steamId+'.json'
      if(existsSync(new URL(path,import.meta.url))){
        const entry=json(path)
        if(entry.lang==='english'&&matches(r,entry)&&entry.digest===digest([entry.name,entry.summary,entry.description].join('\n')))a=entry
      }
    }
    const offers=byId.get(r.id).available[0]
    const head=offers[0]
    const offer=v=>v?{engine:v.engine,pattern:v.pattern,decision:v.proof.decision,confidence:v.confidence}:null
    yield {
      id:r.id,source:r.url,app:a?.id??null,article:a?.digest??null,
      inputs:{genre:r.genre||'',play:(r.play||[]).join('、'),summary:r.summary||'',brief:a?.summary||'',body:a?.description||''},
      first:offer(head),alternative:offers.slice(1).map(offer)
    }
  }
}
