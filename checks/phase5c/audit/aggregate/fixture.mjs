// Invented schema exercises only. No real products, scenes, catalogues, routes or subject identifiers.
const mark='e'.repeat(64)
const split=yes=>({distance:yes?[.25,.5,.03]:[.1,.2,.3],changed:yes})
const art=(ok=true)=>({stable:true,geometryEffect:ok,pixels:split(true),structural:split(ok)})
const alternative=(eventChange=false)=>({eventChange,drift:[],status:'playing',score:0,tickChange:0})
export function example(n){
  const type=(n-1)%20
  const clean={n,issues:[],hostile:'NEVER-RENDER-THIS',binding:{}}
  const mask=[false,false,type===17]
  if(type>=18)return {row:{...clean,issues:[type===18?{stage:'worker',code:'NEVER-RENDER-THIS'}:
    {stage:'batch',code:'orphan_claim'}]},affected:mask}
  const modes=type<4?['dossier','dossier','dossier']:type===4?['rule','rule','rule']:['dossier','rule','rule']
  if(type===5)modes[2]='custom'
  if(type>=6&&type<=8)for(let j=0;j<type-5;j++)modes[j]='gap'
  const blocked=modes.includes('gap')
  const claims=modes.map((mode,i)=>({role:['play','art','feel'][i],mode}))
  const roles=modes.map((mode,slot)=>({slot,mode,offer:mode==='gap'?null:mark,
    decision:mode==='gap'||type===9&&slot===1?null:type===10&&slot===1?'veto':type===11&&slot===2?'confirm':'pass'}))
  const p={...clean,A:'not_run',B:'not_run',plan:{status:blocked?'blocked':'ready',claims},D:{roles,issues:[]},
    E:{status:'pending',issues:[]}}
  const done=()=>({row:p,affected:mask})
  if(blocked||type===5||type===10){
    for(const x of roles)if(x.mode==='gap')p.issues.push({stage:'plan',code:'no_offer',slot:x.slot})
    return done()
  }
  const d=p.D,e=p.E
  d.bound=true;d.config={example:true};d.tentative=type===11?[2]:[]
  const frames=type===4?4000:120
  const trace={status:'won',score:5,steps:frames,frames,awards:[1,2,3,4,5].map(i=>[i*12,i*12,i])}
  const screen={...trace,actual:[[2,frames]],drift:[],repeat:true}
  const controls={idle:alternative(true),noAction:alternative(true),noDirection:alternative(true),reversed:alternative(true),
    pattern:alternative(),world:alternative(),feel:alternative(),tempo:alternative()}
  controls.pattern.eventChange=type!==12
  controls.feel.eventChange=type!==13
  if(type===14)controls.idle={...alternative(),score:5,status:'won'}
  const gates={clock:true,replayAndObjective:true,idle:type!==14,necessary:true,decision:true,pattern:type!==12,
    artTiming:true,feel:type!==13}
  Object.assign(e,{route:'B',control:controls,first:{...trace,repeat:true},triggered:type!==14,gates,
    overOriginalCap:type===4,status:'observed',controlSupported:Object.values(gates).every(Boolean),
    art:{screenWorld:type===16?{error:'incomplete'}:art(type!==15),lockedWorld:art()}})
  if(type===1){
    e.route='new_board';e.screen=screen;e.repeat=true
  }else if(type===2){
    e.route='D';d.screen=screen;d.repeat=true;d.resetReplay=true
  }else if(type===3){
    e.route='extended';d.preview={screen,action:{replay:true}}
  }else if(type===4){
    d.bound=false;d.config=null;e.layered={config:{example:true},tentative:[]}
    e.sidecar={screen,action:{replay:true}}
    p.issues.push({stage:'plan',code:'config_not_bound'})
  }else{
    p.screen=screen;p.action={replay:true,idle:'playing'};p.B='mechanical_replay'
  }
  return done()
}
export const examples=()=>Array.from({length:1000},(_,i)=>example(i+1))
