// Uses public positions only. Can be run against an embedded build or the module.
export function route(s,policy='spring',sprint=false){
  if(!s.next)return {}
  const branch=typeof policy==='string'?policy:policy[s.score]
  const {near,spring,goal}=s.next
  const before=branch==='spring'?!s.springs[s.score]:s.z<near.z-.1
  const to=before?(branch==='spring'?spring:near):goal
  const dx=to.x-s.x,dz=to.z-s.z,d=Math.hypot(dx,dz)
  if(!before&&d<.68)return {}
  const left=dx<0&&Math.abs(dx)>.41*Math.abs(dz)
  const right=dx>0&&Math.abs(dx)>.41*Math.abs(dz)
  const up=dz>0&&Math.abs(dz)>.41*Math.abs(dx)
  const down=dz<0&&Math.abs(dz)>.41*Math.abs(dx)
  return {left,right,up,down,action:sprint&&before&&d>2}
}
export function play(scene,policy='spring',sprint=false,record=null){
  let s=scene.snapshot()
  while(s.status==='playing'&&s.tick<5100){
    const input=route(s,policy,sprint)
    if(record)record(s,input)
    scene.step(1/60,input)
    s=scene.snapshot()
  }
  return s
}
