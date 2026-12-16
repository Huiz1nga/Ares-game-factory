// Public AF inputs, CLI inspect and public touch UI only. No generation, application or submission.
import {readFileSync as read,writeFileSync as write,copyFileSync,mkdtempDisposableSync,mkdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {setTimeout as wait} from 'node:timers/promises'
import {cases,caseSHA} from '../cases.mjs'
import {readWish} from '../../../../studio/forge/request.mjs'
import {offersFor} from '../../../../studio/forge/tradeoffs.mjs'

const here=fileURLToPath(new URL('.',import.meta.url)),root=fileURLToPath(new URL('../../../../',import.meta.url))
const label=process.argv[2]||'r'+Date.now()
if(!/^[a-z][a-z0-9-]{0,27}$/.test(label))throw Error('请指定新的简短英文目录名')
const out=join(here,label)
mkdirSync(out)
const files=['studio/forge/request.mjs','studio/forge/tradeoffs.mjs','production/authoring/plan.mjs','production/authoring/cli.mjs']
const capture=()=>Object.fromEntries(files.map(path=>[path,createHash('sha256').update(read(join(root,path))).digest('hex')]))
const evidence={caseSHA,start:new Date().toISOString(),before:capture(),rows:[]}
const dir=mkdtempDisposableSync(join(here,'temp-'))
// The AF helper places its own browser data beside itself. Keep it in this run's disposable directory.
const helper=join(dir.path,'local-page.mjs')
let b
function inspect(idea,answers){
 const src=join(dir.path,'example.json')
 write(src,JSON.stringify({version:1,idea,answers}))
 const cli=spawnSync(process.execPath,[files[3],'inspect',src],{cwd:root,encoding:'utf8',windowsHide:true,env:{...process.env,TEMP:dir.path,TMP:dir.path},timeout:30000})
 if(cli.status!==0)throw Error('inspect 退出 '+cli.status)
 const {status,question,explanation,decision,focus,options,limits}=JSON.parse(cli.stdout)
 return {status,question,explanation,action:decision?.verb,focus:focus.map(f=>f.text),options:options.map(o=>[o.code,o.action]),limits:limits.map(l=>[l.id,l.detail])}
}
const visible=()=>b.read("document.querySelector('dialog[open]')?.innerText")
const touch=async test=>{
 for(let i=0;i<20;i++){
  const r=(await b.cards()).find(a=>!a[4]&&a[3]>0&&a[3]<844&&test(a))
  if(r){await b.touch(r[2],r[3]);return}
  await wait(100)
 }
 throw Error('未发现相应的可用入口')
}
function compare(x,display){
 const fields=[x.question,x.action,...x.focus,...x.options.map(o=>o[1]),...x.limits.map(l=>l[1]),x.explanation].filter(Boolean)
 return {fields:fields.length,missing:fields.filter(s=>!display?.includes(s))}
}
try{
 copyFileSync(join(here,'../local-page.mjs'),helper)
 const {localPage}=await import(pathToFileURL(helper))
 b=await localPage()
 evidence.browser=b.version
 for(const {id,text} of cases){
  const row={id}
  evidence.rows.push(row)
  try{
   const x=readWish(text)
   row.positive=x.scope.parts.filter(c=>c.stance==='keep').map(c=>c.text).join('，')
   row.trade=offersFor(row.positive)?.topic??null
   row.host=inspect(text)
   await b.load();await wait(380)
   await touch(r=>r[1]==='写一句想法')
   await touch(r=>r[0]==='TEXTAREA')
   await b.type(text)
   if(await b.read("document.querySelector('dialog[open] input[type=checkbox]')?.checked || document.querySelector('dialog[open] textarea')?.value")!==text)throw Error('原话或编辑模式异常')
   await touch(r=>r[1]==='匹配三款参考')
   await wait(340)
   row.display=await visible()
   row.check=compare(row.host,row.display)
   if(['H2','M1','S1','M3','Q2'].includes(id))write(join(out,id+'.png'),await b.screen(),{flag:'wx'})
   const option=row.host.options.find(o=>o[1].includes('榨汁')&&o[1].includes('订单'))
   if(['S3','M7'].includes(id)&&option){
     await touch(r=>r[1]===option[1]);await wait(260)
     const host=inspect(text,{code:option[0]}),display=await visible()
     row.after={host,display,check:compare(host,display)}
     if(id==='M7')write(join(out,'M7-choice.png'),await b.screen(),{flag:'wx'})
   }
  }catch(e){row.error=e.message}
  console.log(id,row.error||row.host?.status,row.check?.missing.length)
 }
}finally{
 evidence.end=new Date().toISOString()
 evidence.after=capture()
 evidence.stable=JSON.stringify(evidence.before)===JSON.stringify(evidence.after)
 write(join(out,'observations.json'),JSON.stringify(evidence,null,2)+'\n',{flag:'wx'})
 try{await b?.close()}finally{dir.remove()}
}
if(!evidence.stable||evidence.rows.some(r=>r.error||r.check?.missing.length||r.after?.check.missing.length))process.exitCode=1

