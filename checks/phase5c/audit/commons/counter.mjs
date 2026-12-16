// Extra negative transactions. Reads only studio code and synthetic live snapshots.
import {must,loadOne,same} from '../bridge/plan.mjs'
import {mounted,clockTrace,unpack} from '../bridge/clock.mjs'
import {boardDriver} from './boards.mjs'
import {checker} from './transactions.mjs'
import {shell} from '../supplement/run.mjs'
import {inspect} from './causal.mjs'
import {rehearsalPlan} from '../bridge/plan.mjs'
function scenario(api,f,c){
  const trigger=boardDriver(c),k=c.engine
  let finished=false,began=false,releasing=false,picked=false
  const command=s=>{
    if(finished)return 0
    if(releasing){releasing=false;return 0}
    if(s.move||s.pending||s.motionFrames||s.animating)return 0
    if(k==='merge'){
      if(picked)finished=true
      picked=true;releasing=true;return 16
    }
    if(k==='logic'){
      if(!s.turn)return trigger(s)
      finished=true;return 16
    }
    if(!began&&!s.score)return trigger(s)
    began=true
    releasing=true
    if(s.mode==='map')return 16
    if(s.options[s.tool]!=='remove')return 8
    finished=true;return 16
  }
  const r=mounted(api,f,c,command,{cap:1000,sampled:true})
  must(!r.drift.length&&finished,'negative transaction incomplete')
  const g=api.decorate(f)(c),check=checker(k),first=g.snapshot(),events=[]
  let s=first,m=0
  for(const mask of r.actual){
    const before=s
    g.step(1/60,unpack(mask));s=g.snapshot()
    const event=check(before,s,mask,m)
    if(event)events.push([event,before.score,s.score,s.money??null])
    m=mask
  }
  if(k==='logic')must(s.player===first.player&&s.turn===0&&s.rewinds===1&&events.at(-1)[0][0]==='undo','rewind')
  if(k==='merge')must(!s.moves&&!s.score&&!s.selection.length&&same(first.board,s.board),'cancel')
  if(k==='settle')must(events.at(-1)[0][0]==='remove'&&events.at(-1)[1]>s.score&&s.money>events.at(-2)[3],'demolition')
  return {config:c,events,score:s.score,screen:clockTrace(r)}
}
async function palette(api){
  const ids=['fiction-play','fiction-scene','fiction-response']
  const parts=[{engine:'merge',pattern:'pulse'},{world:'dusk',look:'paper',grade:['#203050','#706050','#bba077',56,39,25,-12],
    measurement:{digest:'b'.repeat(64),count:2}},{feel:'flow',tempo:'steady'}]
  const byId=new Map(ids.map((id,i)=>[id,{id,i}]))
  const offer=({i})=>({key:'item-'+i,mode:'rule',proof:{decision:'pass'},source:'synthetic',rule:'fixture',
    reason:'human-made test',limit:'no catalogue',...parts[i]})
  const base=rehearsalPlan({byId,offer})
  let plans=0
  const assemble=(a,b)=>{
    plans++
    const out=base(a,b)
    out.config.grade=out.selections[1].grade.slice()
    return out
  }
  const r=await inspect(ids,{...api,byId,offer,plan:assemble})
  must(plans===1&&r.D.status==='pending'&&r.E.layered&&r.E.first.score===5&&!r.plan.eligible,'layered preview')
  const rejected=await inspect(ids,{...api,byId,offer,plan:(a,b)=>{
    const p=assemble(a,b);p.config.grade[4]++;return p
  }})
  must(plans===2&&!rejected.E.layered&&!rejected.E.screen,'grade substitution')
  return {positive:r,negative:rejected.E,plans}
}
if(process.permission){
  must(!process.permission.has('fs.write')&&!process.permission.has('child'),'counter isolation')
  const api=await shell(),rows=[]
  for(const engine of ['merge','settle','logic']){
    const {api:{createScene}}=await loadOne('production/forge/'+engine+'/index.mjs')
    for(const pattern of ['sweep','switch','pulse']){
      const c={engine,pattern,world:'alpine',feel:'flow',tempo:'watch',seed:42,target:5,difficulty:'normal'}
      rows.push(scenario(api,createScene,c))
    }
  }
  console.log(JSON.stringify({rows,layer:await palette(api)}))
}
