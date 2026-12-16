import {instrument} from './browser.mjs'
import {browser,program} from './headless.mjs'
import {join} from 'node:path'
import {existsSync,writeFileSync} from 'node:fs'
import {bytes,local,dir,sha,scene,runtime,finish} from './sources.mjs'

// The player adds its own mode field. Read the actual public scene under the player as well.
// No scoring or game input is modified.
export function captureState(code){
  const before='const mount=env.runtime.mountPlayer(root,v=>{'
  const created='const s=env.decorate(env.factory)(v)'
  const after='const {mode,...s}=mount.snapshot()'
  if(![before,created,after].every(x=>code.split(x).length===2))throw Error('unknown observer shape')
  return code.replace(before,'let underlying;'+before).replace(created,created+'; underlying=s')
    .replace(after,'const s=underlying.snapshot()')
}

function testActions(env,spec,engine){
  const {config,run,same}=instrument(env,spec,engine)
  // Exclude selected items, timers, text, screen flashes and style metadata. Keep motion or game state.
  const fields={
    aim:'x y vx vy captured misses',circuit:'tiles moves peak',collect:'turn board loose hp done',
    deck:'energy light spent generated plays hand',deduce:'proof errors lives',dispatch:'dispatches recalls transfers stock used',
    drive:'offset speed distance offRoad',duel:'hp lane jumps dodges attempts',fly:'x y z vx vy misses',idle:'coins ore crystals actions taps',
    jump:'x y jumps landings',logic:'player turn boxes lit',merge:'moves cleared board refills',
    pulse:'hits misses holding attempts lives',quest:'team x height jumps charges stamina',
    settle:'placed replaced removed money tiles',sport:'shots hp player velocity ball',
    stealth:'x y steps mail lives',story:'stock committed turns history',survive:'x y hp gold shield dash',
    tactics:'turn unit hp land foes',traverse:'x z fuel yaw dashes',workshop:'picked produced raw goods shipped rejected'
  }[engine].split(' ')
  const steps=[2,0,16,0,1,0,4,0,16,0,8,0,2,0,16,0,1,0]
  const input=Array.from({length:180},(_,i)=>steps[Math.floor(i/10)])
  const hold=Array.from({length:120},(_,i)=>i<40?2:i>=65&&i<98?1:i===50?16:0)
  const out=[]
  function feature(tape){
    if(tape.drift!==0)throw Error('clock drift')
    return tape.states.map(s=>{
      const raw=JSON.parse(s)
      return JSON.stringify(['score','status',...fields].map(k=>raw[k]??null))
    })
  }
  const diff=(x,y)=>{const n=x.findIndex((v,i)=>v!==y[i]);return n<0?(x.length===y.length?null:x.length+1):n+1}
  for(const pattern of spec.patterns){
    let previous
    for(const world of spec.worlds){
      const c={...config(pattern,world,'world'),tempo:'steady'}
      const live=run(c,input),state=feature(live)
      const idle=feature(run(c,input.map(()=>0)))
      const noConfirm=feature(run(c,input.map(v=>v&15)))
      const snap=feature(run({...c,feel:'snap'},hold)),weight=feature(run({...c,feel:'weight'},hold))
      let left=0
      const trace=live.states.filter((_,i)=>i%15===14).map(raw=>{
        const s=JSON.parse(raw)
        return [s.status,s.score,...fields.filter(k=>typeof s[k]==='number').map(k=>s[k])]
      })
      out.push({pattern,world,vsIdle:diff(state,idle),vsNoConfirm:diff(state,noConfirm),
        feel:diff(snap,weight),worldDifferent:previous?!same(previous,state):null,trace})
      previous=state
    }
  }
  return out
}

export async function motion(run,refs,faults){
  const path=dir(join(local,'actions')),results={}
  const code=captureState(instrument.toString()).replace('return {fixed,config,actions,create,wrap,same}','return {fixed,config,actions,create,wrap,same,run}')
  for(const slot of run.info.slots.filter(s=>s.key)){
    const {side,engine}=slot
    const src=refs.find(s=>s.tag===side)
    const key=sha([code,testActions.toString(),run.info.api,src.files[runtime],src.files[finish],src.files[scene(engine)]].join('|'))
    const record=join(path,key+'.json')
    try{
    let values
    if(existsSync(record))values=JSON.parse(bytes(record))
    else{
      values=await browser(program(src,engine)+'\n'+code+'\nreturn ('+testActions.toString()+')(env,'+JSON.stringify(run.info.spec)+','+JSON.stringify(engine)+')')
      if(values.length!==12)throw Error('action count')
      writeFileSync(record,JSON.stringify(values),{flag:'wx'})
    }
    if(values.length!==12)throw Error('action count')
    results[side+'/'+engine]=values
    }catch(e){if(!faults)throw e;faults.push({side,engine,error:e.message.slice(0,100),step:'motion'})}
  }
  return results
}

