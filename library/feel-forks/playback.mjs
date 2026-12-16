// Fixed 60 Hz screen-time tape. Use the studio clock and its real input
// queue. One screen frame need not advance exactly one game step.
import {makeDemo} from '../../studio/forge/lens/index.mjs'
import {advanceClock,clockRate,edgeBuffer} from '../../studio/forge/runtime.mjs'

export const feels=['flow','snap','weight']
const buttons=['left','right','up','down','action']
const mask=k=>buttons.reduce((m,b,i)=>m|(k[b]?1<<i:0),0)
const unpack=m=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
export function tapeFor(c){
 const demo=makeDemo(c)
 if(!demo)return null
 const tape=Array.from({length:demo.frames},(_,i)=>mask(demo.keys(i)))
 const intervals=[]
 for(const [i,key] of buttons.entries()){
  let start=-1
  for(let j=0;j<=tape.length;j++){
    if(tape[j]&(1<<i)){if(start<0)start=j}
    else if(start>=0){intervals.push([start,j,key]);start=-1}
  }
 }
 if(!intervals.length)return null
 return {demo,tape,intervals:intervals.sort((a,b)=>a[0]-b[0])}
}
// A separate counterfactual: same press times, release on the next
// screen frame. It is a one-frame button press, not a canvas tap.
export const taps=tape=>tape.map((v,i)=>v&~(tape[i-1]||0))
export function replay(create,c,tape,observe){
 const scene=create({...c}),buffer=edgeBuffer()
 let s=scene.snapshot(),debt=0,award=0,ticks=0,slow=0,stopped=null
 if(s?.status!=='playing')return null
 observe(s,0,0)
 for(let i=0;i<tape.length;i++){
   if(s.status==='playing'){
     const input=tape[i]
     const rate=clockRate(c,!!input,award)
     if(rate<1)slow++
     award=Math.max(0,award-1000/60)
     buffer.push(input)
     debt=advanceClock(debt,rate/60,dt=>{
       scene.step(dt,unpack(buffer.take()))
       ticks++
     })
     const next=scene.snapshot()
     if(next.score>s.score)award=124
     s=next
     if(s.status!=='playing')stopped=i+1
   }
   observe(s,i+1,ticks)
 }
 return {ticks,slow,stopped,status:s.status}
}
