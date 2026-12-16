// The following functions are serialized into an isolated offline page, never into a product module.
export function instrument(env,spec,engine){
  const unpack=m=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
  const pack=x=>+x.left+2*x.right+4*x.up+8*x.down+16*x.action
  const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  const base=(pattern,world)=>({...spec.config,engine,world,pattern})
  const config=(pattern,world,style)=>{
    const [,look,grade]=spec.looks.find(a=>a[0]===style)
    return {...base(pattern,world),...(look?{look}:{}),...(grade?{grade:spec.grade.slice()}:{})}
  }
  const create=(style,c)=>{
    const mode=spec.looks.find(a=>a[0]===style)[3]
    if(mode==='guardOff'){
      if(!env.noGuard)throw Error('guardAdapterMissing')
      return env.noGuard(env.factory)(c)
    }
    return env.decorate(env.factory,mode)(c)
  }
  function run(c,tape){
    const root=document.createElement('div')
    document.body.appendChild(root)
    const ticks=[],actual=[],states=[]
    let last=0,debt=0,award=0,drift=0
    const mount=env.runtime.mountPlayer(root,v=>{
      const s=env.decorate(env.factory)(v)
      return {...s,draw(){},step(dt,input){
        if(Math.abs(dt-1/60)>1e-9)throw Error('stepDuration')
        actual.push(pack(input));s.step(dt,input)
      }}
    },c)
    try{
      root.querySelector('[data-start]').click()
      for(const mask of tape){
        const before=actual.length,prior=mount.snapshot()
        if(prior.status!=='playing')break
        for(let j=0;j<5;j++)if((last^mask)&1<<j){
          window.dispatchEvent(new KeyboardEvent(mask&1<<j?'keydown':'keyup',{code:keys[j],cancelable:true}))
        }
        last=mask
        const rate=env.runtime.clockRate(c,!!mask,award)
        let predicted=0
        debt=env.runtime.advanceClock(debt,1000/60*rate/1000,()=>predicted++)
        award=Math.max(0,award-1000/60)
        env.runtime.tick()
        const {mode,...s}=mount.snapshot()
        if(s.score>prior.score)award=124
        ticks.push(actual.length-before)
        if(ticks.at(-1)!==predicted)drift++
        states.push(JSON.stringify(s))
      }
    }finally{mount.destroy();root.remove()}
    return {ticks,actual,states,drift}
  }
  const fixed={ticks:Array(60).fill(1),actual:[...Array(30).fill(2),...Array(30).fill(0)]}
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  function actions(pattern,world){
    const c=base(pattern,world)
    const screen=run(c,fixed.actual)
    const control=Array.from({length:180},(_,i)=>[2,0,16,0,1,0,4,0,16,0,8,0,2,0,16,0,1,0][Math.floor(i/10)])
    const activity=run(c,control),idle=run(c,control.map(()=>0)),without=run(c,control.map(k=>k&15))
    const game=env.decorate(env.factory)(c)
    const replay=()=>{
      let pos=0
      const sequence=activity.ticks.map(n=>{
        for(let i=0;i<n;i++)game.step(1/60,unpack(activity.actual[pos++]))
        return JSON.stringify(game.snapshot())
      })
      return same(sequence,activity.states)
    }
    const matches=replay()
    game.reset()
    const reset=replay()
    const last=JSON.parse(activity.states.at(-1))
    // Keep only outcome events for the action comparison. Do not count a held key or elapsed time.
    const points=x=>x.states.map(t=>{const v=JSON.parse(t);return [v.status,v.score]})
    const diff=x=>!same(points(activity),points(x))
    return {screen,record:{pattern,world,steps:screen.actual.length,clockDrift:screen.drift+activity.drift+idle.drift+without.drift,
      matches,reset,wall:activity.ticks.length,score:last.score,status:last.status,vsIdle:diff(idle),vsNoAction:diff(without),
      commands:activity.actual.filter(Boolean).length,events:points(activity).flatMap(([status,score],i,a)=>
        !i||a[i-1][0]!==status||a[i-1][1]!==score?[[i+1,status,score]]:[])}}
  }
  function wrap(c,style,tape,onState){
    const s=create(style,c)
    let wall=0,step=0
    return {snapshot:()=>s.snapshot(),draw(ctx){
      if(onState)onState(wall,s.snapshot())
      return s.draw(ctx)
    },step(dt){
      const count=tape.ticks[wall++]
      if(!Number.isInteger(count))throw Error('short')
      for(let n=0;n<count;n++){
        const mask=tape.actual[step++]
        if(!Number.isInteger(mask))throw Error('invalid schedule')
        s.step(dt,unpack(mask))
      }
    }}
  }
  return {fixed,config,actions,create,wrap,same}
}

export function evaluate(env,spec,engine,geometry,selected,calibrate){
  const {fixed,config,actions,wrap,same}=instrument(env,spec,engine)
  const {measure,sampler,visualDifference}=geometry
  const out={actions:[],rows:[],calibrated:false}
  let select
  const take=sampler({[engine]:c=>select(c)},null,[],spec.frames)
  function fingerprint(a,b){
    return {structural:visualDifference(a.points,b.points),pixels:visualDifference(a.pics,b.pics)}
  }
  for(const pattern of selected){
    const results=spec.worlds.map(world=>actions(pattern,world))
    out.actions.push(...results.map(x=>x.record))
    for(const clock of ['fixed','screen']){
      const tapes=results.map(x=>clock==='fixed'?fixed:x.screen)
      const ref=spec.worlds.map(()=>[])
      for(const [style] of spec.looks){
        const pics=spec.worlds.map((world,j)=>{
          try{
            const c=config(pattern,world,style), tape=tapes[j]
            if(tape.ticks.length!==60)throw Error('short')
            let stateOK=true
            select=v=>wrap(v,style,tape,(i,s)=>{
              const state=JSON.stringify(s)
              if(style==='native'&&ref[j][i]===undefined)ref[j][i]=state
              if(ref[j][i]!==state||clock==='screen'&&i&&state!==tape.states[i-1])stateOK=false
            })
            const a=take(c),b=take(c)
            return {data:a,stable:same(a,b),stateOK}
          }catch(e){return {error:String(e.message).slice(0,100)}}
        })
        for(let j=0;j<4;j++){
          const next=(j+1)%4,x=pics[j],y=pics[next]
          const row={pattern,style,clock,world:spec.worlds[j],to:spec.worlds[next]}
          const err=x.error||y.error
          if(err){out.rows.push({...row,error:err});continue}
          const {structural,pixels}=fingerprint(x.data,y.data)
          const stable=x.stable&&y.stable
          const locked=same(tapes[j].ticks,tapes[next].ticks)&&same(tapes[j].actual,tapes[next].actual)
          out.rows.push({...row,stable,locked,stateOK:x.stateOK&&y.stateOK,
            structure:structural.distance,edges:pixels.distance,geometry:stable&&structural.changed&&pixels.changed})
        }
      }
    }
  }
  // One original unmodified measure() comparison per job, independently of the cached sampler.
  if(calibrate){
    const row=out.rows.find(r=>r.style==='deepGrade'&&r.clock==='fixed'&&r.world==='alpine'&&!r.error)
    if(row){
      const make=c=>wrap(c,row.style,fixed)
      const pair=[row.world,row.to].map(w=>config(row.pattern,w,row.style))
      const [x]=measure({[engine]:make},[pair],[],spec.frames)
      out.calibrated=x.geometryEffect===row.geometry&&x.stable===row.stable&&
        same(row.edges,x.pixels.distance)&&same(row.structure,x.structural.distance)
    }
  }
  return out
}

