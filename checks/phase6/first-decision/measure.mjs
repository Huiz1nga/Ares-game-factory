import {advanceClock,clockRate,edgeBuffer} from '../../../studio/forge/runtime.mjs'
import {facts} from './facts.mjs'
import {input} from './recipes.mjs'
export function combine(tape){
 const out=[]
 for(let t=0;t<tape.length;t++){
   const key=tape[t]
   if(!key||key==='.')continue
   const prev=out.at(-1)
   if(prev&&prev[2]===key&&prev[0]+prev[1]===t)prev[1]++
   else out.push([t,1,key])
 }
 return out
}
export function execute(c,create,tape,n,screen=false){
 const g=create(c),keys=[],clock=edgeBuffer(),states=[],steps=[],ticks=[]
 let debt=0,award=0,tick=0,s=g.snapshot()
 const start=s.hint
 const record=()=>steps.push(JSON.stringify(facts(c,s)))
 record()
 for(let f=0;screen?f<n:tick<n;f++){
   if(f>=3600)throw Error('片段超过一分钟')
   const command=tape[screen?f:tick]||'.'
   keys.push(command)
   const a=input(command)
   const mask=+a.left+2*a.right+4*a.up+8*a.down+16*a.action
   clock.push(mask)
   const rate=clockRate(c,!!mask,award)
   award=Math.max(0,award-1000/60)
   const old=s.score
   debt=advanceClock(debt,rate/60,dt=>{
     const bits=clock.take()
     if(s.status==='playing')g.step(dt,{left:!!(bits&1),right:!!(bits&2),up:!!(bits&4),down:!!(bits&8),action:!!(bits&16)})
     s=g.snapshot()
     tick++
     record()
   })
   if(old<s.score)award=124
   states.push(steps.at(-1))
   ticks.push(tick)
 }
 return {keys,start,states,ticks,steps,s}
}
export function build(c,create,r){
 const n=Math.max(r.a.length,r.b.length)+r.settle
 const load=t=>execute(c,create,t,n)
 const a=load(r.a),b=load(r.b)
 const len=Math.max(a.keys.length,b.keys.length)
 const [x,y]=[a,b].map(v=>execute(c,create,v.keys,len,true))
 const first=x.keys.findIndex((k,t)=>y.keys[t]!==k)
 // Require a stable difference through the end on both screen and game clocks.
 function since(u,v){
    let i=Math.min(u.length,v.length)-1
    while(i>=0&&u[i]!==v[i])i--
    return i+1<Math.min(u.length,v.length)?i+1:-1
 }
 const effect=since(x.states,y.states)
 const step=since(x.steps,y.steps)
 const duration=effect>=0?len-effect:0,common=Math.min(x.steps.length,y.steps.length)-1
 const persisted=step>=0?common-step+1:0
 const result={frames:len,first,effect,step,duration,persisted,common,valid:first>=0&&effect>=first&&duration>=30&&persisted>=30,
    commands:[combine(x.keys),combine(y.keys)],start:x.start,initial:JSON.parse(x.steps[0]),
    atEffect:effect<0?null:[x,y].map(w=>JSON.parse(w.states[effect])),
    end:[x,y].map(w=>JSON.parse(w.states.at(-1))),
    matched:[x,y].map(w=>JSON.parse(w.steps[common]))}
 return {x,y,result}
}

