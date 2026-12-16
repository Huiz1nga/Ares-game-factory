// 只读现有离线快照。构建阶段同时核验目录号、商品身份和内容摘要。
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {matches} from '../semantics/extract.mjs'
import {fromStore} from './english.mjs'
import {fromRecord} from './chinese.mjs'
import {nameFingerprint,rules} from './rules.mjs'

const hash=text=>createHash('sha256').update(text).digest('hex')
export function verify(record,item){
  if(!item||!Number.isSafeInteger(record?.steamId)||record.steamId<=0||item.lang!=='english'||
    ![item.name,item.summary,item.description,item.digest].every(v=>typeof v==='string')||
    !matches(record,item)||!(item.summary||item.description))return false
  return item.digest===hash([item.name,item.summary,item.description].join('\n'))
}
export async function loadItem(id){
  if(!Number.isSafeInteger(id)||id<=0)return null
  const url=new URL('../../.local/semantics/english-'+id+'.json',import.meta.url)
  try{return JSON.parse(await readFile(url,'utf8'))}catch(e){if(e.code==='ENOENT')return null;throw e}
}
export async function build(){
  const stats={total:records.length,products:0,missing:0,rejected:0,identity:0,zh:0,en:0,both:0,any:0,strong:0,partialOnly:0,sourceCounts:{}}
  const rows=[]
  for(const record of records){
    const zh=fromRecord(record)
    let en=[]
    if(record.steamId>0&&Number.isSafeInteger(record.steamId)){
      stats.products++
      const item=await loadItem(record.steamId)
      if(!item)stats.missing++
      else if(!verify(record,item))stats.rejected++
      else{
        stats.identity++
        en=fromStore(item)
        if(en.length)rows.push([item.id,[nameFingerprint(item.name),item.digest,en.map(x=>[x.code,x.at,x.size])]])
      }
    }
    if(zh.length)stats.zh++
    if(en.length)stats.en++
    if(zh.length&&en.length)stats.both++
    const hits=zh.concat(en)
    if(hits.length){
      stats.any++
      if(hits.some(({code})=>rules[code].confidence==='strong'))stats.strong++
      else stats.partialOnly++
    }
    for(const [source,list] of [['zh',zh],['en',en]])for(const {code} of list){
      assert.ok(rules[code])
      const n=stats.sourceCounts[code]??={zh:0,en:0}
      n[source]++
    }
  }
  rows.sort((a,b)=>a[0]-b[0])
  const table='// 由 build.mjs 生成。商品号、核名指纹、内容摘要、操作码和 UTF-16 区间。\nexport const facts=new Map([\n'+rows.map(row=>JSON.stringify(row)).join(',\n')+'\n])\n'
  stats.tableSha256=hash(table)
  return {stats,table}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {stats,table}=await build()
  console.log(stats)
  const file=new URL('./facts.mjs',import.meta.url),counts=new URL('./coverage.json',import.meta.url)
  if(process.argv.includes('--record')){
    assert.ok(stats.identity>0,'无本地已核名样本，保留原索引')
    await writeFile(file,table)
    await writeFile(counts,JSON.stringify(stats,null,2)+'\n')
  }else{
    assert.equal(hash((await readFile(file,'utf8')).replace(/\r\n/g,'\n')),stats.tableSha256)
    assert.deepEqual(JSON.parse(await readFile(counts,'utf8')),stats)
  }
}
