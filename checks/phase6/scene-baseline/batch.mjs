import {join} from 'node:path'
import {existsSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {local,here,dir,sha,bytes,scene,sources,finish,runtime,names,id} from './sources.mjs'
import {spec} from './spec.mjs'
import {calibrate} from './sanity.mjs'
import {measurement,browser} from './headless.mjs'
const args=process.argv.slice(2)
const pick=(k,d)=>args.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]??d
const jobs=Number(pick('jobs','3'))
assert.ok([1,2,3,4].includes(jobs))
const engines=pick('only','')?pick('only','').split(','):names
assert.ok(engines.length===new Set(engines).size&&engines.every(k=>names.includes(k)))
const {refs,geometry}=sources(pick('source','.'))
const chrome=execFileSync('pwsh.exe',['-NoProfile','-NonInteractive','-Command',
  "[Console]::Write((Get-Item -LiteralPath (Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe')).VersionInfo.FileVersion)"],
  {windowsHide:true,encoding:'utf8',timeout:15000})
const api=sha([chrome,geometry,JSON.stringify(spec),...['browser','headless','sources'].map(k=>bytes(join(here,k+'.mjs')))].join('\n'))
const cache=dir(join(local,'runs')),tasks=new Map(),slots=[]
for(const engine of engines)for(const s of refs){
  const mark=s.files[scene(engine)]
  if(!mark){slots.push({side:s.tag,engine,missing:true});continue}
  const key=sha([api,s.files[finish],s.files[runtime],mark].join('|'))
  slots.push({side:s.tag,engine,key})
  if(!tasks.has(key))tasks.set(key,{key,s,engine})
}
const list=[...tasks.values()]
console.log('start',list.length,'unique engines, alias slots',slots.length-list.length,'chrome',chrome,'source',refs[2].version)
let idx=0,done=0
const load=task=>{
  const file=join(cache,task.key+'.json')
  if(!existsSync(file))return null
  const obj=JSON.parse(bytes(file))
  assert.equal(sha(JSON.stringify(obj.result)),obj.digest)
  assert.equal(obj.key,task.key)
  return obj.result
}
function validate(result){
  assert.equal(result.rows.length,spec.patterns.length*spec.looks.length*4*2)
  assert.equal(result.actions.length,spec.patterns.length*4)
}
const errors=[]
async function worker(){
  while(idx<list.length){
    const task=list[idx++],{s,key,engine}=task
    const start=Date.now()
    try{
      let data=load(task),cached=!!data
      if(!data){
        data=await browser(measurement(s,engine,geometry,spec.patterns))
        validate(data)
        const object={key,result:data,digest:sha(JSON.stringify(data))}
        writeFileSync(join(cache,key+'.json'),JSON.stringify(object),{flag:'wx'})
      }
      validate(data)
      if(!data.calibrated||data.rows.some(x=>x.stateOK===false)){
        const corrected=await calibrate(s,engine,geometry,spec,key,data)
        if(corrected!==data){
          const alternate=sha(key+'|'+sha(JSON.stringify(corrected)))
          const path=join(cache,alternate+'.json')
          if(!existsSync(path))writeFileSync(path,JSON.stringify({result:corrected,digest:sha(JSON.stringify(corrected)),key:alternate}),{flag:'wx'})
          for(const slot of slots)if(slot.key===key){slot.original=key;slot.key=alternate;slot.screenCalibration=!!corrected.screenCalibration;slot.shellMode=!!corrected.shellModeCollision}
          data=corrected
        }
      }
      console.log(++done,s.tag,engine,cached?'cached':Math.round((Date.now()-start)/1000)+'s',
        'calibration',data.calibrated,'abnormal',data.rows.filter(r=>r.error||!r.locked||!r.stable||!r.stateOK).length)
    }catch(e){
      errors.push({tag:s.tag,engine,message:e.message.slice(0,130)})
      console.log(++done,s.tag,engine,'FAULT',errors.at(-1).message)
    }
  }
}
await Promise.all(Array.from({length:jobs},worker))
if(errors.length)process.exitCode=1
const run={api,chrome,id,versions:refs.map(({tag,files,version})=>({tag,files,version})),spec,slots,errors}
const dest=join(cache,'index-'+sha(JSON.stringify(run)).slice(0,20)+'.json')
if(!existsSync(dest))writeFileSync(dest,JSON.stringify(run,null,2)+'\n',{flag:'wx'})
console.log('RUN',dest)
export const indexPath=dest
export {refs,geometry}

