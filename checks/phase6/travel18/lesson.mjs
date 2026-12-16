// A local training step. All movement, braking, scoring, refills, camera and
// drawing belong to the public production scene. Input is the sole write path.
const frame=m=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
export function approach(create,config,prefix){
  const scene=create({...config})
  for(const [mask,n]of prefix){
    const input=frame(mask)
    for(let t=0;t<n;t++)scene.step(1/60,input)
  }
  return scene
}
export function lesson(create,config,prefix){
  const scene=approach(create,config,prefix)
  const start=scene.snapshot(),goal=start.next.goal
  const distance=s=>Math.hypot(goal.x-s.x,goal.z-s.z)
  let phase='ready',steps=0,mask=0,first=null,release=null,attempt=0,repeat=0,last=null
  function press(bits=20,tape=0){
    if(phase==='ready'?bits!==20:phase!=='miss'||![4,8].includes(bits)||tape)return false
    if(!Number.isSafeInteger(tape)||tape<0||tape>3600)return false
    attempt++;mask=bits;steps=0;repeat=tape;phase='held';release=null
    return true
  }
  function lift(){
    if(phase!=='held'||repeat)return false
    if(!steps)step()
    if(phase!=='held')return false
    release=scene.snapshot()
    phase='coast'
    return true
  }
  function step(){
    if(phase!=='held'&&phase!=='coast')return
    const active=phase==='held'
    scene.step(1/60,frame(active?mask:0))
    const s=scene.snapshot()
    if(s.status==='lost'){phase='lost';return}
    if(active){
      steps++
      if(repeat&&steps===repeat){repeat=0;lift()}
      return
    }
    // Wait through the native lamp dwell, even if the avatar is already still.
    if(s.speed>1e-7||s.charging>0)return
    const hit=s.score>start.score
    const d=distance(s)
    last={steps,mask,releaseGap:goal.z-release.z,slide:Math.hypot(s.x-release.x,s.z-release.z),
      gap:goal.z-s.z,distance:d,outside:Math.max(0,d-start.capture),hit,score:s.score,tick:s.tick}
    if(!first)first=last
    phase=hit?'lit':'miss'
  }
  return {press,lift,step,draw:ctx=>scene.draw(ctx),read:()=>({
    phase,steps,mask,first,last,attempt,repeat,release,s:scene.snapshot(),start,goal
  })}
}
export function simulate(create,config,prefix,n){
  const trial=lesson(create,config,prefix)
  if(!n||!trial.press(20,n))throw Error('需要一次完整的按住和松开')
  for(let i=0;i<n+65;i++)trial.step()
  return trial.read()
}
export function windowFor(create,config,prefix){
  const hits=[]
  for(let i=1;i<=90;i++)if(simulate(create,config,prefix,i).first?.hit)hits.push(i)
  if(!hits.length||hits.at(-1)-hits[0]+1!==hits.length)throw Error('本局没有可连续标记的松手区间')
  return [hits[0],hits.at(-1)]
}
