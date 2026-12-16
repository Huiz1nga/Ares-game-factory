import {readFileSync,readdirSync,existsSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {relative,sep} from 'node:path'
import {root,sha,digest,must} from './plan.mjs'
const base=fileURLToPath(root),here=new URL('.',import.meta.url)
const core=['studio/forge/all.mjs','studio/forge/runtime.mjs','studio/forge/finish.mjs','fusion/weave/catalog.mjs']
export function manifest(){
  const result={}
  function collect(p){
    if(p in result)return
    must(/^(studio|production|lab|fusion|library)\/[\w./-]+\.mjs$/.test(p)&&!p.includes('..')&&!p.includes('test.'),'outside candidate graph')
    const u=new URL(p,root)
    if(!existsSync(u)){result[p]='missing';return}
    const code=readFileSync(u,'utf8')
    result[p]=sha(code)
    const imports=/(?:\bfrom\s*|\bimport\s*(?:\(\s*)?)['"](\.{1,2}\/[^'"]+\.mjs)['"]/g
    for(const m of code.matchAll(imports))collect(relative(base,fileURLToPath(new URL(m[1],u))).split(sep).join('/'))
  }
  for(const p of core)collect(p)
  for(const e of readdirSync(new URL('production/forge/',root),{withFileTypes:true}))
    if(e.isDirectory()&&/^[a-z]+$/.test(e.name))collect('production/forge/'+e.name+'/index.mjs')
  return Object.fromEntries(Object.entries(result).sort(([a],[b])=>a<b?-1:a>b?1:0))
}
export function methods(){
  const files=[...readdirSync(here).filter(p=>p.endsWith('.mjs')),'../signals.mjs','../rubric.mjs','../protocol.json',
    '../draw.mjs','../receipts.mjs','../actions/registration.json','../actions/contracts.mjs','../actions/visual.mjs',
    '../actions/drivers.mjs','../actions/events.mjs','../actions/probe.mjs','../actions/reduce.mjs']
  return Object.fromEntries(files.sort().map(p=>[p,sha(readFileSync(new URL(p,here)))]))
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const verb=process.argv[2]??'show'
  const doc={node:process.version,candidate:manifest(),methods:methods()}
  const key=digest(doc)
  const file=new URL('candidate-lock.json',here)
  if(verb==='lock'){
    must(!Object.values(doc.candidate).includes('missing'),'incomplete candidate')
    writeFileSync(file,JSON.stringify({key,doc},null,2)+'\n',{flag:'wx'})
  }else if(verb==='verify'){
    const prior=JSON.parse(readFileSync(file,'utf8'))
    must(prior.key===key&&digest(prior.doc)===key,'candidate or methods changed')
  }else must(verb==='show','mode')
  console.log(JSON.stringify({verb,key,candidateFiles:Object.keys(doc.candidate).length,methods:Object.keys(doc.methods).length,
    missing:Object.entries(doc.candidate).filter(([,h])=>h==='missing').map(([p])=>p)}))
}
