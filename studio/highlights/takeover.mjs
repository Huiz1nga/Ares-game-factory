import {signature} from './model.mjs'
const names=['left','right','up','down','action']
export function takeOver(createScene,p,timeline,seconds){
  const t=timeline[p.id]
  if(!t||!Number.isFinite(seconds)||seconds<0||signature(p.recipe)!==t.sig||t.ids.join('/')!==p.ids.join('/'))throw Error('片段与原版不对应')
  const frame=Math.min(t.frames-1,Math.floor(seconds*30+.00001))
  const tick=t.firstTick+t.stride*frame
  if(!Number.isInteger(tick)||tick<0||tick>t.lastTick||tick>3600)throw Error('视频切点不匹配')
  const scene=createScene(p.config)
  let played=0
  for(const [mask,n] of t.runs){
    if(!Number.isInteger(mask)||mask<0||mask>31||!Number.isInteger(n)||n<1||n>3600)throw Error('无效操作片段')
    const input=Object.fromEntries(names.map((key,i)=>[key,Boolean(mask&(1<<i))]))
    for(let i=0;i<n&&played<tick;i++){scene.step(1/60,input);played++}
    if(played===tick)break
  }
  if(played!==tick)throw Error('缺少片段')
  return {scene,tick,frame}
}
