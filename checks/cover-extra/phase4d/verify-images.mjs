// Optional audit command. It never saves artwork or changes the catalogue.
// Requires Node 22+, Python and Pillow for in-memory pixel decoding.
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {setTimeout as pause} from 'node:timers/promises';
const inputs=JSON.parse(await readFile(new URL('../../../library/volumes/phase4d/covers.json',import.meta.url),'utf8'));
const decode=String.raw`
import json,io,sys
from PIL import Image
with Image.open(io.BytesIO(sys.stdin.buffer.read())) as im:
 if im.width*im.height>4000000:raise ValueError('unexpected dimensions')
 im.load()
 print(json.dumps({'format':im.format,'width':im.width,'height':im.height}))
`;
const hash=x=>createHash('sha256').update(x).digest('hex');
const accept='image/avif,image/webp,image/png,image/jpeg';
const max=6*1024*1024;
const report={start:new Date().toISOString(),method:'GET',accept,checks:{}};
let first=true;
for(const [id,entry] of Object.entries(inputs)){
  const u=new URL(entry.url);
  const m=entry.source.match(/^https:\/\/store\.steampowered\.com\/app\/([0-9]+)\/$/);
  if(!m||u.origin!=='https://shared.fastly.steamstatic.com'||u.username||u.password||u.hash||
    !u.pathname.startsWith('/store_item_assets/steam/apps/'+m[1]+'/'))throw Error('unexpected address '+id);
  if(!first)await pause(900);
  first=false;
  const r=report.checks[id]={hash:hash(JSON.stringify(entry)),ok:false};
  const before=performance.now();
  try{
    const res=await fetch(entry.url,{method:'GET',redirect:'manual',credentials:'omit',
      signal:AbortSignal.timeout(9500),headers:{Accept:accept}});
    r.status=res.status;
    r.mime=(res.headers.get('content-type')||'').split(';')[0];
    if(!res.ok||!['image/jpeg','image/webp','image/png','image/avif'].includes(r.mime)||Number(res.headers.get('content-length'))>max){
      await res.body?.cancel();
      r.error='rejected HTTP status, MIME or size';
      if([401,403,407,429,451].includes(r.status))break;
      continue;
    }
    r.bytes=0;
    const pieces=[];
    for await(const part of res.body){
      r.bytes+=part.length;
      if(r.bytes>max)throw Error('oversize');
      pieces.push(part);
    }
    r.elapsedMs=Math.round(performance.now()-before);
    const data=Buffer.concat(pieces);
    r.sha256=hash(data);
    const p=spawnSync('python',['-B','-c',decode],{input:data,encoding:'utf8',timeout:8000,windowsHide:true});
    if(p.status!==0)throw Error('Pillow decode failed');
    const {format,width,height}=JSON.parse(p.stdout);
    Object.assign(r,{format,width,height});
    r.ok=r.bytes>=1024 && width>0 && height>0 && r.mime==='image/'+format.toLowerCase();
  }catch(e){
    r.error=e.cause?.code||e.message;
    if(/Pillow/.test(r.error))break;
  }
}
report.finish=new Date().toISOString();
console.log(JSON.stringify(report,null,2));
if(Object.keys(report.checks).length!==Object.keys(inputs).length||Object.values(report.checks).some(x=>!x.ok))process.exitCode=1;
