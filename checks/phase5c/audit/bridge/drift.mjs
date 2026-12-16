// Diagnostics only. Never imported by either frozen reducer or used to replace an answer.
import {loadOne,must} from './plan.mjs'
import {mounted,verifyReplay} from './clock.mjs'

export async function diagnose(api,row){
  const c=row.plan?.config
  if(!c||!['story','pulse'].includes(c.engine)||!row.plan.eligible)return
  const m=await loadOne('production/forge/'+c.engine+'/index.mjs')
  must(m.hash===row.runtime&&m.api?.createScene,'source changed')
  const create=m.api.createScene
  if(c.engine==='pulse'){
    const keys={action:16,left:1,right:2}
    const r=mounted(api,create,c,s=>{
      if(!s.next)throw Error('chart missing')
      if(s.holding)return s.next.releaseInTicks>1?16:0
      return s.next.ticksUntil===1?keys[s.next.key]:0
    })
    const opening=create(c).snapshot()
    return {lane:'unscored-chart',phrase:opening.phrase,hitTarget:opening.goal,beatsForOne:opening.phrase,
      requestedTempo:c.tempo,actualRates:[...new Set(r.rateLog)],frames:r.wall.length,steps:r.actual.length,
      status:r.status,score:r.score,repeat:verifyReplay(api,create,c,r)}
  }
  const frames=[0,16,...Array(36).fill(0)]
  return {lane:'unscored-intent',observed:['flow','snap','weight'].map(feel=>{
    const config={...c,feel}
    const start=create(config).snapshot()
    const r=mounted(api,create,config,frames,{cap:frames.length,track:true})
    return {feel,confirmWindow:start.confirmWindow,firstReplyFrame:r.signal.findIndex(v=>v.at(-1)==='reply')+1}
  })}
}
