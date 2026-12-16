// Post-roll diagnostics. Recreate the official script from zero via public keys/clock.
// Inspect where a jump lands after the script has already ended. No state is written to a player.
import {changeRoles,plan} from '../../../studio/forge/all.mjs'
import {paired,alternatives} from '../../../studio/forge/compare.mjs'
import {makeDemo} from '../../../studio/forge/lens/index.mjs'
import {clockRate,advanceClock,edgeBuffer} from '../../../studio/forge/runtime.mjs'
import {decorate} from '../../../studio/forge/finish.mjs'
import {wrapGoal} from '../../../production/goals/index.mjs'
import {defaults,draw,prepare} from './samples.mjs'
import assert from 'node:assert/strict'

const {save,folder}=await prepare('timing')
const {cases,seed}=draw()
const rows=[]
for(const engine of ['quest','jump','duel','story','circuit','tactics','merge','collect','settle','deck','workshop','idle','logic']){
  const create=decorate(wrapGoal((await import('../../../production/forge/'+engine+'/index.mjs')).createScene))
  for(const c of cases.filter(c=>c.engine===engine)){
    const hands=[['snap','base'],['flow','base'],['weight','base'],['weight','think'],['flow','think'],['flow','watch'],['flow','relaxed'],['snap','quick']]
    for(const [feel,tempo] of hands){
      const pool=defaults.filter(r=>!c.recipe.ids.includes(r.id)&&r.available[2][0].feel===feel&&(r.available[2][0].tempo||'base')===tempo)
      const r=pool[c.config.seed%pool.length],ids=c.recipe.ids.slice()
      ids[2]=r.id
      const p=plan(ids,changeRoles(ids,c.recipe.ids,c.recipe.options))
      const cfg=p.config,d=makeDemo(cfg)
      const control=paired(create,cfg,alternatives(p,1)[0].plan.config,1)
      const game=create(cfg),buffer=edgeBuffer()
      let debt=0,award=0,s=game.snapshot()
      const log={i:c.i,engine,pattern:c.pattern,feel,tempo,reference:r.title,frames:d.frames,transitions:[]}
      const fields=engine==='duel'?['jumps','lane','airborne','queued']:
         engine==='story'?['phase','selected','confirming','cancelled','revisions']:
         ['jump','quest'].includes(engine)?['grounded','jumps','phase']:['cursor','selected','turn','presses']
      const signal=s=>Object.fromEntries(fields.filter(k=>s[k]!=null).map(k=>[k,s[k]]))
      const tape=(t,input)=>{
        const mask=(input.left?1:0)|(input.right?2:0)|(input.up?4:0)|(input.down?8:0)|(input.action?16:0)
        const prev=s
        buffer.push(mask)
        const rate=clockRate(cfg,!!mask,award)
        award=Math.max(0,award-1000/60)
        debt=advanceClock(debt,rate/60,dt=>{
          const k=buffer.take()
          game.step(dt,{left:!!(k&1),right:!!(k&2),up:!!(k&4),down:!!(k&8),action:!!(k&16)})
        })
        s=game.snapshot()
        if(s.score>prev.score)award=124
        if(JSON.stringify(signal(s))!==JSON.stringify(signal(prev)))log.transitions.push([t+1,signal(s)])
      }
      for(let t=0;t<d.frames;t++){
        tape(t,d.keys(t))
        control.step()
        assert.equal(d.metric(s),control.sides[0].metric)
      }
      log.end=d.metric(s)
      if(['quest','jump','duel'].includes(engine)){
        const air=()=>engine==='duel'?s.airborne:!s.grounded
        log.extra=0
        while(air()&&log.extra<180){
          tape(d.frames+log.extra,{})
          log.extra++
        }
        log.after=d.metric(s)
        if(log.extra)console.log(engine,c.pattern,feel,tempo,log.end,log.extra,log.after)
      }
      if(tempo==='base'&&['circuit','tactics','merge','collect','settle','deck','workshop','idle'].includes(engine)){
        const g=create(cfg)
        // Single 50ms press of the first direction in the official demo. No confirmation.
        const initial=g.snapshot(),first=Array.from({length:d.frames},(_,i)=>d.keys(i)).find(k=>k.left||k.right)
        for(let i=0;i<55;i++)g.step(1/60,i<3?first:{})
        const end=g.snapshot()
        log.tap=[initial.cursor??initial.selected,end.cursor??end.selected]
      }
      rows.push(log)
    }
  }
}
await save('timing.json',{seed,rows})
console.log(rows.length,folder)
