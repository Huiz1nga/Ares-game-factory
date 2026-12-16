import {vision} from './vision.mjs'
import {bind,browser,js} from './offline.mjs'
import {registry,patterns,worlds,tape,limits} from './register.mjs'

// Public inputs only. No access to game-private state. Tests use the actual player's keyboard,
// edge buffer, display clock and reset button. Only rasterization between observations is skipped.
function probe(app,records,limits,registered,patterns,worlds){
  const stringify=JSON.stringify,same=(a,b)=>stringify(a)===stringify(b)
  const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space']
  const pack=i=>+i.left+2*i.right+4*i.up+8*i.down+16*i.action
  const unpack=m=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
  const rotate=(a,k)=>a[(a.indexOf(k)+1)%a.length]
  const reduce=s=>stringify(s,(k,v)=>typeof v==='string'&&k!=='status'?'#':v)
  const dimensions=['score','status',...registered.fields]
  const state=x=>stringify(dimensions.map(k=>x[k]??null))
  function play(c,input,{replay=false,draw=false,visual=false}={}){
    const root=document.createElement('section')
    document.body.append(root)
    let live,wall=0,drew=0,drawing=draw,renderError=false,masks=[]
    const player=app.mountPlayer(root,cfg=>{
      live=app.factory(cfg)
      return {...live,step(t,action){
        if(Math.abs(t-1/60)>1e-9)throw Error('step-duration')
        masks.push(pack(action))
        live.step(t,action)
      },draw(ctx){
        if(!drawing||![0,30,60,120,180,240,270].includes(wall))return
        const before=stringify(live.snapshot())
        try{live.draw(ctx);drew++}catch{renderError=true}
        if(before!==stringify(live.snapshot()))throw Error('draw-mutates')
      }}
    },c)
    try{
      function trace(again=false){
        let prior=0,debt=0,award=0,drift=0,peak=0
        wall=0;masks=[]
        root.querySelector(again?'[data-reset]':'[data-start]').click()
        const first=live.snapshot()
        if(first.status!=='playing'||first.score!==0||first.target!==5)throw Error('invalid-start')
        const states=[state(first)],raw=[stringify(first)],ticks=[],progress=[first.score]
        for(const mask of input){
          const before=live.snapshot()
          if(before.status!=='playing')break
          for(let i=0;i<5;i++)if((prior^mask)&(1<<i)){
            window.dispatchEvent(new KeyboardEvent(mask&(1<<i)?'keydown':'keyup',{code:keys[i],cancelable:true}))
          }
          prior=mask
          let expected=0
          const step=app.clockRate(c,!!mask,award)
          debt=app.advanceClock(debt,1000/60*step/1000,()=>expected++)
          award=Math.max(0,award-1000/60)
          const offset=masks.length
          wall++;app.next()
          const s=live.snapshot()
          if(s.score>before.score)award=124
          if(!Number.isInteger(s.score)||!['playing','won','lost'].includes(s.status))throw Error('outcome')
          ticks.push(masks.length-offset)
          if(ticks.at(-1)!==expected)drift++
          raw.push(stringify(s));states.push(state(s));progress.push(s.score)
          peak=Math.max(peak,s.score)
        }
        const end=live.snapshot()
        return {states,raw,ticks,masks,drift,peak,progress,status:end.status,score:end.score,started:!!masks.some(Boolean)}
      }
      const test=trace()
      if(replay){
        drawing=false
        const reset=trace(true)
        test.reset=same(test.raw,reset.raw)&&same(test.ticks,reset.ticks)&&same(test.masks,reset.masks)&&!reset.drift
        const game=app.factory(c)
        let index=0
        test.replayed=stringify(game.snapshot())===test.raw[0]
        for(let n=0;n<test.ticks.length;n++){
          for(let j=0;j<test.ticks[n];j++)game.step(1/60,unpack(test.masks[index++]))
          if(stringify(game.snapshot())!==test.raw[n+1])test.replayed=false
        }
      }
      test.draws=drew;test.renderError=renderError
      if(!visual)delete test.raw
      return test
    }finally{player.destroy();root.remove()}
  }
  function action(c,commands){
    const a=play(c,commands,{draw:true,replay:true})
    const still=commands.map(()=>0),idle=play(c,still)
    const remove=c.engine==='pulse'&&c.pattern==='switch'?3:16
    const without=play(c,commands.map(m=>m&~remove))
    const diff=(x,y)=>{
      const n=x.findIndex((v,i)=>v!==y[i])
      return n<0?(x.length===y.length?null:x.length+1):n
    }
    // Require evidence that active-minus-idle differs between settings. Do not count a changed
    // label, a different initial resource value, clock alone or a stationary underlying map.
    function effect(key,value){
      try{
        const alt={...c,[key]:value}
        const b=play(alt,commands),control=play(alt,still)
        if([a,idle,b,control].some(x=>x.drift))return {observed:null,reason:'clock'}
        // Pattern and feel use the recorded logic tape for all four legs as well as a
        // real display-clock replay. Tempo itself is evaluated on equal display time.
        const [u,v,x,y]=key==='tempo'?[a,idle,b,control]:
          [a,matched(c,a,0),matched(alt,a,31),matched(alt,a,0)]
        const n=Math.min(u.states.length,v.states.length,x.states.length,y.states.length)
        const changed=diff(a.states,b.states)
        if(changed===null)return {observed:false,firstStateDifference:null,stepsDiffer:!same(a.ticks,b.ticks)}
        for(let t=1;t<n;t++){
          if(u.states[t]===x.states[t])continue
          const [aa,ai,bb,bi]=[u,v,x,y].map(r=>JSON.parse(r.states[t]))
          for(let i=0;i<aa.length;i++){
            if(same(aa[i],bb[i]))continue
            const xa=!same(aa[i],ai[i]),xb=!same(bb[i],bi[i])
            const numeric=[aa[i],ai[i],bb[i],bi[i]].every(Number.isFinite)
            const changed=xa!==xb||numeric&&Math.abs((aa[i]-ai[i])-(bb[i]-bi[i]))>1e-6
            if(changed)return {observed:true,at:t,field:dimensions[i],stepsDiffer:!same(a.ticks,b.ticks)}
          }
        }
        return {observed:false,firstStateDifference:changed,stepsDiffer:!same(a.ticks,b.ticks)}
      }catch{return {observed:null,reason:'control-error'}}
    }
    function matched(cfg,source,mask){
      const game=app.factory(cfg)
      let at=0,done=false
      const values=[state(game.snapshot())],score=[0]
      for(const n of source.ticks){
        if(done)break
        for(let j=0;j<n;j++)game.step(1/60,unpack(source.masks[at++]&mask))
        const s=game.snapshot()
        values.push(state(s));score.push(s.score)
        done=s.status!=='playing'
      }
      return {states:values,progress:score}
    }
    const vsIdle=diff(a.states,idle.states),noAction=diff(a.states,without.states)
    const quiet=matched(c,a,0)
    const noInputSameSteps=diff(a.states,quiet.states),noActionSameSteps=diff(a.states,matched(c,a,31&~remove).states)
    const clock=![a,idle,without].some(q=>q.drift)
    const entered=a.started&&a.draws>1&&!a.renderError&&clock
    const trial=entered&&a.reset&&a.replayed&&vsIdle!==null&&noInputSameSteps!==null
    const wonFive=a.score===5&&a.status==='won'
    return {frames:a.ticks.length,steps:a.masks.length,pressed:a.masks.filter(Boolean).length,
      status:a.status,score:a.score,peak:a.peak,draws:a.draws,renderError:a.renderError,clock,reset:a.reset,replay:a.replayed,
      vsIdle,noAction,noInputSameSteps,noActionSameSteps,entered,trial,progress:trial&&a.progress.some((p,i)=>idle.progress[i]!=null&&quiet.progress[i]!=null&&p>idle.progress[i]&&p>quiet.progress[i]),
      wonFive,idleWin:idle.status==='won',verifiedWin:wonFive&&trial&&idle.status!=='won',
      pattern:effect('pattern',rotate(patterns,c.pattern)),feel:effect('feel',rotate(['flow','snap','weight'],c.feel)),
      tempo:c.tempo?effect('tempo',c.tempo==='steady'?'watch':'steady'):{observed:null,reason:'not-selected'}}
  }
  function picture(c){
    const turn={...c,world:rotate(worlds,c.world)}
    const masks=Array.from({length:60},(_,i)=>i<30?2:0)
    const a=play(c,masks,{visual:true}),b=play(turn,masks,{visual:true})
    const unknown=reason=>({legacy:null,strict:null,reason})
    if([a,b].some(r=>r.status!=='playing'||r.ticks.length!==60))return unknown('ended-before-frame')
    if(a.drift||b.drift||!same(a.ticks,b.ticks)||!same(a.masks,b.masks))return unknown('clock-or-input')
    const exact=same(a.raw,b.raw)
    const numeric=a.raw.every((s,i)=>s===b.raw[i]||reduce(JSON.parse(s))===reduce(JSON.parse(b.raw[i])))
    const v=vision(limits)
    try{
      function take(cfg,trace){
        const el=document.createElement('canvas');el.width=960;el.height=540
        const g=el.getContext('2d',{willReadFrequently:true})
        const game=app.factory(cfg)
        let at=0,ix=0
        return limits.frames.map(frame=>{
          while(at<frame){
            for(let j=0;j<trace.ticks[at];j++)game.step(1/60,unpack(trace.masks[ix++]))
            at++
          }
          if(stringify(game.snapshot())!==trace.raw[frame])throw Error('snapshot-mismatch')
          const f=v.grab(g,()=>game.draw(g))
          if(stringify(game.snapshot())!==trace.raw[frame])throw Error('draw-mutates')
          return f
        })
      }
      const x=take(c,a),y=take(turn,b)
      const stable=same(x,take(c,a))&&same(y,take(turn,b))
      const measured=v.compare(x,y)
      const matched=numeric&&stable
      return {...measured,steps:a.masks.length,stable,exact,numeric,legacy:stable?measured.legacy:null,
        strict:matched?measured.strict:null,reason:!stable?'unstable':!numeric?'world-state':measured.strict===null?'sparse':null}
    }finally{v.close()}
  }
  const run=(fn,stage)=>{
    try{return fn()}catch(e){return {error:stage+':'+String(e.message).slice(0,90)}}
  }
  return records.map(({config,input})=>({
    config,action:run(()=>action(config,input),'action'),visual:run(()=>picture(config),'visual')
  }))
}
export async function observe(files,configs){
  if(!configs.length||configs.some(c=>c.engine!==configs[0].engine))throw Error('one engine per job')
  const engine=configs[0].engine
  const records=configs.map(config=>({config,input:tape(engine,config.pattern)}))
  const code=bind(files,engine)+'\n'+vision.toString()+'\nreturn ('+probe.toString()+')(app,'+
    [records,limits,registry[engine],patterns,worlds].map(js).join(',')+')'
  return browser(code)
}
