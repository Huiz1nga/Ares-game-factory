// Handheld simulation adapter. Only the bundled game runs. No remote code or user expressions.
(function (scope) {
  'use strict'
  // __ORIGINAL_SCENE__
  const runs = __ORIGINAL_TAPE__
  const keys = runs.flatMap(([m,n])=>Array(n).fill(m))
  const original = Object.freeze({engine:'traverse',world:'alpine',feel:'flow',pattern:'sweep',seed:171,target:5,difficulty:'normal'})
  const worlds = ['alpine','dusk','neon','ink']
  let cfg,game,replay=false,previous={x:0,z:0},flash=-100,cursor=0,loop=0
  function decode(m){return {left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)}}
  function reset(){
    game=createScene(cfg)
    previous={x:0,z:0}
    flash=-100
    cursor=0
  }
  function step(mask) {
    const a=game.snapshot()
    if(a.status!=='playing')return
    game.step(1/60,decode(mask))
    const b=game.snapshot()
    if(b.score!==a.score){previous=a.next.goal;flash=b.tick}
  }
  function config(data) {
    const c=typeof data==='string'?JSON.parse(data):data
    if(!c||typeof c!=='object'||Array.isArray(c)||Object.keys(c).length!==7||
      c.engine!=='traverse'||c.seed!==171||c.pattern!=='sweep'||c.difficulty!=='normal'||
      !worlds.includes(c.world)||!['flow','snap','weight'].includes(c.feel)||![3,5,7].includes(c.target))throw Error('仅接受已验证的雪峰巡灯配置。')
    return {...original,world:c.world,feel:c.feel,target:c.target}
  }
  function start(data,mode='play'){
    const agreed=config(data)
    if(!['play','handoff','replay','cut'].includes(mode))throw Error('无法识别的开场。')
    if(mode!=='play'&&Object.keys(original).some(k=>original[k]!==agreed[k]))throw Error('原高光仅适用于原版，从头开始可玩改版。')
    cfg=agreed;replay=mode==='replay';loop=0;reset()
    if(mode==='handoff'||mode==='cut'){
      const stop=mode==='handoff'?360:148
      for(let i=0;i<stop;i++)step(keys[cursor++])
    }
    return output()
  }
  function advance(ticks,mask){
    if(!Number.isInteger(ticks)||ticks<0||ticks>12||!Number.isInteger(mask)||mask<0||mask>31)throw Error('无效的操作')
    for(let i=0;i<ticks;i++) {
      if(replay&&cursor===keys.length){reset();loop++}
      step(replay?keys[cursor++]:mask)
    }
    return output()
  }
  function output(){
    const s=game.snapshot(), n=s.next, goal=n?n.goal:previous,refill=n?n.spring:previous
    const rock=n?n.rock:{x:0,z:-500,radius:0}
    const far=game.route[s.score+1]
    const v=[
      s.x,s.z,s.cameraX,s.cameraZ,goal.x,goal.z,refill.x,refill.z,
      rock.x,rock.z,rock.radius,s.score,s.speed,s.travel,s.tick/60,s.yaw,
      worlds.indexOf(cfg.world),s.fuel/s.capacity,s.dash,s.charging,
      previous.x,previous.z,(s.tick-flash)/60,n&&!s.springs[s.score]?1:0,
      960,540,s.status==='playing'?1:0,n?n.near.x:0,
      ...(far?[far.end.x,far.end.z,far.spring.x,far.spring.z,far.mid.x,far.mid.z,far.radius,far.near.x]:[0,0,0,0,0,0,0,0])]
    return {tick:s.tick,score:s.score,target:s.target,status:s.status,hint:s.hint,
      fuel:Math.ceil(s.fuel),blocked:s.blocked,loop:loop,values:v}
  }
  function draw(ctx,w,h){
    ctx.save();ctx.setTransform(w/960,0,0,h/540,0,0)
    try{game.draw(ctx)}finally{ctx.restore()}
  }
  // JavaScriptCore receives a single numeric input mask. Nothing is injected as JS source.
  scope.PocketTrail={original,start,advance,output,draw,
    startJSON:(data,mode)=>JSON.stringify(start(data,mode)),
    frameJSON:(ticks,mask)=>JSON.stringify(advance(ticks,mask))}
})(this)
