// 本地构建。沿用 semantics/source.mjs 的目录、版本摘要和 UTF-16 坐标。
// 不调用带下载入口的模块，不保存摘录或完整正文，校验不同步时禁止覆盖。
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {matches} from '../semantics/extract.mjs'
import {facts} from '../semantics/facts.mjs'
import {storeSpans} from './english.mjs'
import {nameKey,rules} from './rules.mjs'

const file=path=>new URL(path,import.meta.url)
const hash=value=>createHash('sha256').update(value).digest('hex')
export function verify(r,meta){
  if(!Number.isSafeInteger(r?.steamId)||r.steamId<=0||!meta||meta.lang!=='english'||
     ![meta.name,meta.summary,meta.description,meta.digest].every(x=>typeof x==='string')||
     !(meta.summary||meta.description)||!matches(r,meta))return false
  if(hash([meta.name,meta.summary,meta.description].join('\n'))!==meta.digest)return false
  const version=facts.get(r.steamId)
  return !version||meta.digest===version.hash
}
export async function item(r){
  if(!Number.isSafeInteger(r?.steamId)||r.steamId<=0)return null
  try{return JSON.parse(await readFile(file('../../.local/semantics/english-'+r.steamId+'.json'),'utf8'))}
  catch(e){if(e.code==='ENOENT')return null;throw e}
}
export async function build(){
  const stats={total:0,absent:0,rejected:0,identity:0,versionCheck:0,mapped:0,hits:{}}
  const rows=[]
  for(const r of records){
    if(!Number.isSafeInteger(r.steamId)||r.steamId<=0)continue
    stats.total++
    const meta=await item(r)
    if(!meta){stats.absent++;continue}
    if(!verify(r,meta)){stats.rejected++;continue}
    stats.identity++
    if(facts.has(r.steamId))stats.versionCheck++
    const spans=storeSpans(meta)
    if(!spans.length)continue
    stats.mapped++
    const data=spans.map(({code,at,size})=>{
      assert.ok(Object.hasOwn(rules,code)&&size>0&&at>=0&&at+size<=meta.summary.length+meta.description.length+1)
      stats.hits[code]=(stats.hits[code]||0)+1
      return [code,at,size]
    })
    rows.push([r.steamId,[nameKey(meta.name),meta.digest,data]])
  }
  const expected=JSON.parse(await readFile(file('../semantics/validation.json'),'utf8'))
  for(const k of ['total','absent','rejected','identity'])assert.equal(stats[k],expected[k],'来源变动，需重新复核 '+k)
  assert.equal(stats.versionCheck,expected.matched)
  assert.equal(new Set(rows.map(x=>x[0])).size,stats.mapped)
  rows.sort((a,b)=>a[0]-b[0])
  const source='// 由 build.mjs 本地生成。仅存商品号、核名指纹、摘要及操作证据坐标。\nexport const table=new Map([\n'+
    rows.map(x=>JSON.stringify(x)).join(',\n')+'\n])\n'
  return {source,stats:{...stats,bytes:Buffer.byteLength(source),sha256:hash(source)}}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {source,stats}=await build()
  if(process.argv.includes('--record')){
    await writeFile(file('./facts.mjs'),source)
    await writeFile(file('./coverage.json'),JSON.stringify(stats,null,2)+'\n')
  }else{
    assert.deepEqual(stats,JSON.parse(await readFile(file('./coverage.json'),'utf8')))
    assert.equal(hash((await readFile(file('./facts.mjs'),'utf8')).replaceAll('\r','')),stats.sha256)
  }
  console.log(stats)
}
