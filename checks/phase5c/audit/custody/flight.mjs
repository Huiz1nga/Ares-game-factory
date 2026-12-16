// Artificial 3,341-item population. No file-backed question reader is imported by this executable.
import {existsSync,readdirSync,realpathSync,lstatSync,writeFileSync,unlinkSync,rmdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {engine} from './adapter.mjs'
import {execute} from './flow.mjs'
import {unpack,synthetic} from './packet.mjs'
import {must,digest} from '../bridge/plan.mjs'
const area=fileURLToPath(new URL('.private',import.meta.url))
export function cleanup(dirs){
  for(const d of dirs)if(existsSync(d)){
    must(realpathSync(area)===resolve(area)&&realpathSync(d)===resolve(d)&&
      ['raw-','art-','out-'].some(prefix=>d.startsWith(join(area,prefix))),'unexpected rehearsal directory')
    const items=readdirSync(d)
    for(const item of items){
      const p=join(d,item)
      must(/^([1-9][0-9]{0,2}|1000)\.(claim|result)\.bin$/.test(item)&&lstatSync(p).isFile()&&
        realpathSync(p)===resolve(d,item),'unexpected rehearsal file')
    }
    for(const item of items)unlinkSync(join(d,item))
    rmdirSync(d)
  }
}
export async function flight(){
  const m=await engine()
  const expected=m.inventory().key,protocols=digest('simulation-only-private-binding-v1')
  const s=synthetic(),open=()=>unpack(s,{expected,protocols})
  const t=open(),g=t.grant
  const dirs=['raw-','art-','out-'].map(k=>join(area,k+t.frame.slice(0,28)))
  must(dirs.every(d=>!existsSync(d)),'simulation directory in use')
  const release=q=>q.expected===expected&&q.protocols===protocols&&q.frame===g.frame
  const start=performance.now()
  try{
    const first=await execute(t,release,{progress:(what,n)=>console.log(what,n,Math.round((performance.now()-start)/1000))})
    const collectMs=Math.round(performance.now()-start)
    t.close()
    const second=open()
    try{
      const after=await execute(second,release)
      must(digest(first)===digest(after)&&first.received===1000&&first.exceptions===0&&!first.claims&&
        first.unknown===1000&&!first.orphans,'mock verification mismatch')
      return {at:new Date().toISOString(),mode:'synthetic-unknown-members-only',expected,collectMs,
        resumeMs:Math.round(performance.now()-start)-collectMs,received:first.received,unknown:first.unknown,
        exceptions:first.exceptions,orphans:first.orphans,identicalResume:true,concurrency:4}
    }finally{second.close()}
  }finally{t.close();s.blob.fill(0);cleanup(dirs)}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  try{
    const result=await flight()
    console.log(result)
    if(process.argv[2]==='--record')writeFileSync(new URL('flight.json',import.meta.url),JSON.stringify(result,null,2)+'\n',{flag:'wx'})
  }catch(err){
    const reasons=['candidate or methods changed','changed allowlist','mock verification mismatch','archive readback',
      'incomplete custody','release mismatch','different stored evidence','raw evidence drift','output routing not isolated']
    console.error(reasons.includes(err.message)?err.message:'模拟保管试运行中断')
    process.exitCode=1
  }
}
