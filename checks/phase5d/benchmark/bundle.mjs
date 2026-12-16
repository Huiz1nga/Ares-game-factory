// Public file snapshots only. The approving custodian and the two game processes do not share a module cache.
import {existsSync,readdirSync} from 'node:fs'
import {join,posix} from 'node:path'
import {spawnSync} from 'node:child_process'
import {local,H,root,ref,sha,read,digest,must,verifyH,pinned,verify,write,safeDir} from './paths.mjs'

export const enginePath=/^production\/forge\/([a-z][a-z0-9_-]{0,31})\/index\.mjs$/
export const engines=files=>Object.keys(files).flatMap(p=>{const m=enginePath.exec(p);return m?[m[1]]:[]}).sort()
const product=/^(studio|production|library|lab|fusion)\/[a-zA-Z0-9_./-]+\.mjs$/
const blocked=/(?:^|\/)(?:test|tests|fixture|fixtures|private|secrets?|audit|checks|node_modules)(?:[./]|$)/
const nonlocal=/\b(?:fetch|globalThis|sendBeacon|postMessage|Function|EventSource|WebSocket|WebTransport|Worker|XMLHttpRequest|eval|require|Deno|Bun|__proto__|WebAssembly)\b|\bnode:|\bprocess\s*(?:\[|\.\s*(?!test\b))/
function dependencies(dir,p,files){
  if(Object.hasOwn(files,p))return
  must(product.test(p)&&!p.includes('..')&&!blocked.test(p),'non-public dependency')
  const content=read(join(dir,p)),text=content.toString('utf8')
  must(!nonlocal.test(text)&&!/\bimport\s*\(\s*[^'"\s]/.test(text),'external capability')
  files[p]=sha(content)
  for(const m of text.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"]([^'"]+)['"]/g)){
    must(/^\.{1,2}\/[a-zA-Z0-9_./-]+\.mjs$/.test(m[1]),'import requires review')
    dependencies(dir,posix.normalize(posix.join(posix.dirname(p),m[1])),files)
  }
}
export function productGraph(dir){
  const files={}
  for(const p of ['studio/forge/all.mjs','studio/forge/finish.mjs','studio/forge/runtime.mjs',
    'fusion/weave/catalog.mjs','library/live-catalog.mjs'])dependencies(dir,p,files)
  for(const item of readdirSync(join(dir,'production/forge'),{withFileTypes:true})){
    const p='production/forge/'+item.name+'/index.mjs'
    if(!item.isDirectory()||!enginePath.test(p)||!existsSync(join(dir,p)))continue
    if(/\bexport\s+function\s+createScene\s*\(/.test(read(join(dir,p)).toString('utf8')))dependencies(dir,p,files)
  }
  must(engines(files).length>0,'no scene factory')
  return files
}
export function population(dir){
  const files={}
  dependencies(dir,'library/live-catalog.mjs',files)
  const command="import {records} from './library/live-catalog.mjs';const data=records.map(({id,title,en,year})=>[id,title,en??null,year??null]);"+
    "data.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);process.stdout.write(JSON.stringify(data))"
  const child=spawnSync(process.execPath,['--permission','--no-warnings','--disallow-code-generation-from-strings',
    ...Object.keys(files).map(p=>'--allow-fs-read='+join(dir,p)),'--input-type=module','-e',command],
    {cwd:dir,env:{},windowsHide:true,timeout:20000,maxBuffer:8000000,encoding:'utf8'})
  must(child.status===0,'identity import')
  const list=JSON.parse(child.stdout)
  must(Array.isArray(list)&&list.every(x=>Array.isArray(x)&&x.length===4&&typeof x[0]==='string'&&x[0].length>0)&&
    new Set(list.map(x=>x[0])).size===list.length,'catalogue identities')
  return list
}
export function hPopulation(){
  verifyH()
  const list=population(H)
  must(list.length===3341&&digest(list)==='f67cb76945a11f7ee8cb41a7db37f56a74b7842510cca905c8002a89e81093fc','population drift')
  return list
}
export function delta(base,live){
  const next=new Map(live.map(x=>[x[0],digest(x)]))
  const bad=new Set(base.filter(x=>digest(x)!==next.get(x[0])).map(x=>x[0]))
  const missing=base.filter(x=>!next.has(x[0])).length
  return {bad,counts:{original:base.length,same:base.length-bad.size,missing,changed:bad.size-missing,added:live.length-base.length+missing}}
}
export function stageNext(){
  // Never bring the live working tree's audit scripts or test material into the challenger.
  const baseline=verifyH(),source=productGraph(root)
  const files={...Object.fromEntries(Object.entries(baseline).filter(([p])=>p.startsWith(ref))),...source}
  const dir=safeDir(join(local,'V-'+digest(files).slice(0,20)))
  for(const [p,h] of Object.entries(files)){
    const path=join(dir,p),data=read(join(p.startsWith(ref)?H:root,p))
    must(sha(data)===h,'input changed while copying')
    if(!existsSync(path))write(path,data)
  }
  verify(dir,files)
  must(digest(productGraph(root))===digest(source)&&digest(productGraph(dir))===digest(source),'copy drift')
  return {dir,files}
}
export function restoreH(){
  const original=join(root,'.local/weave/frozen-h'),files=pinned()
  for(const [p,h] of Object.entries(files)){
    const target=join(H,p)
    if(!existsSync(target)){
      const bytes=read(join(original,p))
      must(sha(bytes)===h,'wrong public H source')
      write(target,bytes)
    }
  }
  return verifyH()
}
