// A closed map of publisher/store key art for the reference catalogue only.
// Never accept an arbitrary URL from a request. No credentials, cookies, transforms or game export.
import {readFile} from 'node:fs/promises'
import {records} from './library/live-catalog.mjs'
const map=new Map(), publicSources=Object.create(null), valid=new Set(records.map(g=>g.id))
const file=async name=>{
 try{return JSON.parse((await readFile(new URL(['phase4c','phase4d'].includes(name)?'./library/volumes/'+name+'/covers.json':'./library/covers/'+name+'.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''))}
 catch(e){if(e.code==='ENOENT')return {};throw e}
}
const steam=await file('steam')
const alternate={SKY:2325290,GTA:271590}
for(const g of records){
 const k=g.steamId||alternate[g.id]
 if(!k||!steam[k])continue
 const [main,head,,title]=steam[k]
 const urls=[...new Set([main,head])].filter(p=>p&&/^(?:[a-f0-9]{32,64}\/)?[a-zA-Z0-9_.-]+\.(jpg|png|webp)$/.test(p)).map(p=>'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+k+'/'+p)
 if(!urls.length)continue
 map.set(g.id,urls);publicSources[g.id]=Number(k)
}
const secure=(u,source=false)=>{try{const a=new URL(u);return a.protocol==='https:'&&!a.username&&!a.password&&!a.port&&(source||!a.hash)&&!/^(localhost|.*\.local|.*\.internal|[\d.]+|\[.*\])$/i.test(a.hostname)&&a.hostname.includes('.')}catch{return false}}
for(const name of ['console','nintendo','others','special','asia','xbox','phase4','phase4b','phase4c','phase4d','phase4e']){
 const rows=await file(name)
 for(const [id,r] of Object.entries(rows)){
  if(!valid.has(id)||map.has(id)||!secure(r.url)||!secure(r.source,true))continue
  map.set(id,[r.url]);publicSources[id]=r.source
 }
}
const sources=JSON.stringify(publicSources)
const ram=new Map(),inflight=new Map(),max=6*1024*1024
let stored=0,active=0
const wait=[]
async function getImage(url){
 const ctrl=AbortSignal.timeout(9500)
 const options={signal:ctrl,redirect:'manual',credentials:'omit',headers:{Accept:'image/avif,image/webp,image/png,image/jpeg'}}
 let r=await fetch(url,options)
 // The official Epic image origin delegates the same file to its regional CDN.
 if([301,302,307,308].includes(r.status)&&new URL(url).hostname==='cdn2.unrealengine.com'){
   const dest=new URL(r.headers.get('location')||'',url)
   await r.body?.cancel()
   if(!secure(dest.href)||dest.hostname!=='cdn2-unrealengine-1251447533.file.myqcloud.com'||dest.pathname!==new URL(url).pathname)return null
   r=await fetch(dest,options)
 }
 const type=r.headers.get('content-type')?.split(';')[0].trim()
 if(!r.ok||!['image/jpeg','image/png','image/webp','image/avif'].includes(type)||Number(r.headers.get('content-length'))>max){await r.body?.cancel();return null}
 const chunks=[]
 let bytes=0
 for await(const part of r.body){bytes+=part.length;if(bytes>max)return null;chunks.push(part)}
 if(bytes<1024)return null
 const policy=r.headers.get('cache-control')||''
 const ttl=/private|no-store|no-cache/i.test(policy)?0:Math.min(3600,Number(policy.match(/max-age=(\d+)/i)?.[1]??1800))
 return {body:Buffer.concat(chunks),type,expires:Date.now()+ttl*1000}
}
async function obtain(id){
 const cached=ram.get(id)
 if(cached&&cached.expires>Date.now())return cached
 if(cached){stored-=cached.body.length;ram.delete(id)}
 if(inflight.has(id))return inflight.get(id)
 if(wait.length>64)return null
 const work=(async()=>{
  if(active>=7)await new Promise(resolve=>wait.push(resolve))
  active++
  try{
   for(const url of map.get(id)){
    const item=await getImage(url).catch(()=>null)
    if(!item)continue
    if(item.expires>Date.now()){
     while(stored+item.body.length>48*1024*1024){
      const [first,old]=ram.entries().next().value
      stored-=old.body.length;ram.delete(first)
     }
     ram.set(id,item);stored+=item.body.length
    }
    return item
   }
   return null
  }finally{active--;wait.shift()?.()}
 })()
 inflight.set(id,work)
 try{return await work}finally{inflight.delete(id)}
}
export async function serveCover(path,req,res,headers){
 const reply=(status,type,data,ttl=0)=>{
  res.writeHead(status,{...headers,'content-type':type,'cache-control':ttl>0?'private, max-age='+ttl:'no-store'})
  res.end(req.method==='HEAD'?'':data)
 }
 if(path==='/covers/index.json')return reply(200,'application/json; charset=utf-8',sources)
 const id=path.match(/^\/covers\/([a-zA-Z0-9_-]{1,96})\.jpg$/)?.[1]
 if(!map.has(id))return reply(404,'text/plain','')
 const item=await obtain(id)
 if(!item)return reply(204,'text/plain','')
 return reply(200,item.type,item.body,Math.floor((item.expires-Date.now())/1000))
}
