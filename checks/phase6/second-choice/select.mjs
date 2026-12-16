import {profiles,byId,plan} from '../../../studio/forge/all.mjs'
import {records} from '../../../library/live-catalog.mjs'
import {arrangements} from '../../../studio/forge/arrange.mjs'
import {sideRoute,revise,entryKey} from '../../../studio/forge/refine.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {describeMechanism} from '../../../library/decision-contracts/index.mjs'
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {controlScheme} from '../../../studio/forge/runtime.mjs'
const file=f=>new URL(f,import.meta.url)
const sha=x=>createHash('sha256').update(x).digest('hex')
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
let state=1937107
const r=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
const draw=()=>{let x=new Set();while(x.size<3)x.add(profiles[Math.floor(r()*profiles.length)].id);return [...x]}
const kind=(v,i,route)=>!route?'none':route.index===i?'same':!v[i].direct?'gap':v[i].plan.selections[0].key===route.key?'orig':v[i].plan.config.engine===route.action.engine?'branch':'change'
const library=new Map(records.map(o=>[o.id,o]))
const overview={first:{},other:{}},repeats=[], stats={}, groups=new Map()
const count=key=>stats[key]=(stats[key]||0)+1
const size=12000
for(let t=0;t<size;t++){
 const ids=draw(),v=arrangements(ids)
 for(const [i,x] of v.entries()){
  const route=sideRoute(v,i),k=kind(v,i,route),first=i===0
  const cat=(first?'first':'other')+'-'+k+'-'+(route?.changed?'edit':'default')
  count(cat)
  if(!route||!x.direct)continue
  const dest=v[route.index], u=x.plan.rows[0],w=dest.plan.rows[0]
  const summaries=[u,w].map(y=>!!library.get(y.id).summary)
  const same=u.id===w.id
  const bucket=first?k==='same'?'same':k==='orig'?'repeat':k==='branch'?'branch':route.changed?'swapEdit':'swap':same&&k==='orig'?'held':null
  const p=x.plan,z=route.changed?revise(dest,new Map([[entryKey(dest.plan,0),route.key]])).plan:dest.plan
  assert.equal(z.status,'ready')
  assert.equal(z.selections[0].key,route.key)
  assert.deepEqual([...p.ids].sort(),[...z.ids].sort())
  const a=p.config,b=z.config
  const op=a.engine===b.engine&&a.pattern===b.pattern
  const visual=eq([a.world,a.grade,a.look],[b.world,b.grade,b.look])
  const feel=a.feel===b.feel&&(a.tempo||'standard')===(b.tempo||'standard')
  const fromScope=decisionScope(u,p.selections[0]),toScope=decisionScope(w,route.action)
  const verb=describeMechanism(a).verb===describeMechanism(b).verb
  assert.ok(['part','core'].includes(toScope.kind))
  assert.ok(i!==route.index||!op)
  const counts=overview[first?'first':'other']
  for(const [label,hit] of Object.entries({
    playable:true,sourceKept:same,orderKept:i===route.index,ownerMoved:!same,
    onlyOtherRoles:same&&op,labelReplacement:!same&&op,verbUnchanged:verb,sameOp:op,controlsEqual:eq(controlScheme(a),controlScheme(b)),
    configEqual:eq(a,b),visualChange:!visual,feelChange:!feel,bothChange:!visual&&!feel,
    repeatSameSettings:op&&visual&&feel,repeatHigherLabel:op&&['analogy','dossier'].includes(fromScope.kind),
    repeatFeel:op&&!feel,repeatVisual:op&&!visual,repeatTwo:op&&!visual&&!feel,repeatEdit:op&&route.changed,
    sameOwnerRoleSwap:same&&route.index!==i,reverse:route.index!==i&&!route.changed&&sideRoute(v,route.index)?.index===i,
    swapToEdit:!same&&route.changed,swapDirect:!same&&!route.changed,swapThree:p.ids.every((id,i)=>id!==z.ids[i]),
    noBriefBefore:!summaries[0],noBriefAfter:!summaries[1],bothSummaries:summaries.every(Boolean),
    [fromScope.kind+'→'+toScope.kind]:true
  }))if(hit)counts[label]=(counts[label]||0)+1
  if(first&&op)repeats.push({t,ids,edit:route.changed,key:route.key,fromScope:fromScope.kind,toScope:toScope.kind,visual,feel})
  if(!bucket)continue
  const row={t,ids,i,route:route.index,edit:route.changed,from:u.id,to:w.id,a:x.plan.selections[0].key,b:route.key,bucket,summaries}
  if(!groups.has(bucket))groups.set(bucket,[])
  groups.get(bucket).push(row)
 }
}

const selected=[],owners=new Set()
for(const [k,n] of Object.entries({branch:2,repeat:8,swapEdit:8,swap:10,same:12,held:4})){
  let remaining=n
  const priority=x=>x.summaries[1]*2+x.summaries[0]
  const pool=groups.get(k).sort((a,b)=>priority(b)-priority(a)||a.t-b.t)
  for(const x of pool){
    if(!remaining)break
    if(owners.has(x.to)||selected.some(y=>x.t===y.t))continue
    owners.add(x.to)
    selected.push(x)
    remaining--
  }
  assert.equal(remaining,0)
}
const keys=['studio/forge/refine.mjs','studio/forge/arrange.mjs','studio/forge/arrange-ui.mjs','studio/forge/refine-ui.mjs','studio/forge/runtime.mjs','studio/forge/lens/index.mjs','library/decision-contracts/index.mjs']
const sample={size,publicCount:profiles.length,orderHash:sha(JSON.stringify(profiles.map(p=>p.id))),hashes:Object.fromEntries(keys.map(x=>[x,sha(fs.readFileSync(file('../../../'+x)))])),stats,overview,repeats,selected}
const target=file('sample.json')
if(process.argv.includes('--new'))fs.writeFileSync(target,JSON.stringify(sample,null,2)+'\n',{flag:'wx'})
else assert.ok(eq(JSON.parse(fs.readFileSync(target,'utf8')),sample),'主线或目录已变化，保留旧结果，勿直接覆盖。')
console.log({size,stats,overview,selected:selected.length})

