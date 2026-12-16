// Use the real mountPlayer event loop with a deterministic, isolated keyboard & clock.
// Call synchronously inside a dedicated Node worker only. No user browser objects or HTTP requests.
import {must,same,digest} from './plan.mjs'
const keys=['left','right','up','down','action']
const codes=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
export const unpack=m=>Object.fromEntries(keys.map((k,i)=>[k,Boolean(m&1<<i)]))
export const pack=input=>keys.reduce((n,k,i)=>n+(input[k]?1<<i:0),0)
export function compress(row){
  const runs=[]
  for(const n of row)if(runs.at(-1)?.[0]===n)runs.at(-1)[1]++
  else runs.push([n,1])
  return runs
}
function element(){
  const t=new EventTarget()
  return Object.assign(t,{dataset:{},classList:{contains:()=>false,toggle(){}},focus(){},
    querySelectorAll:()=>[],replaceChildren(){},setAttribute(){},getContext:()=>({})})
}
function syntheticEnvironment(fn){
  const page=element(),win=element(),document=element(),elements=new Map()
  page.querySelector=k=>{
    if(!elements.has(k))elements.set(k,element())
    return elements.get(k)
  }
  let id=0,now=5000
  const callbacks=new Map()
  const env={document,window:win,navigator:{getGamepads:()=>[]},matchMedia:()=>({matches:true}),
    performance:{now:()=>now},requestAnimationFrame:f=>{callbacks.set(++id,f);return id},cancelAnimationFrame:i=>callbacks.delete(i)}
  const original=new Map()
  try{
    for(const [k,v] of Object.entries(env)){
      original.set(k,Object.getOwnPropertyDescriptor(globalThis,k))
      Object.defineProperty(globalThis,k,{configurable:true,value:v,writable:true})
    }
    return fn({page,
      key(code,down){
        const event=new Event(down?'keydown':'keyup',{cancelable:true})
        Object.defineProperty(event,'code',{value:code})
        win.dispatchEvent(event)
      },
      tick(ms){
        now+=ms
        must(callbacks.size===1,'no unique animation callback')
        const [k,f]=callbacks.entries().next().value
        callbacks.delete(k);f(now)
      }})
  }finally{
    for(const [k,v] of original)if(v)Object.defineProperty(globalThis,k,v)
    else delete globalThis[k]
  }
}

// Wall frames and 60 Hz simulation ticks are separate ledgers. A short tap can land on a frame with zero ticks.
export function mounted({mountPlayer,decorate,tempoRate,clockRate,advanceClock},factory,config,input,{cap=3600,ms=1000/60,track=false,sampled=false}={}){
  must(typeof mountPlayer==='function'&&typeof decorate==='function','shell unavailable')
  return syntheticEnvironment(({page,key,tick})=>{
    const actual=[],wall=[],ticks=[],awards=[],signal=[]
    const create=decorate(factory)
    let scene,prior=0,state,app,debt=0,awardMs=0,taps=0
    const rateLog=[],drift=[]
    try{
      app=mountPlayer(page,c=>{
        scene=create(c)
        return {...scene,draw(){},step(dt,values){
          must(Math.abs(dt-1/60)<1e-9,'non fixed timestep')
          if(scene.snapshot().status!=='playing')return
          actual.push(pack(values));scene.step(dt,values)
        }}
      },{...config})
      page.querySelector('[data-start]').dispatchEvent(new Event('click'))
      state=scene.snapshot()
      must(state.status==='playing','bad start')
      if(state.score>0)awardMs=124
      for(let t=0;t<cap&&state.status==='playing';t++){
        const m=sampled&&t>0&&ticks[t-1]===0?prior:typeof input==='function'?input(structuredClone(state),t):input[t]??0
        must(Number.isInteger(m)&&m>=0&&m<32,'bad wall mask')
        for(let i=0;i<5;i++)if((m^prior)&1<<i)key(codes[i],!!(m&1<<i))
        const before=actual.length,last=state.score
        taps|=m&~prior
        let predicted=0
        if(tempoRate&&advanceClock){
          const rate=(clockRate?clockRate(config,!!(m|taps),awardMs):tempoRate(config.tempo,!!(m|taps),awardMs))
          rateLog.push(rate)
          debt=advanceClock(debt,ms*rate/1000,()=>predicted++)
          awardMs=Math.max(0,awardMs-ms)
        }
        wall.push(m);prior=m;tick(ms)
        ticks.push(actual.length-before)
        state=scene.snapshot()
        if(tempoRate&&advanceClock&&predicted!==actual.length-before&&state.status==='playing')drift.push(t+1)
        if(actual.length!==before)taps=0
        if(state.score>last)awardMs=124
        if(last!==state.score)awards.push([t+1,actual.length,state.score])
        if(track)signal.push([state.score,state.cursor??state.selected??state.lane??null,state.turn??state.plays??state.hits??null,
          state.x??state.offset??null,state.y??state.z??null,state.phase??null])
      }
      return {wall,actual,ticks,awards,rateLog,drift,status:state.status,score:state.score,final:digest(state),signal}
    }finally{app?.destroy();scene?.dispose?.()}
  })
}

export function verifyReplay(api,factory,c,r){
  const replay=mounted(api,factory,c,r.wall,{cap:r.wall.length})
  return same(replay.actual,r.actual)&&same(replay.ticks,r.ticks)&&same(replay.awards,r.awards)&&replay.final===r.final
}
export function rates(rate,tempo){
  if(typeof rate!=='function')return null
  const rows=[]
  for(const active of [false,true])for(const awardMs of [0,16,80,200,500]){
    const value=rate(tempo,active,awardMs)
    must(Number.isFinite(value)&&value>=0&&value<=6,'bad tempo rate')
    rows.push({active,awardMs,value})
  }
  return rows
}
export function clockTrace(r){
  return {frames:r.wall.length,steps:r.actual.length,zero:r.ticks.filter(n=>n===0).length,multi:r.ticks.filter(n=>n>1).length,
    wall:compress(r.wall),actual:compress(r.actual),stepsPerFrame:compress(r.ticks),
    rates:compress(r.rateLog),drift:r.drift,awards:r.awards,final:r.final,status:r.status,score:r.score}
}

