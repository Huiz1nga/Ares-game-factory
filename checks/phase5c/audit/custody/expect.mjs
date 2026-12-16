// Public preflight only. This module has no question reader or access to the live reservation.
import {existsSync,mkdirSync,lstatSync,realpathSync,readdirSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {arch,release} from 'node:os'
import {must,digest,root,same,sha} from '../bridge/plan.mjs'
import {engine} from './adapter.mjs'
import {openRestricted} from '../commons/isolate.mjs'
import {publicMetadata,regular} from './metadata.mjs'
import {publicIdentities} from './identity.mjs'
import {valid} from './packet.mjs'

const base=new URL('.',import.meta.url)
export function directory(name){
  must(['expectations','.private','.scratch'].includes(name),'unknown directory')
  const url=new URL(name+'/',base)
  if(!existsSync(url))mkdirSync(url)
  const path=fileURLToPath(url)
  must(lstatSync(path).isDirectory()&&realpathSync(path)===resolve(path),'audit directory')
  return url
}
export function once(url,data){
  if(!existsSync(url))writeFileSync(url,JSON.stringify(data,null,2)+'\n',{flag:'wx',flush:true})
  must(same(JSON.parse(regular(url)),data),'record mismatch')
}
function localTools(){
  const version=spawnSync('pwsh.exe',['-NonInteractive','-NoProfile','-NoLogo','-Command',
    "$ErrorActionPreference='Stop'; $p=Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe';"+
    "[Console]::Write($PSVersionTable.PSVersion.ToString()+' '+(Get-Item -LiteralPath $p).VersionInfo.FileVersion)"],
    {encoding:'utf8',windowsHide:true,timeout:15000})
  const [pwsh,chrome]=version.stdout?.trim().split(' ')??[]
  must(version.status===0&&[chrome,pwsh].every(x=>/^[0-9]+(\.[0-9]+){2,3}$/.test(x)),'renderer version')
  return {node:process.version,pwsh,chrome,arch:arch(),os:release(),headless:true,gpu:false,width:960,height:540}
}
const localMethods=()=>Object.fromEntries(readdirSync(base).filter(k=>k.endsWith('.mjs')||k==='.gitignore').sort()
  .map(k=>[k,sha(regular(new URL(k,base)))]))

export function checkSources(doc){
  // Files already limited by E's recursive resolver. Fail closed for additional channel indicators.
  const paths=Object.keys(doc.allowed)
  must(!paths.some(p=>!p.endsWith('.mjs')||p.includes('custody/')||p.includes('..')||
    /(?:^|\/)(?:private|pool|seal|baseline|first-draw|fixtures?|historical)(?:[./]|$)/.test(p)),'worker boundary')
  const product=paths.filter(p=>!p.startsWith('checks/'))
  for(const p of product){
    const source=regular(new URL(p,root)).toString('utf8')
    must(sha(source)===doc.allowed[p]&&!/\b(?:fetch|globalThis|sendBeacon|postMessage|Function|EventSource|WebSocket|WebTransport|Worker|XMLHttpRequest|eval|require|Deno|Bun|__proto__|WebAssembly)\b|\bimport\s*\(|\bnode:|\bprocess\s*(?:\[|\.\s*(?!test\b))/.test(source),
      'candidate source needs review')
  }
  return {allowed:paths.length,product:product.length,host:Object.keys(doc.host).length}
}
export async function snapshot(){
  const metadata=publicMetadata()
  const host=await engine()
  const first=host.inventory()
  const sources=checkSources(first.doc)
  // Preload only the frozen interfaces, with no request. Fail before requesting any private material.
  const probe=openRestricted(first.doc.allowed,{live:true})
  try{must(await probe.ready(),'worker readiness')}finally{await probe.close()}
  const identities=publicIdentities(metadata.meta,first.doc.allowed)
  const doc={format:'11f-expectation-v1',diagnosticOnly:true,prior:metadata.prior,protocols:metadata.protocols,
    inventory:first,sources,workerReadTest:true,identity:identities.counts,tools:localTools(),custody:localMethods(),concurrency:4}
  must(host.inventory().key===first.key&&first.key===digest(first.doc),'changing code')
  return {metadata,identities,doc,expectation:digest(doc)}
}
export function match(saved,current,expected){
  must(valid(expected)&&digest(saved)===expected&&current.expectation===expected&&same(current.doc,saved)&&
    saved.inventory.key===digest(saved.inventory.doc)&&saved.protocols===digest(saved.prior),'expectation mismatch')
}
export function record(current){
  const {doc,expectation}=current
  must(valid(expectation)&&digest(doc)===expectation,'unexpected manifest')
  const url=new URL(expectation+'.json',directory('expectations'))
  once(url,doc)
  match(JSON.parse(regular(url)),current,expectation)
  return {diagnosticOnly:true,expectation,inventoryKey:doc.inventory.key,fileSha256:sha(regular(url)),file:'checks/phase5c/audit/custody/expectations/'+expectation+'.json',
    sources:doc.sources,identity:doc.identity,tools:doc.tools,concurrency:doc.concurrency}
}
export function savedExpectation(expected){
  must(valid(expected),'missing expectation')
  const doc=JSON.parse(regular(new URL('expectations/'+expected+'.json',base)))
  must(digest(doc)===expected,'changed expectation')
  return doc
}
