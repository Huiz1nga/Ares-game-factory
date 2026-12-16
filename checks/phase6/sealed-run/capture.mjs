import {readFileSync} from 'node:fs'
import {browser} from './renderer.mjs'
import {bind} from './inline.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
import {vision} from './vision.mjs'
import {registry,tape,worlds,patterns,limits} from './register.mjs'
export const maxFrames=2700
const short=read('short.mjs')
const guide=read('feedback.mjs').replaceAll('s.cursorX','col(s.selected)').replaceAll('s.cursorY','row(s.selected)')
const policies=read('strategies.mjs').replace('export function decide(','function decide(')
function longTrial(app,c,budget){
  const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  const pack=v=>+v.left+2*v.right+4*v.up+8*v.down+16*v.action
  const unpack=m=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
  const root=document.createElement('div')
  document.body.append(root)
  let scene,presses=[],frames=0,paints=0,render=true
  const player=app.mountPlayer(root,cfg=>{
    scene=app.factory(cfg)
    return {...scene,step(dt,input){
      if(Math.abs(dt-1/60)>1e-9)throw Error('step')
      presses.push(pack(input));scene.step(dt,input)
    },draw(g){
      if(!render||frames%120!==0&&scene.snapshot().status==='playing')return
      const raw=JSON.stringify(scene.snapshot())
      scene.draw(g);paints++
      if(raw!==JSON.stringify(scene.snapshot()))throw Error('draw')
    }}
  },c)
  try{
    const command=[],snap=[],steps=[],progress=[],memory={}
    let drift=0,reset=true
    function run(mode){
      frames=0;presses=[];render=mode==='guide'
      playerStart(mode)
      let last=0,age=0,debt=0,peak=0
      const initial=scene.snapshot()
      if(initial.score!==0||initial.status!=='playing'||initial.target!==5)throw Error('initial')
      if(mode==='guide')snap[0]=JSON.stringify(initial)
      else if(snap[0]!==JSON.stringify(initial))reset=false
      const max=mode==='guide'?budget:command.length
      const scores=[]
      for(let i=0;i<max;i++){
        const before=scene.snapshot()
        if(before.status!=='playing')break
        const mask=mode==='guide'?decide(c,before,i,memory):mode==='repeat'?command[i]:0
        if(!Number.isInteger(mask)||mask<0||mask>31)throw Error('policy')
        if(mode==='guide')command.push(mask)
        for(let b=0;b<keys.length;b++)if((mask^last)&1<<b)
          window.dispatchEvent(new KeyboardEvent(mask&1<<b?'keydown':'keyup',{code:keys[b],cancelable:true}))
        last=mask
        const prior=presses.length
        let n=0
        debt=app.advanceClock(debt,1000/60*app.clockRate(c,!!mask,age)/1000,()=>n++)
        age=Math.max(0,age-1000/60)
        frames++;app.next()
        const s=scene.snapshot(),ticks=presses.length-prior
        if(!['playing','lost','won'].includes(s.status)||!Number.isInteger(s.score))throw Error('status')
        if(s.score>before.score)age=124
        if(ticks!==n)drift++
        if(mode==='guide'){snap.push(JSON.stringify(s));steps.push(ticks)}
        if(mode==='repeat'&&(steps[i]!==ticks||snap[i+1]!==JSON.stringify(s)))reset=false
        scores.push(s.score);peak=Math.max(peak,s.score)
      }
      const end=scene.snapshot()
      return {frames,status:end.status,score:end.score,peak,scores,events:presses}
    }
    function playerStart(mode){
      root.querySelector(mode==='guide'?'[data-start]':'[data-reset]').click()
    }
    const a=run('guide'),b=run('repeat'),idle=run('idle')
    reset=reset&&b.frames===a.frames&&JSON.stringify(a.events)===JSON.stringify(b.events)
    const game=app.factory(c),zero=app.factory(c),quiet=unpack(0)
    let replay=JSON.stringify(game.snapshot())===snap[0],at=0,lead=null,nonzero=0
    for(let i=0;i<a.frames;i++){
      for(let j=0;j<steps[i];j++){
        const k=a.events[at++]
        if(k)nonzero++
        game.step(1/60,unpack(k))
        if(zero.snapshot().status==='playing')zero.step(1/60,quiet)
      }
      if(JSON.stringify(game.snapshot())!==snap[i+1])replay=false
      if(lead==null&&i<idle.frames&&a.scores[i]>idle.scores[i]&&a.scores[i]>zero.snapshot().score)lead=i+1
    }
    const clock=drift===0,verified=clock&&replay&&reset&&!!nonzero&&paints>0
    const idleWin=idle.status==='won'||zero.snapshot().status==='won'
    return {frames:a.frames,steps:at,nonzero,paints,clock,reset,replay,verified,status:a.status,
      peak:a.peak,score:a.score,lead,idleWin,gain:verified&&lead!==null,win:verified&&!idleWin&&a.status==='won'&&a.score===5}
  }finally{player.destroy();root.remove()}
}
function wrapper(app,c,instructions,options,definition,patterns,worlds,budget){
  // No pixel, text, per-frame trajectory, source identity or answer leaves the page.
  const result={}
  try{
    const row=probe(app,[{config:c,input:instructions}],options,definition,patterns,worlds)[0]
    result.action=row.action.error?{error:'action'}:row.action
    const v=row.visual
    result.visual=v.error?{error:'visual'}:{strict:v.strict,legacy:v.legacy,reason:v.reason}
  }catch{result.error='short'}
  try{result.long=longTrial(app,c,budget)}catch{result.long={error:'long'}}
  return result
}
export async function capture(sources,c,work){
  const code=bind(sources,c.engine)+'\n'+[guide,policies,short,vision.toString(),longTrial.toString()].join('\n')+
    '\nreturn ('+wrapper.toString()+')(app,'+'...params'+')'
  return browser(code,work,[c,tape(c.engine,c.pattern),limits,registry[c.engine],patterns,worlds,maxFrames])
}
