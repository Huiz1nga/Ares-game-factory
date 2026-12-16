import {contract} from './contract.mjs'

// 只允许传入本地可信的原有场景工厂。对照创建新局，不注入正在游玩的局面。
// 每条教程复用同一份输入。跟随操作分别用两档产生轨迹，两档都重放彼此的输入。
const short=x=>Math.round(x*1000)/1000
export function contrast(factory,config,relation){
  const spec=contract(relation)
  if(typeof factory!=='function'||!spec||!config||config.challenge||config.composition||
    spec.scene!==config.engine+'.'+config.pattern||!Number.isInteger(config.seed)||config.seed<1||config.seed>9999||
    !['ink','dusk','alpine','neon'].includes(config.world)||!['easy','normal','hard'].includes(config.difficulty)||
    ![3,5,7].includes(config.target))return null
  const {engine,pattern,world,difficulty,seed,target}=config,dt=1/60
  const start=feel=>factory({engine,pattern,world,difficulty,seed,target,feel,tempo:'steady'})
  const pair=[spec.feel,spec.other]
  function path(feel){
    const actor=start(feel),keys=[]
    for(let k=0;k<300;k++){
      const s=actor.snapshot()
      if(s.status!=='playing'||s.score>0)break
      const x=s.subject.x-s.x,y=s.subject.y-s.y
      const command={left:x< -4,right:x>4,up:y< -4,down:y>4,action:s.ready}
      actor.step(dt,command)
      keys.push(command)
    }
    return {kind:'track',reference:feel,keys}
  }
  function turn(n,reverse){
    return {kind:reverse?'reverse':'release',n,keys:Array.from({length:n+24},(_,k)=>k<n?{right:true}:reverse?{left:true}:{})}
  }
  function hold(n,duration){
    return {kind:'hold',n,keys:Array.from({length:duration},(_,k)=>k<n?{action:true}:{})}
  }
  function compare(trace,feel){
    const actor=start(feel),init=actor.snapshot()
    let high=0,furthest=0,brake=null,same=null,peak=0,first=null,ready=null,aligned=0,late=null
    const {keys,n}=trace
    for(let k=0;k<keys.length;k++){
      actor.step(dt,keys[k])
      const s=actor.snapshot()
      if(k+1===n)same=s
      if(k+1===n+8)late=s
      if(engine==='aim'){
        if(s.aligned)aligned++
        if(s.ready&&ready===null)ready=k+1
      }else if(engine==='jump'||engine==='survive'){
        if(k===0)first=s.vx
        if(k>=n&&s.vx<=0&&brake===null)brake=k+1-n
        high=Math.max(high,init.y-s.y)
        furthest=Math.max(furthest,s.x-init.x)
      }else if(engine==='drive')peak=Math.max(peak,Math.abs(s.steering))
    }
    const s=actor.snapshot()
    if(engine==='aim')return {feel,aligned,ready,score:s.score,missed:s.misses}
    if(engine==='sport')return {feel,power:short(s.power),shots:s.shots}
    if(engine==='drive')return {feel,peak:short(peak),afterRelease:short(late.steering)}
    if(trace.kind==='hold')return {feel,height:short(high)}
    return {feel,initialSpeed:short(first),beforeReverse:short(same.vx),framesToNonpositive:brake,
      travel:short(furthest),grounded:s.grounded??null}
  }
  let traces
  if(engine==='aim')traces=pair.map(path)
  else if(engine==='drive')traces=[turn(10,false)]
  else if(engine==='sport')traces=[hold(16,17),hold(17,17)]
  else if(engine==='survive')traces=[turn(10,true)]
  else if(relation==='height')traces=[hold(2,36),hold(36,36)]
  else if(relation==='redirect'){
    const t=turn(10,true)
    t.keys.forEach(k=>k.action=true)
    traces=[t]
  }else traces=[turn(18,true),turn(pattern==='pulse'?21:23,true)]
  return traces.map(t=>({...t,outcomes:pair.map(f=>compare(t,f))}))
}
