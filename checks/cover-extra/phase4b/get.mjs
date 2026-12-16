// Usage: node checks/cover-extra/phase4b/get.mjs
// Only the fixed candidate manifest is read. No URL input, redirects or disk image cache.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

const items=JSON.parse(await readFile(new URL('../../../library/covers/phase4b.json',import.meta.url),'utf8'));
const hosts=new Set([
  "images.squarespace-cdn.com",
  "gmedia.playstation.com",
  "www.nintendo.com",
  "shared.fastly.steamstatic.com",
  "assets.warhammer-community.com",
  "cdn.www.turn10studios.com"
]);
const byHost=new Map();
for(const [id,item] of Object.entries(items)) {
  const u=new URL(item.url);
  if(u.protocol!=='https:'||!hosts.has(u.hostname)||u.username||u.password||u.port||u.hash)
    throw new Error('Unexpected image URL: '+id);
  if(!byHost.has(u.hostname)) byHost.set(u.hostname,[]);
  byHost.get(u.hostname).push([id,item]);
}
const sha=value=>createHash('sha256').update(value).digest('hex');
function detect(b) {
  if(b.readUInt16BE(0)===0xffd8 && b[2]===0xff && b.readUInt16BE(b.length-2)===0xffd9) return 'image/jpeg';
  if(b.subarray(0,8).toString('hex')==='89504e470d0a1a0a' && b.toString('ascii',12,16)==='IHDR' && b.toString('ascii',b.length-8,b.length-4)==='IEND') return 'image/png';
  if(b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP' && b.readUInt32LE(4)+8===b.length) return 'image/webp';
  if(b.toString('ascii',4,8)==='ftyp' && /avif|avis/.test(b.toString('ascii',8,32))) return 'image/avif';
  return null;
}
const accept='image/avif,image/webp,image/png,image/jpeg';
const max=6*1024*1024;
const report={start:new Date().toISOString(),method:'GET',accept,timeoutMs:9500,checks:{}};
async function check(id,item) {
  const info=report.checks[id]={entryHash:sha(JSON.stringify(item)),compatible:false};
  const t=performance.now();
  try {
    const res=await fetch(item.url,{method:'GET',redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(9500),headers:{Accept:accept}});
    info.status=res.status;
    info.mime=(res.headers.get('content-type')||'').split(';')[0].trim();
    if(!res.ok||!['image/jpeg','image/webp','image/avif','image/png'].includes(info.mime)||Number(res.headers.get('content-length'))>max) {
      info.error='HTTP, MIME or length rejected';
      await res.body?.cancel();
      return;
    }
    const parts=[];
    info.bytes=0;
    for await(const b of res.body) {
      info.bytes+=b.length;
      if(info.bytes>max) {info.error='oversized';return;}
      parts.push(b);
    }
    if(info.bytes<1024) {info.error='too small';return;}
    const bytes=Buffer.concat(parts);
    info.imageHash=sha(bytes);
    info.detected=detect(bytes);
    info.compatible=info.detected===info.mime;
    if(!info.compatible) info.error='file signature differs from MIME';
  } catch(e) {
    info.error=e.cause?.code||e.name;
  } finally {
    info.ms=Math.round(performance.now()-t);
  }
}
const queues=[...byHost.values()];
await Promise.all(Array.from({length:4},async()=>{
  while(queues.length) {
    const entries=queues.shift();
    for(const [index,[id,item]] of entries.entries()) {
      if(index) await delay(1200);
      await check(id,item);
      const result=report.checks[id];
      if([401,403,407,429,451].includes(result.status)||!result.status||result.status>=500) break;
    }
  }
}));
for(const id in items) report.checks[id]??={compatible:false,error:'stopped host'};
report.finish=new Date().toISOString();
console.log(JSON.stringify(report,null,2));
if(Object.values(report.checks).some(r=>!r.compatible)) process.exitCode=1;
