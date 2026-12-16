// 调用者传入与分支一致的可信工厂。只新建演练局，两档复用同一串按键，不读作者输入。
export function comparisonRuns(factory,cfg){
  if(typeof factory!=='function'||!cfg||cfg.composition||cfg.challenge||cfg.tempo&&cfg.tempo!=='steady'||
    !Number.isInteger(cfg.seed)||cfg.seed<1||cfg.seed>9999||![3,5,7].includes(cfg.target)||
    !['easy','normal','hard'].includes(cfg.difficulty)||!['alpine','ink','neon','dusk'].includes(cfg.world))return null
  const {engine,pattern,seed,target,world,difficulty}=cfg
  if(!(engine==='pulse'&&pattern==='pulse'||engine==='duel'&&['pulse','sweep','switch'].includes(pattern)))return null
  const start=feel=>factory({engine,pattern,seed,target,world,difficulty,feel,tempo:'steady'})
  function test(caseName,keys){
    const outcomes=['flow','snap'].map(feel=>{
      const a=start(feel)
      for(const k of keys)a.step(1/60,k)
      const s=a.snapshot()
      return engine==='pulse'?{feel,score:s.score,hits:s.hits,perfect:s.perfect,misses:s.misses,last:s.last,early:s.earlyTicks}:
        {feel,score:s.score,dodges:s.dodges,misses:s.misses,reason:s.reason,buffer:s.bufferFrames,leap:s.jumpFrames}
    })
    return {caseName,keys,outcomes}
  }
  if(engine==='pulse'){
    const a=start('snap'),{next,earlyTicks}=a.snapshot()
    function pulse(name,early,hold=false){
      const onset=next.start-early
      const keys=Array.from({length:next.start+earlyTicks+3},(_,i)=>({action:hold?i+1>=onset:i+1===onset}))
      return test(name,keys)
    }
    return [pulse('early',earlyTicks+1),pulse('tooEarly',earlyTicks+3),pulse('onBeat',0),pulse('heldFromPickup',next.start-1,true)]
  }
  function duel(name,lead,lateMove){
    const reference=start('snap'),keys=[]
    let stop=800,previousPhase=''
    for(let i=0;i<stop;i++){
      const s=reference.snapshot(),k={}
      if(s.phase==='cue'&&(!lateMove||s.remaining<=11)&&!s.airborne&&s.lane!==s.goal)k[s.goal>s.lane?'right':'left']=true
      if(s.phase==='flight'){
        if(previousPhase!=='flight'){
          stop=i+s.remaining+Math.max(32,s.earlyWindow+s.lateWindow+2)
          if(s.requiredAim)k[s.requiredAim>0?'right':'left']=true
        }
        if(s.remaining===lead+1)k.action=true
      }
      previousPhase=s.phase
      keys.push(k)
      reference.step(1/60,k)
      if(s.phase==='miss'&&stop===800)return null
    }
    return stop===800?null:test(name,keys)
  }
  const tests=[duel('early',6,false),duel('tooEarly',10,false),duel('onCue',0,false)]
  if(pattern==='pulse')tests.push(duel('lateMove',0,true))
  return tests.every(Boolean)?tests:null
}
