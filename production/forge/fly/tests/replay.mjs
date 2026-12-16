import {createScene} from '../index.mjs'

export const sample={engine:'fly',world:'alpine',feel:'flow',pattern:'sweep',difficulty:'normal',seed:73,target:5}
export const dt=1/60
// 只用可见目标方向和公开的速度信号，提前松杆抵消惯性，不写游戏状态。
export function steer(frame,feel,boost=false){
  const lag={flow:.09,snap:.04,weight:.35}[feel]
  const x=frame.dx-frame.vx*lag,y=frame.dy-frame.vy*lag
  return {left:x<-.72,right:x>.72,up:y>.56,down:y<-.56,action:boost}
}
export function replay(config,controller,maxFrames=3600){
  const scene=createScene(config)
  const gates=[],inputs=[]
  let snap=scene.snapshot()
  for(let i=0;i<maxFrames&&snap.status==='playing';i++){
    const input=controller(snap,i)
    const key=['left','right','up','down','action'].filter(k=>input[k]).join('+')||'release'
    if(inputs.at(-1)?.keys===key)inputs.at(-1).frames++
    else inputs.push({keys:key,frames:1})
    scene.step(dt,input)
    const next=scene.snapshot()
    if(next.gateIndex!==snap.gateIndex)gates.push({gate:snap.gate,frame:i+1,score:next.score,event:next.event})
    snap=next
  }
  return {config,inputs,gates,final:snap}
}

// 固定输入，不读取目标方向。每对为持续帧数与保持按下的键。
export const lesson=[
  [48,{left:true,up:true}],[168,{}],
  [24,{left:true,down:true}],[27,{down:true}],[189,{}],
  [24,{right:true,down:true}],[176,{}]
]
export function fixedInput(_,i){
  for(const [frames,keys] of lesson){
    if(i<frames)return keys
    i-=frames
  }
  return {}
}
