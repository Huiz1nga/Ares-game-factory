// Opt-in acquisition of public, all-ages Steam screenshot metadata only.
// No authentication, redirects, country override, alternate hosts or hidden images.
import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {promisify} from 'node:util'
import {setTimeout as sleep} from 'node:timers/promises'
import {readFile,writeFile,rename,mkdir,access} from 'node:fs/promises'
import {records} from '../live-catalog.mjs'
const curl=promisify(execFile)
export const directory=new URL('../../.local/photometry/',import.meta.url)
export const endpoint='https://api.steampowered.com/IStoreBrowseService/GetItems/v1/'
export const digest=x=>createHash('sha256').update(x).digest('hex')
export const products=records.filter(r=>Number.isSafeInteger(r.steamId)&&r.steamId>0).sort((a,b)=>a.steamId-b.steamId)
const load=f=>readFile(new URL(f,directory),'utf8').then(JSON.parse)
const exists=f=>access(new URL(f,directory)).then(()=>true,()=>false)
const save=async(f,x)=>{
  await writeFile(new URL(f+'.tmp',directory),JSON.stringify(x)+'\n','utf8')
  await rename(new URL(f+'.tmp',directory),new URL(f,directory))
}
export const nameKey=s=>String(s||'').replace(/[®™©]/g,'').normalize('NFKD').toLowerCase().replace(/[\s\p{P}\p{S}\u0300-\u036f]/gu,'')
export const acceptsName=(r,hash)=>[r.title,r.en,...(r.aliases||[])].some(s=>nameKey(s)&&digest(nameKey(s))===hash)
export const frameName=(id,name)=>Number.isSafeInteger(id) && id>0 && typeof name==='string' &&
  new RegExp('^steam/apps/'+id+'/(?:[a-f0-9]{16,64}/)?(?:ss_[a-f0-9]{40}(?:_[a-z]+)?|[0-9]{10})\\.jpg(?:\\?t=\\d{1,13})?$','i').test(name)
export function screenInfo(record,x) {
  const id=record.steamId
  if (!Number.isSafeInteger(id)||id<=0) return {state:'identity'}
  if (!x || x.success!==1 || x.visible!==true || x.item_type!==0 ||
      x.unavailable_for_country_restriction || x.is_age_gated || x.age_gate || x.age_restricted ||
      x.requires_login || x.is_adult_only || x.restricted || x.hidden || x.unlisted ||
      (x.content_descriptorids||[]).includes(3) || (x.content_descriptorids||[]).includes(4)) return {state:'unavailable'}
  if (x.id!==id || x.appid!==id || typeof x.store_url_path!=='string' || !x.store_url_path.startsWith('app/'+id+'/') ||
      !nameKey(x.name) || !acceptsName(record,digest(nameKey(x.name)))) return {state:'identity'}
  const key=digest(nameKey(x.name))
  const allowed=x.screenshots?.all_ages_screenshots
  if (!Array.isArray(allowed)||!allowed.length) return {state:'no-public-screen',key}
  const reject=new Set((x.screenshots?.mature_content_screenshots||[]).map(v=>v.filename?.split('?')[0]))
  const seen=new Set(),frames=[]
  for(const row of allowed){
    if (!frameName(id,row.filename)||!Number.isSafeInteger(row.ordinal)||row.ordinal<0) continue
    const k=row.filename.split('?')[0]
    if (reject.has(k)||seen.has(k)) continue
    seen.add(k)
    frames.push({file:row.filename,ordinal:row.ordinal})
  }
  if(!frames.length) return {state:'unverified-path',key}
  frames.sort((a,b)=>a.ordinal-b.ordinal)
  const sample=[...new Set([0,Math.floor(frames.length/2),frames.length-1])].map(i=>frames[i])
  return {state:'ready',key,count:frames.length,frames:sample}
}
async function publicGet(url) {
  const {stdout}=await curl(process.platform==='win32'?'curl.exe':'curl',
    ['-q','-sS','--compressed','--proto','=https','--connect-timeout','10','--max-time','25',
     '-w','\n%{http_code}|%{content_type}|%header{retry-after}',url],
    {encoding:'utf8',windowsHide:true,maxBuffer:8*1024*1024})
  const pos=stdout.lastIndexOf('\n')
  const [status,type,retry]=stdout.slice(pos+1).split('|')
  if (['401','403','407','429','451'].includes(status)||retry||/^3/.test(status)) {
    await save('metadata-stop.json',{status,retry:retry?.slice(0,70),at:new Date().toISOString()})
    throw Error('Publisher restriction '+status)
  }
  if (status!=='200') throw Error('HTTP '+status)
  return {body:stdout.slice(0,pos),type}
}
async function run(){
  await mkdir(directory,{recursive:true})
  await mkdir(new URL('metadata/',directory),{recursive:true})
  if (await exists('metadata-stop.json')||await exists('screen-stop.json')) throw Error('Access paused')
  // Region and thumbnail shape must both have been offered to an anonymous visitor.
  const page=await publicGet('https://store.steampowered.com/app/620/')
  const country=page.body.match(/country_code&quot;:&quot;([A-Z]{2})/)?.[1]
  const format=page.body.replaceAll('\\/','/').match(/https:\/\/shared\.akamai\.steamstatic\.com\/store_item_assets\/steam\/apps\/620\/ss_[a-f0-9]{40}\.116x65\.jpg/)
  if(!country||!format) throw Error('No anonymous country or public thumbnail format')
  const prior=await exists('context.json')?await load('context.json'):null
  if(prior && prior.country!==country) throw Error('Anonymous region changed, stopped')
  const context={country,language:'english',host:'shared.akamai.steamstatic.com',size:'116x65',catalogSize:products.length,at:new Date().toISOString()}
  await save('context.json',context)
  const pending=[]
  for(const p of products) if(!await exists('metadata/'+p.steamId+'.json'))pending.push(p)
  const rest=process.argv.includes('--sample')?pending.slice(0,22):pending
  let errors=0,accepted=0,completed=0
  for(let at=0;at<rest.length;at+=22){
    if(await exists('screen-stop.json'))throw Error('Thumbnail requests paused')
    const batch=rest.slice(at,at+22)
    const params={ids:batch.map(r=>({appid:r.steamId})),context:{country_code:country,language:'english'},data_request:{include_screenshots:true}}
    try{
      const {body,type}=await publicGet(endpoint+'?input_json='+encodeURIComponent(JSON.stringify(params)))
      if (!/application\/json/i.test(type)) {
        await save('metadata-stop.json',{status:'unexpected content',at:new Date().toISOString()})
        throw Error('No public metadata')
      }
      const items=JSON.parse(body).response?.store_items
      if (!Array.isArray(items)||!items.length) throw Error('No metadata response')
      const stamp=new Date().toISOString(),responseDigest=digest(body)
      for(const r of batch) {
        const id=r.steamId,info=screenInfo(r,items.find(x=>x.appid===id&&x.id===id))
        await save('metadata/'+id+'.json',{id,country,at:stamp,responseDigest,...info})
        if(info.state==='ready') accepted++
        completed++
      }
      errors=0
      if(at===0||at%220===0)console.log({completed,accepted,pending:rest.length-completed})
    }catch(e){
      if(await exists('metadata-stop.json'))throw e
      console.warn('Metadata batch skipped',e.code||String(e.message).slice(0,45))
      if(++errors>=3) throw Error('Repeated metadata errors')
    }
    if(at+22<rest.length)await sleep(errors?15000:1500)
  }
  console.log({completed,accepted})
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url && process.argv.includes('--fetch-public-metadata'))await run()
