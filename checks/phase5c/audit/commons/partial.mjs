// Synthetic tapes or future sanitized effective input only. Does not receive a prior score, status, ordinal or decision.
import {change} from '../actions/events.mjs'
import {unpack} from '../bridge/clock.mjs'
import {must,clean,loadOne,digest} from '../bridge/plan.mjs'
async function partial({config,actual}){
  const {api:f}=await loadOne('production/forge/'+config.engine+'/index.mjs')
  const {api:brush}=await loadOne('studio/forge/finish.mjs')
  const g=brush.decorate(f.createScene)(config)
  const ctx={},events=[]
  let state=g.snapshot(),prev=0
  for(const [mask,count] of actual)for(let j=0;j<count;j++){
    const a=state
    must(a.status==='playing','unexpected tape tail')
    g.step(1/60,unpack(mask))
    state=g.snapshot()
    ctx.tick=(ctx.tick??0)+1
    ctx.action=!!(mask&16)
    ctx.edge=ctx.action&&!(prev&16)
    const actions=change(config.engine,a,state,ctx)
    if(actions.length)events.push([ctx.tick,actions,state.score])
    prev=mask
  }
  return {final:digest(state),events,status:state.status,score:state.score}
}
if(process.permission){
  must(!process.permission.has('fs.write')&&!process.permission.has('child'),'privileges')
  let text=''
  for await(const data of process.stdin)text+=data.toString()
  const out=[]
  for(const line of JSON.parse(text))try{out.push(await partial(line))}catch(err){out.push({error:clean(err)})}
  process.stdout.write(JSON.stringify(out))
}
