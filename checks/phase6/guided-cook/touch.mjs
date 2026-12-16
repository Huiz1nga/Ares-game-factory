import {localPage} from './local-page.mjs'
import {setTimeout as wait} from 'node:timers/promises'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('.',import.meta.url))
import {cases,caseSHA} from './cases.mjs'
const dest=process.argv[2]
if(dest&&!/^[a-z][a-z0-9-]{0,40}$/.test(dest))throw Error('请传入新目录名，或留空只输出 JSON')
if(dest)mkdirSync(join(here,dest))
const sourceHash=()=>createHash('sha256').update(readFileSync(join(here,'../../../studio/forge/request.mjs'))).digest('hex')
const reqStart=sourceHash()
const started=new Date().toISOString()
const b=await localPage()
const out=[],pick=async test=>{
  for(let i=0;i<30;i++){
    const entry=(await b.cards()).find(row=>test(row)&&!row[4]&&row[3]>0&&row[3]<844)
    if(entry){await b.touch(entry[2],entry[3]);return}
    await wait(100)
  }
  throw Error('未找到可触控的目标')
}
const dom=`(()=>{
 const d=document.querySelector('dialog[open]')
 if(!d) return null
 const buttonRows=Array.from(d.querySelectorAll('button,summary')).filter(b=>b.getClientRects().length).map(b=>{
 const r=b.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2
 return {name:b.innerText.trim(),height:Math.round(r.height),hit:b.contains(document.elementFromPoint(cx,cy)),disabled:!!b.disabled}
 })
 return {raw:d.querySelector('textarea')?.value,edit:d.querySelector('input[type=checkbox]')?.checked,text:d.innerText,buttons:buttonRows,xOverflow:d.scrollWidth>d.clientWidth+1,yScroll:d.scrollHeight>d.clientHeight+1}
})()`
const snap=async name=>{if(dest)writeFileSync(join(here,dest,name+'.png'),await b.screen(),{flag:'wx'})}
try{
  let n=0
  for(const {id,text} of cases){
    try{
      await b.load()
      await wait(360)
      await pick(row=>row[1]==='写一句想法')
      const initial=await b.read(dom)
      if(!initial||initial.edit||initial.raw)throw Error('对话框非空白或处于编辑模式')
      await pick(row=>row[0]==='TEXTAREA')
      await b.type(text)
      if((await b.read(dom)).raw!==text)throw Error('原话输入不一致')
      await pick(row=>row[1]==='匹配三款参考')
      await wait(350)
      const first=await b.read(dom)
      if(!first||first.text===initial.text||first.raw!==text||first.edit)throw Error('没有首答或原话变化')
      const item={id,...first}
      out.push(item)
      if(['H2','S1','M2','M4','Q1','C1'].includes(id))await snap(id)
      // Author only chooses an option already matching the requested juice loop.
      if(id==='S3'){
        const own=first.buttons.find(s=>s.hit&&!s.disabled&&s.name.includes('榨汁')&&s.name.includes('订单'))
        if(own){
          await pick(row=>row[1]===own.name)
          await wait(270)
          item.afterChoice=await b.read(dom)
          await snap('S3-choice')
        }
      }
    }catch(e){
      const rec=out.find(c=>c.id===id)
      if(rec)rec.error=e.message
      else out.push({id,error:e.message})
    }
    if(++n%6===0)console.error('检查进度 '+n+'/'+cases.length)
  }
}finally{await b.close()}
const reqEnd=sourceHash()
const result=JSON.stringify({started,ended:new Date().toISOString(),browser:b.version,origin:'http://127.0.0.1:47361/studio/forge/',viewport:'390x844 simulated touch',caseSHA,reqStart,reqEnd,results:out},null,2)
if(dest)writeFileSync(join(here,dest,'touch.json'),result+'\n',{flag:'wx'})
else console.log(result)
if(out.some(r=>r.error)||reqEnd!==reqStart)process.exitCode=1

