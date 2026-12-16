// 输入序列下标从 0 起，第 t 步读取索引 t-1。两路均从公开配置新建，不写游戏状态。
const insist=(ok,msg)=>{if(!ok)throw new TypeError(msg)}
const fields=['engine','pattern','feel','world','seed','target','difficulty']
const bit=m=>Number.isInteger(m)&&m>=0&&m<32
const keys=['left','right','up','down','action']
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function stepKeys(game,m){
  insist(bit(m),'按键掩码应为 0 至 31')
  game.step(1/60,Object.fromEntries(keys.map((key,i)=>[key,Boolean(m&(1<<i))])))
}
export function summary(s){
  return {tick:s.tick,status:s.status,score:s.score,lives:s.lives,free:s.available,
    selected:s.selected,pending:s.commands.map(q=>[q.cmd,q.id,q.at]),
    crew:s.crew.map(p=>[p.line,p.eta]),docked:s.lanes.map(x=>x.workers),
    hint:s.control,event:s.event,window:[s.window.id,s.window.need,s.window.due],
    last:s.closed.at(-1)??null,orders:s.dispatches}
}
const projections={
  cue:s=>[s.hint,s.pending,s.selected],
  cost:s=>[s.free,s.crew.map(([line])=>line),s.orders],
  dock:s=>s.docked,
  payoff:s=>[s.score,s.lives,s.status],
}
const copy=p=>JSON.parse(JSON.stringify(p))
// 只允许把一个步号的一位按键翻转。后续掩码原封不动，包含所有松开步。
// 直接记录共同时间范围内的差异，先结算的一路不接收新输入或伪造额外的静止步。
export function compareTurn(factory,config,input,{at,toggle=16,until=input.length}={}){
  insist(typeof factory==='function'&&config?.engine==='dispatch'&&config.pattern==='pulse','仅适配云集日顺风模式')
  insist(fields.every(k=>Object.hasOwn(config,k))&&Object.keys(config).length===fields.length,'七项标准配置')
  insist((Array.isArray(input)||input instanceof Uint8Array)&&input.length<=14400,'输入应为不超过 14400 步的数组')
  const tape=Array.from(input)
  insist(tape.every(bit),'需要每步完整输入')
  insist(Number.isInteger(at)&&at>=1&&at<=until&&Number.isInteger(until)&&until<=tape.length,'超出复盘范围')
  insist([1,2,4,8,16].includes(toggle),'只能变更一个按键')
  const a=factory({...config}),b=factory({...config})
  try{
    let left=a.snapshot(),right=b.snapshot()
    insist(a!==b&&left.tick===0&&left.status==='playing'&&fields.every(k=>left[k]===config[k])&&same(left,right),'初始状态不一致')
    let before,edited,postEdge
    const delta={cue:null,cost:null,dock:null,payoff:null}
    let sharedEnd=0
    for(let t=1;t<=until;t++){
      const A=left.status==='playing',B=right.status==='playing'
      if(!A&&!B)break
      if(t===at){
        insist(A&&B&&same(left,right),'分支前局面不一致')
        before=summary(left)
      }
      const m=tape[t-1],n=t===at?m^toggle:m
      if(A){stepKeys(a,m);left=a.snapshot();insist(left.tick===t,'原路步号异常')}
      if(B){stepKeys(b,n);right=b.snapshot();insist(right.tick===t,'新路步号异常')}
      if(t<at){
        insist(left.status==='playing'&&right.status==='playing','切点前已经结算')
        continue
      }
      if(A&&B){
        sharedEnd=t
        const x=summary(left),y=summary(right)
        if(t===at)edited={a:x,b:y}
        if(t===at+1)postEdge={a:m&~tape[at-1],b:m&~(tape[at-1]^toggle)}
        for(const [kind,pick] of Object.entries(projections))
          if(!delta[kind]&&!same(pick(x),pick(y)))delta[kind]={tick:t,delay:t-at,a:pick(x),b:pick(y),...(kind==='payoff'?{arrivals:[x.last,y.last]}:{})}
      }
    }
    insist(before&&edited,'切点前已经结算')
    const prior=tape[at-2]??0,m=tape[at-1],n=m^toggle
    const x=summary(left),y=summary(right)
    const finished=x.status!=='playing'&&y.status!=='playing'
    const verdict=!finished?'incomplete':x.status!==y.status?'reversed':delta.payoff?'same-outcome':'same-payoff'
    return copy({at,toggle,until,original:m,changed:n,edge:{a:m&~prior,b:n&~prior},postEdge:postEdge??null,before,edited,delta,sharedEnd,end:{a:x,b:y},verdict})
  }finally{a.dispose?.();b.dispose?.()}
}
