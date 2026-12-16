// Single use, no ordinal, no other request, score or reference to storage. Filesystem permissions enforced by the parent.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
const send=v=>process.stdout.write(JSON.stringify(v))
const stop=()=>{send({error:'worker_rejected'});process.exitCode=1}
async function work(){
  const p=process.permission
  if(!p||['fs.write','child','worker','addons','inspector'].some(k=>p.has(k)))throw Error()
  const list=process.execArgv.filter(k=>k.startsWith('--allow-fs-read='))
  if(!list.every(k=>k.endsWith('.mjs')&&!k.includes('*')))throw Error()
  try{readFileSync(resolve('not-permitted.txt'));throw Error()}catch(e){if(e.code!=='ERR_ACCESS_DENIED')throw Error()}
  const load=rel=>import(pathToFileURL(resolve('checks/phase5c/audit/'+rel+'.mjs')).href)
  const {loadPublic,rehearsalPlan}=await load('bridge/plan')
  const {inspect,engines}=await load('commons/causal')
  const {requireClock}=await load('supplement/run')
  const api=await loadPublic()
  requireClock(api)
  if(api.missing.length||!api.byId)throw Error()
  let input=''
  process.stdin.setEncoding('utf8')
  for await(const chunk of process.stdin)input+=chunk
  const payload=JSON.parse(input)
  if(payload.op==='ready')return send({ok:true,denied:true,count:list.length})
  let ids=payload.ids
  if(payload.op==='invented'){
    const c=payload.config
    const roles=[{engine:c.engine,pattern:c.pattern},{world:c.world},{feel:c.feel,tempo:c.tempo}]
    ids=roles.map((_,i)=>'@independent-configuration-'+i)
    const byId=new Map(ids.map((id,i)=>[id,{id,i}]))
    const offer=(x,i)=>x.i===i?{mode:'rule',key:'fictitious',source:'artificial',reason:'test',
      rule:'artificial',limit:'synthetic only',...roles[i]}:null
    Object.assign(api,{byId,offer,plan:rehearsalPlan({byId,offer})})
  }else if(payload.op!=='default')throw Error()
  if(!Array.isArray(ids)||ids.length!==3||new Set(ids).size!==3||ids.some(x=>typeof x!=='string'))throw Error()
  // The signed H inspector invokes api.plan exactly once using a copy of the same original options.
  const original=api.plan
  let calls=0,selected=null
  api.plan=(...args)=>{
    if(++calls!==1)throw Error()
    const value=original(...args)
    if(Array.isArray(value?.selections)&&value.selections.length===3)
      selected=value.selections.map(s=>!s?'gap':s.mode==='custom'?'custom':s.proof?.decision==='veto'?'veto':
        s.proof?.decision==='confirm'?'confirm':s.proof?.decision!=='pass'?'pending':
        s.mode==='dossier'?'dossier':s.mode!=='rule'?'pending':s.measurement&&s.grade?'measured':
        s.confidence==='strong'?'strong':'other_rule')
    return value
  }
  const r=await inspect(ids,api)
  if(calls!==1)throw Error()
  const c=r.E?.layered?.config??r.D?.config
  r.I={selected}
  if(c&&!engines.includes(c.engine)){
    // New mechanisms may have a valid plan. An interface exercise cannot fill a missing action contract.
    r.I.unregistered=true
    try{
      if(!/^[a-z][a-z0-9_-]{0,31}$/.test(c.engine))throw Error()
      const mod=await import(pathToFileURL(resolve('production/forge/'+c.engine+'/index.mjs')).href)
      const f=mod.createScene
      if(!f)throw Error()
      const {mounted,verifyReplay}=await load('bridge/clock')
      const {tapProbe}=await load('actions/drivers')
      const s=mounted(api,f,c,tapProbe,{cap:tapProbe.length})
      r.I.interfaceReplay=verifyReplay(api,f,c,s)
    }catch{r.I.interfaceError=true}
  }
  send({ok:true,row:r})
}
work().catch(stop)
