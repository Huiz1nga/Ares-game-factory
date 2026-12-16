// Short, deterministic diagnostic. This distinguishes input from doing nothing.
// Neither a changed coordinate nor this test can certify fun or aesthetic quality.
import {confirmedDesign} from '../feedback/confirmed-design.mjs'
import {available} from '../../studio/forge/all.mjs'
import {makeDemo} from '../../studio/forge/lens/index.mjs'
import {advanceClock,edgeBuffer,clockRate} from '../../studio/forge/runtime.mjs'
import {decorate} from '../../studio/forge/finish.mjs'
import {withQuestArt} from '../../studio/forge/visual-choice/live/draw.mjs'
import {wrapGoal} from '../goals/index.mjs'
import {digest} from './plan.mjs'

const keys=['left','right','up','down','action']
export async function inputProbe(p){
  const c=p?.config
  if(!c||(!available.includes(c.engine)&&!confirmedDesign(p)))throw Error('没有可执行的玩法。')
  const engine=await import('../forge/'+c.engine+'/index.mjs')
  const create=decorate(withQuestArt(wrapGoal(engine.createScene)))
  const demo=makeDemo(c)
  if(!demo||!Number.isInteger(demo.frames)||demo.frames<1||demo.frames>900)throw Error('缺少可重复执行的输入样例。')
  function play(enabled){
    const game=create(c),edges=edgeBuffer(),states=[],metrics=[]
    const start=digest(game.snapshot())
    let debt=0,flash=0,firstPoint=null
    for(let t=0;t<demo.frames;t++){
      const pressed=enabled?demo.keys(t):{}
      const mask=keys.reduce((m,key,i)=>pressed[key]?m|(1<<i):m,0)
      const previous=game.snapshot(),rate=clockRate(c,!!mask,flash)
      flash=Math.max(0,flash-1000/60)
      edges.push(mask)
      debt=advanceClock(debt,rate/60,dt=>{
        if(game.snapshot().status!=='playing')return
        const bits=edges.take()
        const pad=Object.fromEntries(keys.map((key,i)=>[key,Boolean(bits&(1<<i))]))
        game.step(dt,pad)
      })
      const s=game.snapshot()
      if(!Number.isFinite(s.score))throw Error('得分不可用。')
      if(s.score>previous.score){flash=124;if(firstPoint===null)firstPoint=t+1}
      metrics.push(demo.metric(s))
      states.push(digest(s))
    }
    const end=game.snapshot()
    game.reset()
    return {reset:digest(game.snapshot())===start,start,trace:digest(states),metrics,firstPoint,score:end.score,status:end.status}
  }
  const idle=play(false),move=play(true),again=play(true)
  const reset=[idle,move,again].every(r=>r.reset&&r.start===move.start)
  const replay=move.trace===again.trace
  const changed=move.trace!==idle.trace
  const at=move.metrics.findIndex((v,i)=>v!==idle.metrics[i])
  const readable=at>=0
  const check=r=>({score:r.score,firstPoint:r.firstPoint,status:r.status,trace:r.trace})
  return {scope:'diagnostic',frequency:60,frames:demo.frames,guide:demo.guide,reset,replay,changed,readable,
    observation:readable?{frame:at+1,active:move.metrics[at],idle:idle.metrics[at]}:null,
    active:check(move),idle:check(idle),humanAcceptance:null,
    status:!reset||!replay?'failed':!changed||!readable?'inspect':'observed'}
}
