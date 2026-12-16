// 整局逻辑步、接手后步数、海报相对步数、两路操作。原片与分支均为 60 Hz 输入。
// 方向键为 1 左、2 右、4 上、8 下，16 是动作。空分支沿用原片后续输入。
const edit=events=>(base,t)=>base.map((v,j)=>events[t+j+1]??v)
export const takes={
  'clip-54':[642,258,244,null,edit({699:8})],
  'clip-57':[482,166,124,null,edit({535:1})],
}
export function split(id,masks){
  const [tick,steps,poster,...routes]=takes[id]
  const base=Array.from({length:steps},(_,i)=>masks[tick+i]??0)
  const [a,b]=routes.map(fn=>fn?fn(base,tick):base)
  return {tick,steps,poster,a,b}
}
