// Offline synthetic contract and behavioral probes. No redraw of a blocked case.
import {readFileSync,existsSync} from 'node:fs'
import {archive,blind,digest,opts,save} from './common.mjs'
import {evaluate,engines} from './compose.mjs'
import {axes,clusters,exercise,matrix} from './runtime.mjs'
const files=['library/dna/index.mjs','fusion/forge/index.mjs',...engines.map(k=>'production/forge/'+k+'/index.mjs')]
const path=name=>new URL('../../'+name,import.meta.url)
const hashes=()=>Object.fromEntries(files.map(name=>[name,existsSync(path(name))?digest(readFileSync(path(name))):null]))
const [flag,name]=process.argv.slice(2)
if(flag&&(flag!=='--save'||!/^run-[0-9a-z-]+\.json$/.test(name||'')))throw Error('可选参数 --save run-批次名.json，仅用小写字母、数字或短横线')
if(flag&&existsSync(new URL(name,import.meta.url)))throw Error('保留已有记录。另选批次文件名。')
const b=blind(),a=archive(),before=hashes()
const record={synthetic:true,humanEvidence:false,at:new Date().toISOString(),opts,before,
  allDraw:b.drawHash,archiveDraw:a.drawHash,firstAll:b.first,firstArchive:a.first,missing:[],issues:[]}
const refs=record
for(const f of files)if(!before[f])refs.missing.push(f)
let data
if(before[files[0]]&&before[files[1]]){
  try{
    const {profiles}=await import(path(files[0]))
    const {compose}=await import(path(files[1]))
    if(!profiles?.length||typeof compose!=='function')record.missing.push('profiles 或 compose 未就绪')
    else {
      data=record.composition=evaluate({profiles,compose},b,a)
      const d=data.stats
      if(d.unknown.length||d.issues.length||d.uniqueObjects!==d.count)record.issues.push('档案身份或字段异常')
      if([data.blind,data.archive,data.strict].some(s=>s.issues))record.issues.push('编排契约异常')
      if(data.independent.status!=='checked')record.issues.push('独立贡献检查未完成或异常')
      if(data.strict.ready!==data.strict.attempted)record.issues.push('严格池存在阻断')
    }
  }catch(e){record.issues.push('编排 '+e.message.slice(0,420))}
}
const available=engines.filter((engine,i)=>before[files[i+2]])
if(available.length){
  try{
    const runtime=record.runtime=await exercise(available)
    record.issues.push(...runtime.issues)
    record.axes=axes(runtime.evidence)
    const errors=Object.entries(runtime.evidence).filter(([,e])=>e.issue)
    if(errors.length)record.issues.push('场景异常 '+errors.length+' 项，首项 '+errors[0][0]+' '+errors[0][1].issue)
    for(const [engine,check] of Object.entries(record.axes)){
      if(check.tested<check.expected)record.missing.push(engine+' 测量未完成 '+check.tested+'/'+check.expected)
      for(const [key,v] of Object.entries(check.byAxis)){
        if(v.same.length)record.issues.push(engine+' '+key+' 未观察到差异 '+v.same.length+' 组')
      }
    }
    if(data)record.clusters=Object.fromEntries([['blind',data.full],['archive',data.within],['strict',data.selected]]
      .map(([k,rows])=>[k,clusters(rows,runtime.evidence)]))
  }catch(e){record.missing.push('离线浏览器实测未完成 '+e.message.slice(0,320))}
}
record.after=hashes()
record.changed=files.filter(f=>record.before[f]!==record.after[f])
if(record.changed.length)record.missing.push('运行期间文件变化，需要在同一快照复验')
record.finish=new Date().toISOString()
record.status=record.missing.length?'unverified':record.issues.length?'review_required':'technical_checks_completed'
if(name)save(name,record)
const summary={synthetic:true,humanEvidence:false,status:record.status,issues:record.issues,missing:record.missing,
  changed:record.changed,profileCount:data?.stats.count,roles:data?.stats.roles.roles,strictRoles:data?.stats.nonDefault.roles,
  matrix:matrix.length,axes:Object.fromEntries(Object.entries(record.axes||{}).map(([k,x])=>[k,
    {tested:x.tested,...Object.fromEntries(Object.entries(x.byAxis).map(([key,v])=>[key,v.distinct+'/'+v.all]))}]))}
if(data)for(const k of ['blind','archive','strict']){
  const v=data[k],c=record.clusters?.[k]
  summary[k]={attempted:v.attempted,ready:v.ready,blocked:v.blocked,issues:v.issues,
    first:{ids:v.first.ids,status:v.first.status},declared:v.declared.unique,
    verified:c?.verified,interaction:c?.interaction.unique,withGeometry:c?.withGeometry.unique}
}
console.log(JSON.stringify(summary,null,2))
if(record.status!=='technical_checks_completed')process.exitCode=record.missing.length?2:1
