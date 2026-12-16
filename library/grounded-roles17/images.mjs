// 单次核对公开商品缩略图。无需登录，不跟随跳转，不保存图片。
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import {records} from '../live-catalog.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {checkMeta} from '../photometry/build.mjs'
import {digest,directory} from '../photometry/source.mjs'
import {measure} from '../photometry/measure.mjs'
import assert from 'node:assert/strict'

const json=path=>JSON.parse(readFileSync(path,'utf8'))
const local=path=>new URL(path,import.meta.url)
const ledger=json(local('../photometry/manifest.json'))
const apple=[
  "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/7e/ce/71/7ece7183-3e92-07e2-78be-549061dee5ba/1_U68f1_U5f69_U76db_U5178-_U89c6_U542c_U76db_U5bb4.jpg/313x141bb-60.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/51/12/31/511231b1-9c21-ce8a-9184-d3347ff0a605/2_U5929_U56e2_U96c6_U7ed3-_U5373_U523b_U5f00_U6f14.jpg/313x141bb-60.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/c5/10/11/c510118e-b03a-bdf1-9b9c-8aec19b61046/3_U4f60_U7684_U8d62_U6cd5-_U4f60_U6765_U5b9a_U4e49.jpg/313x141bb-60.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/8b/a0/96/8ba0965f-a99d-f5ec-7659-a316cf155464/4_U8d85_U7ea7_U5de8_U661f-_U4eb2_U624b_U57f9_U517b.jpg/313x141bb-60.jpg"
]
const appleSource='https://apps.apple.com/cn/app/%E9%87%91%E9%93%B2%E9%93%B2%E4%B9%8B%E6%88%98/id1478101301'
export function plan(){
  const out=[]
  const cover=json(local('../covers/asia.json'))
  const app=Object.entries(cover).find(([,v])=>v.source===appleSource)
  const row=records.find(g=>app&&g.id===app[0]&&g.title===app[1].title)
  assert.ok(row&&app[1].url.split('/').slice(0,-1).join('/')===apple[0].split('/').slice(0,-1).join('/'))
  // 逐张核对过同一商店版本，仅前三个棋盘内框有效（画廊序号 1、2、4）。第三张是菜单。
  out.push({id:row.id,kind:'store-inset',source:appleSource,frames:[1,2,4].map(ordinal=>({ordinal,url:apple[ordinal-1]}))})
  for(const r of records){
    const id=r.steamId
    if(!Number.isSafeInteger(id)||id<=0||byId.get(r.id).available[1].some(v=>v.proof?.decision==='pass'))continue
    const f=new URL('metadata/'+id+'.json',directory)
    if(!existsSync(f))continue
    const m=json(f)
    if(m.state!=='ready'||m.frames.length<3)continue
    checkMeta(r,m,ledger.context)
    if(!ledger.batches.some(([date,sha])=>sha===m.responseDigest&&date===m.at))continue
    const source='https://store.steampowered.com/app/'+id+'/'
    if(r.url!==source)continue
    const frames=m.frames.slice(1,3).map(v=>({ordinal:v.ordinal,
      url:'https://shared.akamai.steamstatic.com/store_item_assets/'+v.file.replace('.jpg','.116x65.jpg')}))
    out.push({id:r.id,source,kind:'screens',metadata:m.responseDigest,frames})
  }
  return out
}
const blocked=()=>['screen-stop.json','metadata-stop.json'].some(f=>existsSync(new URL(f,directory)))
export function acquire({url},kind){
  const args=['-q','-sS','--proto','=https','--connect-timeout','5','--max-time','12','--max-filesize','131072','-w','\n%{http_code} %{content_type}',url]
  const res=spawnSync(process.platform==='win32'?'curl.exe':'curl',args,{windowsHide:true,maxBuffer:134000})
  if(res.status!==0)throw Error('curl-'+res.status)
  const ix=res.stdout.lastIndexOf(10)
  const info=res.stdout.subarray(ix+1).toString().split(' ')
  if(info[0]!=='200'||info[1]?.split(';')[0]!=='image/jpeg')throw Error('HTTP-'+info[0])
  const bytes=res.stdout.subarray(0,ix)
  const proc=spawnSync('python',['-B',fileURLToPath(local('./sample.py')),kind],{input:bytes,windowsHide:true,maxBuffer:512000})
  if(proc.status!==0)throw Error('decode')
  const {stats,...record}=JSON.parse(proc.stdout)
  assert.equal(record.digest,digest(bytes))
  return {...record,...measure(stats)}
}
export async function run(jobs=plan()){
  const previous=new Set(ledger.evidence.map(v=>v[4]))
  const {rows:known}=await import('../photometry/facts.mjs')
  const oldHashes=new Set(known.map(row=>row[7]))
  const hashes=new Set(),hostErrors=new Map(),stopped=new Set()
  const rows=[]
  for(const job of jobs){
    const {id,kind,source,metadata}=job
    const frames=[]
    for(const item of job.frames){
      const host=new URL(item.url).hostname
      let result
      if(stopped.has(host)||(kind==='screens'&&blocked()))result={skipped:'stopped'}
      else {
        try{
          const sample=acquire(item,kind)
          if(oldHashes.has(sample.digest)||hashes.has(sample.digest)||previous.has(digest(item.url)))throw Error('duplicate')
          hashes.add(sample.digest)
          result=sample
          hostErrors.set(host,0)
        }catch(e){
          result={skipped:e.message}
          const count=(hostErrors.get(host)||0)+1
          hostErrors.set(host,count)
          if(count>=2||/^HTTP-(?:40[13]|429|451)/.test(e.message))stopped.add(host)
        }
        await delay(1150)
      }
      frames.push({...item,...result})
    }
    console.log(id,frames.map(f=>f.skipped||[f.light,f.chroma,f.temperature].join('/')).join(' '))
    rows.push({id,kind,source,metadata,frames})
  }
  return rows
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(process.argv.includes('--record-once')){
    const path=local('./frames.json')
    assert.ok(!existsSync(path),'本轮记录已生成')
    writeFileSync(path,JSON.stringify(await run(),null,2)+'\n',{flag:'wx'})
  }else if(process.argv.includes('--recheck')){
    const saved=json(local('./frames.json'))
    // 限于上次取得摘要的条目，不重试已隔离的主机。地址取自公开索引，绝不按外部 JSON 请求。
    const jobs=plan().map(job=>({...job,frames:job.frames.filter(f=>
      saved.find(r=>r.id===job.id&&r.source===job.source)?.frames.some(v=>v.digest&&v.url===f.url)
    )})).filter(job=>job.frames.length)
    const check=await run(jobs)
    for(const row of saved){
      const now=check.find(j=>j.id===row.id)
      for(const f of row.frames.filter(v=>v.digest))assert.deepEqual(now?.frames.find(k=>k.url===f.url),f,'源变化或不可用 '+row.id)
    }
    console.log('已留摘要的图片复核一致')
  }else console.log('只读计划 ·',plan().length,'款。显式 --recheck 才联网核对。')
}
