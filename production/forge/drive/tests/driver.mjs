// 外部输入控制器。只读公开快照，不改运行时、车辆或赛道。
export const base={engine:'drive',world:'alpine',feel:'flow',pattern:'sweep',difficulty:'normal',target:3,seed:1}
export const worlds=['alpine','dusk','neon','ink']
export const tick=1/60
export const buttons=(direction,action=false)=>({
  left:direction<0,right:direction>0,up:false,down:false,action
})

function steer(s,feel){
  const tau={flow:.30,snap:.238,weight:.40}[feel]
  const lead={flow:.29,snap:.20,weight:.43}[feel]
  const demand=s.curvature*s.speed*s.speed*tau-1.8*s.offset-s.lateralSpeed-lead*.28*s.speed*s.steering
  return demand<-.8?-1:demand>.8?1:0
}

// 返回可直接喂给浏览器的连续按键区间，单位为固定帧。
export function run(scene,config,mode='win'){
  let state=scene.snapshot(),input=buttons(0)
  const runs=[],scores=[]
  const reverse=state.hint.includes('右弯')?-1:1
  for(let i=0;i<3600&&state.status==='playing';i++){
    if(i%6===0){
      const dir=mode==='idle'?0:mode==='reverse'?reverse:steer(state,config.feel)
      const boost=mode==='fast'||(mode==='win'&&i%300<90)
      input=buttons(dir,boost)
      const previous=runs.at(-1)
      if(!previous||previous.dir!==dir||previous.boost!==boost)runs.push({dir,boost,frames:0})
    }
    runs.at(-1).frames++
    scene.step(tick,input)
    const next=scene.snapshot()
    if(next.score!==state.score)scores.push(next.score)
    state=next
  }
  return {state,runs,scores}
}
