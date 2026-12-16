// Optional refresh of public store descriptions. Only a small provenance index of
// selected gameplay cues is shipped. Raw store prose is temporary and stays in .local.
import {writeFile,mkdir,access} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
const request=promisify(execFile)
import {createHash} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import {records} from '../live-catalog.mjs'
const hash=v=>createHash('sha256').update(v).digest('hex')
export const directory=new URL('../../.local/semantics/',import.meta.url)
export const products=records.filter(r=>Number.isSafeInteger(r.steamId)&&r.steamId>0).sort((a,b)=>a.steamId-b.steamId)
const endpoint='https://api.steampowered.com/IStoreBrowseService/GetItems/v1/'
export const file=(id,lang='english')=>new URL(lang+'-'+id+'.json',directory)
const exists=async path=>{try{await access(path);return true}catch{return false}}
const clean=raw=>raw.replace(/\[(?:img|video|previewyoutube|previewyoutubeid|table)[^\]]*\].*?\[\/(?:img|video|previewyoutube|previewyoutubeid|table)\]/gis,' ').replace(/\[[^\]]+\]|<[^>]+>|https?:\/\/\S+/g,' ').replace(/\s+/g,' ').trim()
async function run(lang){
  await mkdir(directory,{recursive:true})
  const todo=[]
  for(const row of products)if(!await exists(file(row.steamId,lang)))todo.push(row)
  const batchSize=22
  let accepted=0,failures=0,errors=0
  console.log('Indexed',products.length,'remaining',todo.length,'locale',lang)
  for(let i=0;i<todo.length;i+=batchSize){
    const batch=todo.slice(i,i+batchSize)
    const params={ids:batch.map(r=>({appid:r.steamId})),context:{country_code:'US',language:lang},data_request:{include_basic_info:true,include_full_description:true,include_release:true}}
    try{
      const url=endpoint+'?input_json='+encodeURIComponent(JSON.stringify(params))
      const {stdout}=await request(process.platform==='win32'?'curl.exe':'curl',['-q','-sS','--compressed','--max-time','28','--proto','=https','-w','%{http_code}',url],{windowsHide:true,maxBuffer:8*1024*1024})
      const status=Number(stdout.slice(-3))
      if([403,429,401].includes(status)){console.log('Stopped by publisher',status);break}
      if(status!==200)throw Error('HTTP '+status)
      const data=JSON.parse(stdout.slice(0,-3)).response?.store_items
      if(!Array.isArray(data))throw Error('Missing response')
      for(const {steamId:id} of batch){
        const item=data.find(x=>x.appid===id&&x.id===id&&x.success===1&&x.item_type===0&&x.name&&x.store_url_path?.startsWith('app/'+id+'/'))
        if(!item){failures++;continue}
        const summary=clean(item.basic_info?.short_description||''),description=clean(item.full_description_bbcode||'')
        if(!(summary||description)){failures++;continue}
        const payload={id,name:item.name,lang,summary,description,digest:hash([item.name,summary,description].join('\n'))}
        await writeFile(file(id,lang),JSON.stringify(payload))
        accepted++
      }
      errors=0
      console.log('through',i+batch.length,'new',accepted,'missing',failures)
    }catch(error){
      console.warn('batch',i,'omitted',error.stderr?.slice(0,75)||error.message.slice(0,74))
      if(++errors>=3)break
    }
    if(process.argv.includes('--sample'))break
    await wait(errors?5000:1400)
  }
  console.log('accepted',accepted,'unavailable',failures,'of',todo.length)
}
if(process.argv.includes('--fetch-public-descriptions'))await run(process.argv.includes('--zh')?'schinese':'english')
