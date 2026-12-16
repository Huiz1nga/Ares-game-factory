import {stage,tap,blind,patterns,feels,configs,outcome} from './stage.mjs'
import {decode} from './deduce.mjs'

export function quickTaps(){
  const rows=[]
  for(const pattern of patterns)for(const feel of feels){
    const config={...configs('dispatch',pattern).next().value,feel,difficulty:'normal'}
    const attempts=[]
    for(const spacing of [2,4,6,8,10,12,14,18]){
      const g=stage(config)
      for(const key of ['left','action','right'])tap(g,key,null,spacing)
      g.wait(24)
      const s=g.snapshot()
      attempts.push({spacing,sent:s.dispatches,line:s.crew.find(p=>p.line>=0)?.line??null,event:s.event})
    }
    const help=stage(config)
    for(const key of ['action','action','left'])tap(help,key)
    const state=help.snapshot(),ui=help.view()
    tap(help,'up')
    const after=help.snapshot()
    const misleading=ui.labels.some(s=>s.includes('召回本岛艇'))&&!state.lanes[state.selected].assigned&&after.event==='empty'
    rows.push({pattern,feel,attempts,misleading,advice:state.control,actual:after.message})
  }
  return rows
}

// Mechanical sensitivity, not used to select a better loop or to change the primary denominator.
export function sensitivity(){
  const list=[]
  for(const [target,frames] of [[5,330],[5,390],[3,360],[7,360]]){
    let won=0
    const byDifficulty={easy:0,normal:0,hard:0}
    for(const config of configs('dispatch','switch')){
      if(blind({...config,target},'convoy',frames).status==='won'){
        won++;byDifficulty[config.difficulty]++
      }
    }
    list.push({target,frames,won,byDifficulty})
  }
  return list
}

// Check if the second line can be solved first and whether skipping the first leg is actually rejected.
export function orderProbe(config) {
  const g=stage(config), item=decode(g.view(),config.pattern)
  tap(g,'down')
  const here=g.view()
  const next=item.answer[1]
  if(here.selected!==next)tap(g,(here.selected+1)%3===next?'right':'left')
  tap(g,'action')
  const s=g.snapshot()
  return {secondFirst:s.proof[1]===next,blocked:s.proof.every(i=>i===-1)&&s.phase===0,
    charged:s.errors,feedback:s.feedback}
}

export function condition(config,original,recovered,extra) {
  if(config.engine==='deduce'){
    return {
      cases:original.items.length,
      signalCases:original.items.filter(it=>it.signal).length,
      spentAndRegained:recovered.health[0]===original.start.lives-1&&recovered.health[2]===original.start.lives,
      ...orderProbe(config)
    }
  }
  if(config.pattern==='pulse'){
    const current=extra(config,{preview:false})
    // After a change, wait 2.4 s before making each new group of assignments.
    const previewLate=extra(config,{delay:144})
    const currentLate=extra(config,{delay:144,preview:false})
    return {advanced:original.advances,current:outcome(current.end),
      previewLate:outcome(previewLate.end),currentLate:outcome(currentLate.end)}
  }
  return {fasterDespiteError:recovered.end.status==='won'&&original.end.status==='won'&&recovered.end.tick<original.end.tick}
}

