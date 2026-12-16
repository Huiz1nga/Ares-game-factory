// Review mode only. One live scene advances. Each view owns its render clock,
// backdrop and brush. Mirror the step into the clock, never into the game.
export function createPair(config, {create,decorate,craft,signal,still=false}){
  const {look,grade,tempo,...core}=config
  const scene=create(core)
  const art=craft(config,{still})
  const aid=signal(config)
  let applied=false
  const theatre=art&&{drawScene(ctx,game,t){
    applied=art.drawScene(ctx,game,t)
    return applied
  }}
  const mirror={draw:ctx=>scene.draw(ctx),snapshot:()=>scene.snapshot(),step(){},reset(){}}
  const base=decorate(()=>scene,true)(config)
  const review=theatre&&decorate(()=>mirror,true,theatre)(config)
  return {
    summary:art?.summary||'当前设备未启用第二构图',
    snapshot:()=>scene.snapshot(),
    ...(scene.audio?{audio:(...args)=>scene.audio(...args)}:{}),
    step(dt,input){review?.step(dt,input);return base.step(dt,input)},
    reset(){review?.reset();base.reset();applied=false},
    // Two independent surfaces. Never put a landscape or marker on top of play.
    drawBoth(a,b){
      if(a===b)throw Error('需要两块独立画布。')
      base.draw(a)
      if(review)review.draw(b)
      if(!applied)b.drawImage(a.canvas,0,0)
      return {applied,notice:aid?.read(scene.snapshot())?.text||''}
    }
  }
}
