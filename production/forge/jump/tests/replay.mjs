// Test driver: only the public snapshot informs its five boolean inputs.
export function controls(s){
  const pad=s.platforms[s.platform]
  const dir=s.nextX>s.x?1:-1
  const distance=pad?(dir>0?pad.x+pad.width-s.x:s.x-pad.x):Infinity
  const jump=s.grounded&&s.platform===s.score&&distance<=42
  const dx=s.nextX-s.x
  const steer=dx-.105*s.vx
  return {left:steer<-4,right:steer>4,up:false,down:false,action:jump||(!s.grounded&&s.vy<0)}
}

export function play(scene,limit=900,trace){
  let s=scene.snapshot()
  for(let i=0;i<limit&&s.status==='playing';i++){
    const input=controls(s)
    if(trace)trace(s,input)
    scene.step(1/60,input)
    s=scene.snapshot()
  }
  return s
}
