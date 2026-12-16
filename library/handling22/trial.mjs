import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import * as baseline from '../../fusion/weave/catalog.mjs'
import {shortlist as originalShortlist} from '../../fusion/weave/evidence.mjs'
import {candidates,fitsHandling} from './index.mjs'

const catalog=new URL('../../fusion/weave/catalog.mjs',import.meta.url).href
const evidence=new URL('../../fusion/weave/evidence.mjs',import.meta.url).href
const origin=new URL('../store-zh/index.mjs',import.meta.url).href
const bridge=new URL('./trial-link.mjs',import.meta.url).href
const suffix='?isolated-handling22'
const measured=xs=>xs.some(x=>x.proof?.decision==='pass')
const hash=url=>createHash('sha256').update(readFileSync(new URL(url))).digest('hex')
async function load(){
  const hooks=registerHooks({
    resolve(specifier,context,next){
      const result=next(specifier,context)
      if([catalog+suffix,evidence+suffix].includes(context.parentURL)){
        if(result.url===origin)return {...result,url:bridge}
        if(result.url===evidence)return {...result,url:evidence+suffix}
      }
      return result
    }
  })
  try{return await import(catalog+suffix)}
  finally{hooks.deregister()}
}
export async function trial(){
  const after=await load()
  const proposed=[],stats={catalog:records.length,missingBefore:0,onlyCBefore:0,missingAfter:0,onlyCAfter:0,
    isolatedPass:0,isolatedGain:0,rawPass:0,changed:0,offTarget:0,lost:0}
  for(const r of records){
    const old=baseline.byId.get(r.id).available,now=after.byId.get(r.id).available
    const missing=!measured(old[2]),still=!measured(now[2]),ab=measured(old[0])&&measured(old[1])
    stats.missingBefore+=+missing;stats.onlyCBefore+=+(missing&&ab)
    stats.missingAfter+=+still;stats.onlyCAfter+=+(still&&ab)
    stats.isolatedGain+=+(missing&&!still)
    stats.lost+=+(!missing&&still)
    assert.deepEqual(now.slice(0,2),old.slice(0,2),'A 或 B 差异')
    const [v]=candidates(r)
    const changed=JSON.stringify(old[2])!==JSON.stringify(now[2])
    stats.changed+=+changed
    if(!v){stats.offTarget+=+changed;continue}
    const first=old[0][0],match=fitsHandling(v,first)
    const raw=originalShortlist(r,2,[{...v,key:baseline.code(v,2),mode:'rule'}])[0]
    const chosen=now[2].find(x=>x.rule===v.rule)
    const passed=chosen?.proof?.decision==='pass'
    stats.isolatedPass+=+passed;stats.rawPass+=+(raw?.proof?.decision==='pass')
    proposed.push({id:r.id,product:r.title,source:v.source,scene:first.engine+'.'+first.pattern,match,
      before:old[2].map(x=>({key:x.key,status:x.proof.decision,issue:x.proof.issue})),raw:raw?.proof,
      isolated:chosen?.proof,key:chosen?.key,chosenFirst:now[2][0]===chosen,priorGap:missing,ab})
  }
  assert.equal(stats.offTarget,0)
  assert.equal(stats.lost,0)
  return {stats,proposed,host:{catalog:hash(catalog),evidence:hash(evidence),original:hash(origin)}}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(await trial(),null,2))
