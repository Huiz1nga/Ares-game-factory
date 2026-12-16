// All scenarios use public button states and detached snapshots only.
export const tick=1/60
export function frames(h,n,input={}) {
  const events=[]
  for (let frame=1;frame<=n;frame++) {
    const type=h.step(tick,input)
    if (type) events.push({frame,type})
  }
  return events
}

export function tap(h,mode,index,id) {
  h.step(tick,{})
  return h.step(tick,{action:true,mode,index,id})
}

export function pull(h,index=0) {
  h.step(tick,{mode:'pull',index})
  const events=[]
  let frame=0
  for (const [count,action] of [[51,true],[12,false],[18,true],[12,false]]) {
    for (let i=0;i<count;i++) {
      frame++
      const type=h.step(tick,{action})
      if (type) events.push({frame,type})
    }
  }
  return events
}

export function grow(h,index) {
  for (let i=0;i<2;i++) {
    tap(h,'water',index)
    tap(h,'advance')
  }
}

// Drive the full season without mode/index shortcuts. A target of 7 requires
// both branch collection (12 fruit) and garden growth (the remaining 2).
export function season(createHarvest,target,difficulty) {
  const h=createHarvest({target,difficulty})
  const commands=[]
  const press=key=>{
    h.step(tick,{})
    const result=h.step(tick,{[key]:true})
    if (result) commands.push(result)
  }
  function select(mode,index=0) {
    const s=h.snapshot()
    const down=(s.modes.indexOf(mode)-s.modes.indexOf(s.mode)+s.modes.length)%s.modes.length
    for(let i=0;i<down;i++) press('down')
    if (mode==='pull'||['water','harvest'].includes(mode)) {
      const old=mode==='pull'?s.branch:s.plot
      for(let i=0;i<Math.abs(index-old);i++) press(index<old?'left':'right')
    }
    h.step(tick,{})
  }
  const act=(mode,index)=>{select(mode,index);press('action')}
  const deliveries=[]
  for(let batch=0;batch<target;batch++) {
    if(batch<6) {
      for(let index=batch*2;index<batch*2+2;index++) {
        select('pull',index)
        for(const [n,action] of [[51,true],[12,false],[18,true],[12,false]]) {
          for (const event of frames(h,n,{action})) commands.push(event.type)
        }
      }
    } else {
      for(let round=0;round<2;round++) {
        act('water',0)
        act('water',1)
        act('advance')
      }
      act('harvest',0)
      act('harvest',1)
    }
    act('process')
    act('deliver')
    deliveries.push(h.snapshot().score)
  }
  const {status,coins,round,inventory}=h.snapshot()
  const counts={}
  for (const command of commands) counts[command]=(counts[command]||0)+1
  return {target,difficulty,deliveries,status,coins,round,inventory,counts}
}

export function rehearsal(createHarvest) {
  const h=createHarvest()
  const fail=frames(h,90,{action:true})
  const progressAfterFailure=h.snapshot().tension.progressMs
  const retry=pull(h)
  for(let i=1;i<4;i++) pull(h,i)
  const fifth=tap(h,'pull',4)
  const kept=h.snapshot().branches[4]
  const soldId=h.snapshot().inventory.fruit[0]
  tap(h,'sell')
  const paid=h.snapshot().coins
  tap(h,'sell',undefined,soldId)
  const replay=h.snapshot().coins
  tap(h,'expand')
  const {capacity,coins}=h.snapshot()
  pull(h,4)
  const recovered=h.snapshot().inventory.fruit[0]
  const missing=tap(h,'process')
  grow(h,0)
  const dry=h.snapshot().plots[1].reason
  const ripe=h.snapshot().plots[0].stage
  tap(h,'harvest',0)
  const made=tap(h,'process')
  const double=tap(h,'process')
  const inventory=h.snapshot().inventory
  h.reset()
  grow(h,2)
  tap(h,'advance')
  tap(h,'advance')
  const overripe=h.snapshot().plots[2].reason
  h.reset()
  for(let i=0;i<3;i++) {
    h.step(tick,{})
    frames(h,90,{action:true})
  }
  const lost=h.snapshot().status
  h.reset()
  const restarted=h.snapshot().status
  const seasons=[]
  for(const difficulty of ['easy','normal','hard'])
    for(const target of [3,5,7]) seasons.push(season(createHarvest,target,difficulty))
  return {tension:{fail,progressAfterFailure,retry},capacity:{fifth,kept,paid,replay,capacity,coins,recovered},
    water:{ripe,dry,overripe},process:{missing,made,double,inventory},lost,restarted,seasons}
}
