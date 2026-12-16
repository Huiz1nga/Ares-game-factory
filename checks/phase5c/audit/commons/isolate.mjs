// The host reads source files as bytes. No candidate module is imported by the host.
import {readFileSync,lstatSync,realpathSync} from 'node:fs'
import {relative,sep,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {must,root,sha,digest} from '../bridge/plan.mjs'

const home=fileURLToPath(root),base='checks/phase5c/audit/',dir=base+'commons/'
const code='actions/(contracts|drivers|events|probe)|bridge/(plan|clock|control|join)|signals|draw|supplement/(candidate|choice|drivers|later|run|spacing|witness)|commons/(boards|causal|child|transactions|queue)'
const allowed=new RegExp('^'+base+'('+code+')\\.mjs$')
export const supported='aim circuit collect deck drive duel fly idle jump logic merge pulse quest settle sport stealth story survive tactics traverse workshop'.split(' ')
export function graph(live=false){
  const files={}
  function visit(rel){
    if(Object.hasOwn(files,rel))return
    const product=/^(studio|production|library|lab|fusion)\/[a-zA-Z0-9_./-]+\.mjs$/.test(rel)
    must(!rel.includes('..')&& !/(?:^|\/)(?:tests?|fixtures?|checks\/phase5\/|audit\/seal|private)(?:[./]|$)/.test(rel)&&
      (allowed.test(rel)||product),'non-code dependency '+rel)
    const path=resolve(home,rel)
    must(lstatSync(path).isFile()&&realpathSync(path)===path,'untrusted path')
    const source=readFileSync(path,'utf8')
    if(product){
      must(!/\b(?:fetch|require|WebSocket|XMLHttpRequest|EventSource|sendBeacon|eval|Worker|Function)\s*\(|\bprocess\s*\.(?!test\()|\bimport\s*\(\s*[^'"\s]/.test(source),'candidate needs independent source review '+rel)
      must(!/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"](?!\.{1,2}\/)/.test(source),'external import '+rel)
    }
    files[rel]=sha(source)
    for(const m of source.matchAll(/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"](\.{1,2}\/[^'"]+\.mjs)['"]/g)){
      const ref=relative(home,fileURLToPath(new URL(m[1],new URL(rel,root)))).split(sep).join('/')
      visit(ref)
    }
  }
  visit(dir+'child.mjs')
  for(const p of ['finish','runtime',...(live?['all']:[])])visit('studio/forge/'+p+'.mjs')
  for(const k of supported)visit('production/forge/'+k+'/index.mjs')
  if(live)visit('fusion/weave/catalog.mjs')
  return Object.fromEntries(Object.entries(files).sort(([a],[b])=>a<b?-1:a>b?1:0))
}
export function openRestricted(files,{live=false}={}){
  const paths=Object.keys(files)
  must(paths.length>0&&paths.length<=240,'source allowlist length')
  must(digest(files)===digest(graph(live)),'changed allowlist')
  const args=['--permission','--disallow-code-generation-from-strings','--no-warnings',
    ...paths.map(p=>'--allow-fs-read='+resolve(home,p)),resolve(home,dir+'child.mjs'),live?'candidate':'synthetic']
  must(args.join(' ').length<31000,'use shorter project root')
  const child=spawn(process.execPath,args,{cwd:home,env:{},stdio:['pipe','pipe','pipe'],windowsHide:true})
  let pending,closed=false
  const terminate=why=>{
    closed=true
    pending?.reject(Error(why));pending=null
    child.kill()
  }
  child.on('error',()=>terminate('process creation failed'))
  child.stdin.on('error',()=>terminate('process input closed'))
  child.on('exit',()=>terminate('candidate process exited'))
  child.stderr.resume()
  const lines=createInterface({input:child.stdout})
  lines.on('line',line=>{
    if(!pending||line.length>4000000)return terminate('invalid child transport')
    let m
    try{m=JSON.parse(line)}catch{return terminate('invalid child response')}
    const p=pending;pending=null
    if(m.error)p.reject(Error(m.error))
    else p.resolve(m.value)
  })
  async function call(msg){
    must(!closed&&!pending,'unavailable child')
    let timer
    try{
      return await new Promise((resolve,reject)=>{
        pending={resolve,reject}
        timer=setTimeout(()=>terminate('restricted deadline'),30000)
        child.stdin.write(JSON.stringify(msg)+'\n')
      })
    }finally{clearTimeout(timer)}
  }
  let prepared=false
  const prepare=async()=>{
    if(prepared)return true
    const check=await call({op:'ready'})
    must(check?.denied&&check?.list===paths.length&&check?.count===21&&check?.candidate===live,'isolation check')
    prepared=true;return true
  }
  return {ready:prepare,async runOnce(ids){must(live,'candidate disabled');await prepare();return call({op:'inspect',ids})},
    async exercise(config){must(!live,'fixtures disabled');await prepare();return call({op:'exercise',config})},
    async queue(){must(!live,'fixtures disabled');await prepare();return call({op:'queue'})},
    async close(){if(!closed){closed=true;child.stdin.end();child.kill()}lines.close()}}
}
