import {createScene} from '../index.mjs'

export const sample={engine:'survive',world:'alpine',feel:'flow',pattern:'sweep',difficulty:'normal',seed:73,target:3}
export const dt=1/60
export function replay(config,control,limit=2400){
  const scene=createScene(config),inputs=[],events=[]
  let snap=scene.snapshot()
  for(let i=1;i<=limit&&snap.status==='playing';i++){
    const data=control(snap,i)
    const keys=['left','right','up','down','action'].filter(key=>data[key]).join('+')||'release'
    if(inputs.at(-1)?.keys===keys)inputs.at(-1).frames++
    else inputs.push({keys,frames:1})
    scene.step(dt,data)
    const after=scene.snapshot()
    if(snap.serial!==after.serial||snap.dodges!==after.dodges||snap.score!==after.score){
      const {score,hp,shield,dodges,event,x,y}=after
      events.push({frame:i,score,hp,shield,dodges,event:snap.serial===after.serial?'evade':event,x:+x.toFixed(2),y:+y.toFixed(2)})
    }
    snap=after
  }
  const {status,time,score,hp,shield,gold,wind,blocks,hits,dashes,dodges}=snap
  return {config,inputs,events,final:{status,time:+time.toFixed(3),score,hp,shield,gold,wind,blocks,hits,dashes,dodges}}
}
export function fixed(inputs){
  return (_,i)=>{
    for(const {keys,frames} of inputs){
      if(i<=frames)return Object.fromEntries(keys.split('+').filter(k=>k!=='release').map(k=>[k,true]))
      i-=frames
    }
    return {}
  }
}
// 仅观察公开快照。接近冲突时朝目标闪避，预留松手后的滑行距离。
export function steer(config,route='gold',useDash=true){
  const coast={flow:.06,snap:.025,weight:.17}[config.feel]
  return f=>{
    const kind=typeof route==='number'?(route&(1<<f.score)?'wind':'gold'):route==='mixed'?f.score%2?'wind':'gold':route
    const target=f.cores.find(c=>c.kind===kind)
    const dx=target.x-f.x,dy=target.y-f.y
    const d=Math.hypot(dx,dy)
    const x=dx-f.vx*coast,y=dy-f.vy*coast
    const t=Math.max(10,Math.min(25,.26*d))
    const threat=f.foes.some(e=>e.state!=='stun'&&e.state!=='arrive'&&
      Math.hypot(e.x-f.x,e.y-f.y)<(e.state==='rush'?92:63))
    return {left:x< -t,right:x>t,up:y< -t,down:y>t,action:useDash&&threat&&f.cooldown===0&&f.inv===0&&d>f.radius}
  }
}

export const guardian=[
  {keys:'right',frames:70},{keys:'left+up',frames:26},{keys:'up',frames:24},
  {keys:'left+down',frames:78},{keys:'left+down+action',frames:1},{keys:'left',frames:100}
]
export const breeze=[
  {keys:'left',frames:71},{keys:'right+up',frames:32},{keys:'up',frames:17},
  {keys:'right',frames:67},{keys:'right+action',frames:1},{keys:'right',frames:80}
]
export const noDash=script=>script.map(o=>({...o,keys:o.keys.replace('+action','')}))
