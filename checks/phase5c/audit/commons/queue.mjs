// D-independent test of sampled input. Fake DOM plumbing adapted from C. Real mountPlayer and scenes.
import {must,same,loadOne} from '../bridge/plan.mjs'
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
    setPointerCapture(){},removeAttribute(){},querySelectorAll:()=>[],replaceChildren(){},setAttribute(){},getContext:()=>({})})
}
function syntheticEnvironment(fn){
  const page=element(),win=element(),document=element(),elements=new Map()
  page.querySelector=k=>{
    if(!elements.has(k))elements.set(k,element())
    return elements.get(k)
  }
  const pads=keys.map(key=>{const b=element();b.dataset.key=key;return b})
  page.querySelector('.zcplay').querySelectorAll=q=>q==='[data-key]'?pads:[]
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
      touch(i,down){
        const event=new Event(down?'pointerdown':'pointerup',{cancelable:true})
        Object.defineProperty(event,'pointerId',{value:i+1})
        pads[i].dispatchEvent(event)
      },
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

function exercise(api,f,c,device,hz,line,mode='normal'){
  return syntheticEnvironment(({page,key,touch,tick})=>{
    const masks=[],counts=[],rates=[],deviations=[]
    let state,prior=0,start=0,debt=0,awardMs=0
    const send=(i,on)=>device==='keyboard'?key(codes[i],on):touch(i,on)
    const click=name=>page.querySelector('[data-'+name+']').dispatchEvent(new Event('click'))
    const play=api.mountPlayer(page,config=>{
      state=api.decorate(f)(config)
      return {...state,draw(){},step(dt,v){
        must(Math.abs(dt-1/60)<1e-8,'queue step')
        masks.push(pack(v))
        state.step(dt,v)
      }}
    },c)
    try{
      click('start')
      if(mode==='between'){
        for(let n=0;n<2;n++){send(4,true);send(4,false)}
      }
      if(mode==='reset'||mode==='pause'){
        send(4,true);tick(2);send(4,false)
        must(masks.length===0,'unexpected setup step')
        if(mode==='reset')click('reset')
        else{click('pause');click('start');debt=.002*api.clockRate(c,true,0)}
      }
      const ms=1000/hz
      let maxBacklog=0
      const frontier=[],sampled=[]
      for(let i=0;i<Math.ceil(2.2*hz);i++){
        const raw=line[i]??0
        if(raw!==prior){
          for(let j=0;j<5;j++)if((raw^prior)&1<<j)send(j,!!(raw&1<<j))
          frontier.push(raw)
        }
        if(mode==='between'&&i===0)frontier.push(16,0,16,0)
        prior=raw
        maxBacklog=Math.max(maxBacklog,frontier.length)
        const rate=api.clockRate(c,!!raw,awardMs)
        rates.push(rate)
        // Independently integrate the finite elapsed-time budget; do not call the candidate edge buffer.
        debt+=Math.min(.1,ms*rate/1000)
        const predicted=Math.min(6,Math.floor((debt+1e-10)*60))
        debt-=predicted/60
        for(let j=0;j<predicted;j++)sampled.push(frontier.length?frontier.shift():sampled.at(-1)??0)
        const before=state.snapshot().score
        tick(ms)
        counts.push(masks.length-start)
        if(masks.length-start!==predicted)deviations.push(i+1)
        awardMs=state.snapshot().score>before?124:Math.max(0,awardMs-ms)
        start=masks.length
      }
      const s=state.snapshot()
      const stateEnd=c.engine==='story'?{phase:s.phase,selected:s.selected,actor:s.actor,history:s.history.length,score:s.score}:
        c.engine==='idle'?{taps:s.taps,bursts:s.bursts,charge:s.charge,score:s.score}:{tick:s.tick,bpm:s.bpm}
      const outcome=['pause','reset'].includes(mode)?!masks.some(Boolean):mode==='between'?s.taps===2:
        c.engine==='story'?s.phase==='choice'&&!s.history.length&&s.selected===1:
        c.engine==='idle'?s.taps===2&&s.bursts===1:s.bpm===100&&rates.every(n=>n===1)
      return {c,device,hz,line,mode,maxBacklog,actual:compress(masks),expected:compress(sampled),counts:compress(counts),
        rates:compress(rates),deviations,stateEnd,order:same(masks,sampled),outcome}
    }finally{play.destroy()}
  })
}
export async function matrix(api){
  const rows=[]
  for(const engine of ['story','idle','pulse']){
    const f=(await loadOne('production/forge/'+engine+'/index.mjs')).api.createScene
    const config={engine,world:'ink',pattern:'pulse',feel:'weight',tempo:engine==='story'?'relaxed':'think',seed:42,target:5,difficulty:'normal'}
    for(const hz of [30,60,120])for(const device of ['keyboard','touch']){
      const test=(line,mode)=>rows.push(exercise(api,f,config,device,hz,line,mode))
      if(engine==='story'){
        test([16,2]);test([16,0,0,2]);test([],'pause');test([],'reset')
      }else if(engine==='idle'){
        test([16,0,0,16,0,0,18]);test([16,0,0,0,16,0,0,0,18]);test([],'between')
      }else test([16,0,2,0])
    }
  }
  return {rows,total:rows.length,order:rows.filter(x=>x.order).length,clock:rows.filter(x=>!x.deviations.length).length,
    outcome:rows.filter(x=>x.outcome).length}
}
