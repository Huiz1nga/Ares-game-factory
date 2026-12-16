// Compare public catalogue identities without importing any production module into the custodian.
import {spawnSync,execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {must,root} from '../bridge/plan.mjs'
import {jsonHash} from '../draw.mjs'
const base=fileURLToPath(root)
const paths=['library/live-catalog.mjs','library/registry.mjs','library/volumes/phase4c/entries.mjs','library/volumes/phase4d/entries.mjs']
const normalize="const rows=records.map(({id,title,en,year})=>[id,title,en??null,year??null]);"+ 
  "rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);process.stdout.write(JSON.stringify(rows))"
function isolated(code,args=[],input){
  const r=spawnSync(process.execPath,['--permission','--no-warnings','--disallow-code-generation-from-strings',
    ...args,'--input-type=module','-e',code],{cwd:base,input,env:{},encoding:'utf8',windowsHide:true,timeout:20000,maxBuffer:8000000})
  must(!r.error&&r.status===0,'identity reader')
  const rows=JSON.parse(r.stdout)
  must(Array.isArray(rows)&&rows.every(x=>Array.isArray(x)&&x.length===4&&typeof x[0]==='string')&&
    rows.length===new Set(rows.map(x=>x[0])).size,'invalid catalogue')
  return rows
}
function historical(commit){
  // Only the four original catalogue modules, and only when necessary to discriminate a changed ID.
  must(commit==='1f2755b41c2711a93097aed3d50fd6acddb9e1d7','historical commit')
  const src=Object.fromEntries(paths.map(p=>['file:///'+p,execFileSync('git',['--no-replace-objects','show',commit+':'+p],
    {cwd:base,windowsHide:true,encoding:'utf8',maxBuffer:40000000,stdio:['ignore','pipe','pipe']})]))
  const code="import vm from 'node:vm';let body='';process.stdin.setEncoding('utf8');for await(const b of process.stdin)body+=b;"+
    "const src=JSON.parse(body),context=vm.createContext({}, {codeGeneration:{strings:false,wasm:false}});"+
    "const modules=new Map(Object.entries(src).map(([identifier,source])=>[identifier,new vm.SourceTextModule(source,{identifier,context})]));"+
    "const entry=modules.get('file:///library/live-catalog.mjs');"+
    "await entry.link((s,m)=>modules.get(new URL(s,m.identifier).href));await entry.evaluate({timeout:8000});"+
    "const {records}=entry.namespace;"+normalize
  return isolated(code,['--experimental-vm-modules'],JSON.stringify(src))
}
export function compare(original,live,meta){
  const ids=original.map(r=>r[0])
  must(ids.length===meta.size&&jsonHash(ids)===meta.idHash&&jsonHash(original)===meta.identityHash,'original identity digest')
  const current=new Map(live.map(r=>[r[0],r]))
  const bad=new Set(original.filter(x=>!current.has(x[0])||jsonHash(x)!==jsonHash(current.get(x[0]))).map(x=>x[0]))
  const missing=ids.filter(id=>!current.has(id)).length
  return {bad,counts:{registered:ids.length,presentAndSame:ids.length-bad.size,missing,
    changed:bad.size-missing,additional:live.length-ids.length+missing}}
}
export function publicIdentities(meta,allow){
  must(paths.every(p=>allow[p]),'missing public catalogue code')
  const rows=isolated("import {records} from './library/live-catalog.mjs';"+normalize,
    paths.map(p=>'--allow-fs-read='+resolve(base,p)))
  const original=jsonHash(rows)===meta.identityHash?rows:historical(meta.base)
  return compare(original,rows,meta)
}
