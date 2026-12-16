// Manual one-shot rerun. Requires the public development page to be up. No service management.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {writeFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
const here=fileURLToPath(new URL('.',import.meta.url))
const batch=process.argv[2]||'r'+Date.now()
if(!/^[a-z][a-z0-9-]{0,23}$/.test(batch)||['current','first'].includes(batch))throw Error('请用新的英文小写批次名')
const files=['cli-'+batch+'.json','phone-'+batch,'choice-'+batch]
if(files.some(name=>existsSync(join(here,name))))throw Error('已有同名记录，请换批次名')
const online=await fetch('http://127.0.0.1:47361/studio/forge/',{redirect:'error',signal:AbortSignal.timeout(4000)})
await online.body?.cancel()
if(!online.ok)throw Error('本机开发页面不可访问，本脚本不启停服务')
console.log('本次采集',batch)
for(const [name,args] of [['probe',[]],['touch',[files[1]]],['follow',[files[2]]],['compare',[batch]]]){
 const p=spawnSync(process.execPath,[name+'.mjs',...args],{cwd:here,encoding:'utf8',windowsHide:true,stdio:['ignore',name==='probe'?'pipe':'inherit','inherit']})
 if(p.error)throw p.error
 if(name==='probe'){
   const first=JSON.parse(p.stdout)
   if(first.results.length!==18)throw Error('首答丢失')
   writeFileSync(join(here,files[0]),p.stdout,{flag:'wx'})
 }
 if(p.status!==0){console.error(name+' 未完整匹配。已写出的观察单独保留。');process.exitCode=1}
 if(p.status===null)break
}
console.log('只读核对命令  node checks/phase6/guided-cook/compare.mjs '+batch)

