// 自定义体验试选。禁止将这份本机模拟作为任何来源证据。不会生成 rule、来源或资格。
export function landingChoice(createScene,config){
  if(typeof createScene!=='function'||!config||config.challenge||config.composition||
    config.engine!=='jump'||!['sweep','switch','pulse'].includes(config.pattern)||
    !Number.isInteger(config.seed)||config.seed<1||config.seed>9999||![3,5,7].includes(config.target)||
    !['ink','dusk','alpine','neon'].includes(config.world)||!['easy','normal','hard'].includes(config.difficulty)||
    (config.tempo!==undefined&&config.tempo!=='steady'))return null
  const {engine,pattern,world,difficulty,seed,target}=config
  const variants=['flow','snap']
  function measure(feel,tap){
    const actor=createScene({engine,pattern,world,difficulty,seed,target,feel,tempo:'steady'})
    let landing=null,state
    for(let step=1;step<=49;step++){
      actor.step(1/60,{action:step<=17||step===tap})
      state=actor.snapshot()
      if(state.status!=='playing')return null
      if(landing===null&&state.landings===1)landing=step
    }
    if(landing===null||tap>=landing||![1,2].includes(state.jumps)||
      (state.jumps===2&&state.jumpKind!=='buffer')||(state.jumps===1&&!state.grounded))return null
    return {feel,landing,earlyBy:landing-tap,jumps:state.jumps,buffered:state.jumpKind==='buffer'}
  }
  const trials=[36,39,45].map(tap=>({tap,outcomes:variants.map(f=>measure(f,tap))}))
  if(trials.some(({outcomes},i)=>outcomes.some((o,j)=>!o||o.buffered!==(i===2||i===1&&j===0))))return null
  return {needsConfirmation:true,kind:'author',question:'还没落地就按了下一跳，你希望能提前多久按？',
    options:[{feel:'flow',tempo:'steady',label:'早点按也能接着跳'},{feel:'snap',tempo:'steady',label:'更接近落地时再按'}],
    limit:'只演示本局原地连跳。两档都能提前按，太早两档都不接。换档也会改变跳高和横移。',trials}
}
