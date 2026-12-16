import {createInterface} from 'node:readline'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {loadPublic,rehearsalPlan,must,clean} from '../bridge/plan.mjs'
import {engines,inspect} from './causal.mjs'
import {shell,requireClock} from '../supplement/run.mjs'
import {matrix} from './queue.mjs'

const live=process.argv[2]==='candidate'
const canary=fileURLToPath(new URL('canary.txt',import.meta.url))
function isolate(){
  const p=process.permission
  must(p&&['fs.write','child','worker','addons','inspector'].every(k=>!p.has(k)),'permission flags')
  const list=process.execArgv.filter(k=>k.startsWith('--allow-fs-read='))
  must(list.every(k=>k.endsWith('.mjs')&&!k.includes('*'))&&!p.has('fs.read',canary),'read boundary')
  try{readFileSync(canary);throw Error('unexpected canary access')}
  catch(err){must(err.code==='ERR_ACCESS_DENIED','read permission not enforced')}
  return {denied:true,list:list.length,candidate:live,count:engines.length}
}
function fake(c){
  must(engines.includes(c.engine),'synthetic engine')
  const role=[{engine:c.engine,pattern:c.pattern},{world:c.world,look:c.look},{feel:c.feel,tempo:c.tempo}]
  const ids=role.map((_,i)=>'@internal-fiction-'+i)
  const byId=new Map(ids.map((id,i)=>[id,{id,i}]))
  const offer=(r,i)=>r.i===i?{key:'synthetic-'+i,mode:'rule',reason:'synthetic only',source:'engineering',rule:'fixture',limit:'no credits',...role[i]}:null
  return {ids,byId,offer,plan:rehearsalPlan({byId,offer})}
}
let api
async function run(msg){
  if(msg.op==='ready'){
    const check=isolate()
    api=live?await loadPublic():await shell()
    requireClock(api)
    if(live)must(!api.missing.length&&api.byId,'candidate api')
    return check
  }
  must(api,'not prepared')
  if(live&&msg.op==='inspect')return inspect(msg.ids,api)
  if(!live&&msg.op==='queue')return matrix(api)
  if(!live&&msg.op==='exercise'){
    const fixture=fake(msg.config)
    return inspect(fixture.ids,{...api,...fixture})
  }
  throw Error('unknown command')
}
if(process.permission){
  for await(const line of createInterface({input:process.stdin})){
    try{process.stdout.write(JSON.stringify({value:await run(JSON.parse(line))})+'\n')}
    catch(err){process.stdout.write(JSON.stringify({error:clean(err)})+'\n')}
  }
}
