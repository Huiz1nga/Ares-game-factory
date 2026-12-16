// Take one author-approved step in existing cases. Never press generation / accept partial.
import {localPage} from './local-page.mjs'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync as read,mkdirSync,writeFileSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as wait} from 'node:timers/promises'
const here=fileURLToPath(new URL('.',import.meta.url))
const root=fileURLToPath(new URL('../../../',import.meta.url))
const digest=file=>createHash('sha256').update(read(file)).digest('hex')
import {cases,caseSHA as sha} from './cases.mjs'
const folder=process.argv[2]
if(!/^[a-z][a-z0-9-]{0,40}$/.test(folder||''))throw Error('请指定输出新目录名')
const dest=join(here,folder)
mkdirSync(dest)
const fingerprint=()=>['production/authoring/plan.mjs','studio/forge/request.mjs'].map(x=>digest(join(root,x)))
const start=fingerprint()
function inspect(payload){
 const file=join(dest,'input.json')
 writeFileSync(file,JSON.stringify(payload),{flag:'wx'})
 try{
   const p=spawnSync(process.execPath,['production/authoring/cli.mjs','inspect',file],{cwd:root,windowsHide:true,encoding:'utf8',timeout:30000,env:{...process.env,TEMP:dest,TMP:dest}})
   if(p.status!==0)throw Error('本次 inspect 未正常完成')
   const x=JSON.parse(p.stdout)
   return {status:x.status,question:x.question,action:x.decision?.verb,options:x.options,focus:x.focus,limits:x.limits.map(v=>v.detail),parked:x.parked,confirm:x.confirm}
 }finally{unlinkSync(file)}
}
const b=await localPage()
const tap=async fn=>{
 const row=(await b.cards()).find(r=>fn(r)&&!r[4]&&r[3]>=0&&r[3]<844)
 if(!row)throw Error('没有找到对应的可见控件')
 await b.touch(row[2],row[3])
}
const results=[]
try{
 for(const {id,text} of cases.filter(c=>['S3','M2','M7'].includes(c.id))){
  const item={id};results.push(item)
  try{
   const input={version:1,idea:text}
   const first=inspect(input)
   item.first=first
   const match=first.options.find(o=>o.action.includes('榨汁')&&o.action.includes('订单'))
   const focus=first.focus.find(o=>o.text==='分开按键')
   const answer=id==='M2'?focus&&{focus:focus.key}:match&&{code:match.code}
   if(!answer){item.status='没有原来的可选动作，需复核新首答';continue}
   item.picked=id==='M2'?focus.text:match.action
   item.after=inspect({...input,answers:answer})
   await b.load();await wait(450)
   await tap(r=>r[1]==='写一句想法')
   if(await b.read("document.querySelector('dialog[open] input[type=checkbox]')?.checked"))throw Error('编辑模式')
   await tap(r=>r[0]==='TEXTAREA');await b.type(text)
   if(await b.read("document.querySelector('dialog[open] textarea')?.value")!==text)throw Error('原话不一致')
   await tap(r=>r[1]==='匹配三款参考');await wait(340)
   await tap(r=>r[0]==='BUTTON'&&r[1]===item.picked);await wait(350)
   item.visible=await b.read("document.querySelector('dialog[open]')?.innerText")
   item.intact=await b.read("document.querySelector('dialog[open] textarea')?.value")===text
   if(id!=='S3')writeFileSync(join(dest,id+'.png'),await b.screen(),{flag:'wx'})
  }catch(e){item.error=e.message}
 }
}finally{await b.close()}
const end=fingerprint()
const output={time:new Date().toISOString(),caseSHA:sha,start,end,browser:b.version,results}
writeFileSync(join(dest,'observed.json'),JSON.stringify(output,null,2)+'\n',{flag:'wx'})
for(const row of results)console.log(row.id,row.error||row.status||row.after?.status)
if(results.some(r=>r.error||!r.intact)||start.join()!==end.join())process.exitCode=1

