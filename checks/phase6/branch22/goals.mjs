import {choicesFor} from '../../../studio/highlights/portable/choice/index.mjs'
import {starts} from '../../../studio/highlights/portable/choice/start.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {factory} from '../../phase5c/playback.mjs'
import {writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const kit=batonKit(),result={synthetic:true,actualPlayers:0,episodes:[]}
export async function inspect(stage){
  const c=readRecipe(stage.recipe).config,{fork,goals,data}=choicesFor(c),create=await factory(c),point=stage.point
  const turn=fork.pick(create,c,kit,data,point)
  const list=goals.list({create,c,kit,fork,turn,point,extra:data.extra})
  return {c,create,point,turn,goals,data,fork,list}
}
for(const [id,stage] of Object.entries(starts)){
  const {c,create,point,turn,goals,data,fork,list}=await inspect(stage)
  assert.equal(turn.id,id);assert(turn.here)
  assert(list.length,id+' no goal')
  const record={id,engine:c.engine,from:point.end,goals:[]}
  assert.equal(goals.list({create,c,kit,fork,turn,point:{...point,end:'bad'},extra:data.extra}).length,0)
  assert.equal(goals.list({create,c,kit,fork,turn,point:{...point,runs:[[0,1]]},extra:data.extra}).length,0)
  const run=(g,tape)=>{
    const j=goals.judge(g),scene=turn.at()
    let result=null,checked=null
    for(const [m,k] of tape){
      const input=fork.frame(m)
      for(let t=0;t<k;t++){
        scene.step(1/60,input)
        const s=scene.snapshot(),r=j.step(s,input)
        if(checked)assert.deepEqual(j.read(),checked)
        if(!result&&['miss','won'].includes(r)){
          checked=j.read()
          result={r,at:checked.tick,score:s.score,marks:fork.marks(c,s),...(typeof s.fuel==='number'?{fuel:s.fuel}:{})}
        }
      }
    }
    return result||{r:j.read().result}
  }
  for(const g of list){
    const valid=t=>goals.clean(t,kit,c,point)
    assert.deepEqual(valid(g.ticket),g.ticket)
    for(const bad of [{v:2},{key:'html'},{key:'<x>'},{code:'wrong'},{from:'start'},{attempt:5},{key:['next']}])assert.equal(valid({...g.ticket,...bad}),null)
    assert.equal(goals.clean(g.ticket,kit,{...c,seed:c.seed+1},point),null)
    const extra=data.extra?.[g.key]
    const tests=[turn.tape[1],turn.tape[2],...(extra?[extra]:[])]
    const proof=tests.map(t=>run(g,t))
    const idle=run(g,[[0,1100]])
    assert.notEqual(idle.r,'won')
    assert.ok(proof.some(x=>x.r==='won'),id+' '+g.key)
    for(const [i,t] of tests.entries())assert.deepEqual(run(g,t),proof[i])
    record.goals.push({key:g.key,title:g.title,proof,idle})
  }
  result.episodes.push(record)
  console.log(id,record.goals.map(g=>g.key+' '+g.proof.map(p=>p.r+(p.at||'')).join(' / ')))
}
const file=new URL('../../../docs/pm/evidence/round22/goals.json',import.meta.url)
if(process.argv.includes('--record'))writeFileSync(file,JSON.stringify(result,null,2)+'\n',{flag:'wx'})
if(process.argv.includes('--verify'))assert.deepEqual(JSON.parse(readFileSync(file)),result)
