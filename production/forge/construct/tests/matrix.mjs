import {createScene} from '../index.mjs'
import {makeDriver,plan,toward} from './replay.mjs'
import assert from 'node:assert/strict'
const types=['sweep','switch','pulse']
const dt=1/60
const choices=['left','right','up','down']
const blind=[
 ()=>({action:true}),
 t=>({action:t%3===0}),
 t=>({right:true,action:t%8===0}),
 t=>({[choices[[1,3,0,2][(t>>1)%4]]]:!(t%2),action:!(t%2)}),
 t=>({[choices[((t>>1)+1)%4]]:!(t%2),action:t%4===3}),
 t=>{
   // Scan across 7 columns and back, acting at every cell.
   const k=Math.floor(t/4)%28,i=k%14,r=Math.floor(k/14)
   if(t%4===0)return {action:true}
   if(t%4===2)return {[i===6||i===13?(r?'up':'down'):i<6?'right':'left']:true}
   return {}
 }
]
let failures=0
for(const pattern of types){
  let total=0,blindWins=0,max=0,longest=0
  const events=new Set()
  for(const world of ['ink','alpine','neon','dusk'])for(const feel of ['snap','flow','weight'])
    for(const target of [3,5,7])for(const difficulty of ['easy','normal','hard'])for(const seed of [1,4387,9999]){
      const cfg={engine:'construct',world,pattern,feel,target,difficulty,seed}
      const g=createScene(cfg),driver=makeDriver(cfg)
      const initial=g.snapshot()
      let s=initial,previous=0
      for(let i=0;i<4096&&s.status==='playing';i++){
        g.step(dt,driver(s,i));s=g.snapshot()
        if(s.event==='miss'||s.event==='empty'||s.event==='warn')throw Error(JSON.stringify([cfg,s]))
        if(s.stock<0||s.stock+s.built.length!==s.capacity||s.score<previous||s.score>previous+1)throw Error('invalid state')
        if(!s.remaining&&s.score>previous)events.add(s.event)
        previous=s.score
      }
      if(s.status!=='won'||s.score!==target)throw Error(JSON.stringify([cfg,s]))
      if(s.tick>max){max=s.tick;longest=cfg}
      g.reset();assert.deepEqual(g.snapshot(),initial)
      total++
      if(world==='ink')for(const spam of blind){
        g.reset()
        for(let n=0;n<1500;n++)g.step(dt,spam(n))
        if(g.snapshot().status==='won'){blindWins++;if(blindWins<3)console.log('blind example',cfg,blind.indexOf(spam))}
      }
    }
  console.log(pattern,total,'wins, longest seconds',max/60,'blind trials',total/4*blind.length,'blind wins',blindWins,'events',...events)
  failures+=blindWins
}
if(failures)process.exitCode=1
