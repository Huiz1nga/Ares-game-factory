// This is the only part of the chooser required by a standalone game.
// The original is encoded by absence, including when importing older recipes.
export function compositionFor(c,value=c?.composition){
  if(c?.engine==='quest'){
    if(c.world==='ink'&&value==='waterwheel')return value
    if(c.world==='neon'&&value==='station')return value
  }
  return 'original'
}
export function withComposition(c,value){
  const next={...c}
  delete next.composition
  const key=compositionFor(c,value===undefined?'original':value)
  if(key!=='original')next.composition=key
  return next
}
export function composedPlan(plan,value){
  if(!plan?.config)throw Error('需要一份可试玩的配置。')
  const config=withComposition(plan.config,value),options={...plan.options}
  delete options.composition
  if(config.composition)options.composition=config.composition
  return {...plan,config,options}
}
function drawBase(base,ctx,scene,time){
  if(base?.drawScene)return base.drawScene(ctx,scene,time)
  scene.draw(ctx)
  base?.draw(ctx,scene.snapshot())
}
// Called once per instance, before guard/brush. Stage only the selected
// alternative, so a rejected draw can never leave a partial frame on screen.
export function compositionLayer(c,base,make,options={}){
  const key=compositionFor(c)
  if(key==='original')return base
  let chosen,surface,stage
  function drop(){
    if(surface){surface.width=1;surface.height=1}
    stage=surface=chosen=null
    options.onFallback?.(key)
    return base
  }
  try{
    chosen=make?.(c,{quality:options.quality,still:options.still})
    if(chosen?.drawScene&&typeof OffscreenCanvas==='function'){
      surface=new OffscreenCanvas(960,540)
      stage=surface.getContext('2d',{alpha:false})
    }
  }catch{}
  if(!stage)return drop()
  return {
    summary:chosen.summary,
    drawScene(ctx,scene,time){
      if(stage){
        let ok=false
        try{ok=chosen.drawScene(stage,scene,time)===true}catch{}
        if(ok){ctx.drawImage(surface,0,0);return true}
        // Do not retry a failed insertion every frame. The original draws
        // into the untouched destination, never advancing gameplay twice.
        drop()
      }
      drawBase(base,ctx,scene,time)
      return false
    }
  }
}
