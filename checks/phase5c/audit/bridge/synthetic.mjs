import {one} from './join.mjs'
import {loadPublic,rehearsalPlan} from './plan.mjs'
import {parentPort} from 'node:worker_threads'
import {tempos} from './public.mjs'

const engines=['drive','jump','fly','traverse','survive','story','tactics','circuit','workshop','duel','deck','aim','collect']
export function fakeIds(i){
  // No title pool, aliases, recommendation or reserved material involved.
  const engine=engines[i%engines.length]
  const pattern=['sweep','switch','pulse'][Math.floor(i/13)%3]
  const world=['alpine','ink','dusk','neon'][Math.floor(i/39)%4]
  const look=['paper','tech','ocean'][Math.floor(i/156)%3]
  const feel=['flow','snap','weight'][Math.floor(i/468)%3]
  const tempo=tempos[(i+Math.floor(i/78))%tempos.length]
  return ['mock/'+engine+'/'+pattern,'mock/'+world+'/'+look,'mock/'+feel+'/'+tempo]
}
export function fakeApi(api,ids){
  const byId=new Map(ids.map((id,i)=>{
    const [,a,b]=id.split('/')
    const feature=i===0?{engine:a,pattern:b}:i===1?{world:a,look:b}:{feel:a,tempo:b}
    const v={...feature,mode:'rule',key:a+'.'+b,reason:'engine calibration',source:'memory:mock',
      limit:'no source credit',rule:'mock.'+i}
    return [id,{id,available:[0,1,2].map(j=>j===i?[v]:[])}]
  }))
  const env={...api,byId,offer:(row,i)=>row.available[i][0]}
  env.plan=rehearsalPlan(env)
  return env
}
export function compact(r){
  return {n:r.n,engine:r.plan?.config?.engine,eligible:r.plan?.eligible,A:r.A,B:r.B,
    result:r.screen?.status,frames:r.screen?.frames,steps:r.screen?.steps,
    score:r.screen?.score,replay:r.screen?.repeat,issues:r.issues}
}
if(parentPort){
  const api=await loadPublic()
  parentPort.on('message',async ids=>{
    const result=await one(0,ids,fakeApi(api,ids))
    // Pass no row number to the product. Keep just enough for synthetic regression and timing.
    parentPort.postMessage(compact(result))
  })
}

