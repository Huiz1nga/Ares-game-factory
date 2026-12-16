import {createScene} from '../../../production/forge/pulse/index.mjs'
import {rules,packCut,openCut} from './index.mjs'
export {createScene}
export const revision='10fae0fb4687670f863ff4486d40a88b833078871dd454f1d94ab007c1df82f1'
export const base=Object.freeze({engine:'pulse',world:'dusk',pattern:'sweep',feel:'flow',difficulty:'hard',seed:608,target:3})
export const A=16
// 合成一局只剩最后一次机会的长音。只读公开谱面、命中数和体力。
export function lastNote(config=base){
  const rule=rules(config,revision,A)
  const s=createScene(config),history=[]
  try{
    for(let t=1;t<=7200;t++){
      const p=s.snapshot()
      if(p.status!=='playing')break
      const final=p.hits===p.goal-1
      const play=!final||p.lives===1
      if(final&&play&&p.holding){
        const {start,end}=p.next
        const lo=end-p.earlyTicks,hi=end+p.lateTicks
        const cut=lo-2
        // 保存到主动松开的前一步。原路线刻意早松一步。
        while(history.length<cut)history.push(A)
        return {rule,history,cut,start,lo,end,hi,show:Math.min(30,cut)}
      }
      const action=play&&t>=p.next.start&&t<p.next.end
      history.push(action?A:0)
      s.step(1/60,{action})
    }
    throw Error('未找到可接管的末音')
  }finally{s.dispose?.()}
}
export async function clip(p=lastNote(),offset=0){
  const tail=Array(offset).fill(A)
  return packCut(createScene,p.rule,[...p.history,...tail,0],{cut:p.cut+offset,show:p.show})
}
const view=({tick,status,score,hits,perfect,lives,last,lastDelta,holding})=>({tick,status,score,hits,perfect,lives,last,lastDelta,holding})
export function play(c,masks){
  const s=createScene(c.config)
  try{
    for(const mask of masks){
      if(s.snapshot().status!=='playing')break
      s.step(1/60,{action:mask===A})
    }
    return view(s.snapshot())
  }finally{s.dispose?.()}
}
export async function branch(p,token,release){
  const s=await openCut(createScene,p.rule,token)
  try{
    const t=s.state().snapshot.tick
    if(!Number.isInteger(release)||release<=t||release>p.hi+1)throw Error('松键不在试验区间')
    const waiting=s.arm(0)
    const before=s.state()
    if(waiting||!before.snapshot.holding||!s.arm(A))throw Error('接管点未对齐')
    for(let now=t+1;now<release;now++)s.sample(A)
    const result=view(s.sample(0).snapshot)
    const full=play(p.rule,s.exportFrames())
    if(JSON.stringify(full)!==JSON.stringify(result))throw Error('分支与从头重演不符')
    return result
  }finally{s.close()}
}
export async function matrix(){
  const rows=[]
  for(const feel of ['flow','snap','weight'])for(const difficulty of ['easy','normal','hard'])for(const seed of [1,608,9999]){
    const p=lastNote({...base,feel,difficulty,seed})
    const first=await clip(p),next=await clip(p,1)
    const answers=[]
    for(const n of [p.lo-1,p.lo,p.end,p.hi,p.hi+1])answers.push(await branch(p,first,n))
    const armed=[]
    for(const token of [first,next]){
      const s=await openCut(createScene,p.rule,token)
      try{
        const t=s.state().snapshot.tick
        for(let i=0;i<90;i++){
          if(s.arm(0)||s.sample(null).snapshot.tick!==t)throw Error('无输入自动推进')
        }
        armed.push([s.state().snapshot.tick,s.state().snapshot.status])
      }finally{s.close()}
    }
    const old=[play(p.rule,[...p.history,0]),play(p.rule,[...p.history,A,0])]
    const stale=play(p.rule,[...p.history,...Array(p.hi-p.cut+1).fill(A)])
    rows.push({feel,difficulty,seed,cut:p.cut,lo:p.lo,end:p.end,hi:p.hi,
      zeroDefault:old.map(s=>s.status),heldForever:stale.last,paused:armed,
      deliberate:answers.map(x=>[x.tick,x.status,x.last])})
  }
  return rows
}
export async function lab(){
  const p=lastNote(),file=await clip(p)
  const answers=[]
  for(let release=p.cut+1;release<=p.hi+1;release++)answers.push(await branch(p,file,release))
  const s=await openCut(createScene,p.rule,file)
  try{
    const prior=s.state().snapshot
    return {file,demo:{cut:p.cut,lo:p.lo,end:p.end,hi:p.hi,start:p.start,show:p.show,
      before:view(prior),answers,missingPast:play(p.rule,p.history.slice(-p.show))}}
  }finally{s.close()}
}
