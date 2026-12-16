// 整局逻辑步、接手后步数、海报相对步数、两路操作。原片与分支均为 60 Hz 输入。
// 方向键为 1 左、2 右、4 上、8 下，16 是动作。空分支沿用原片后续输入。
const taps=events=>base=>base.map((_,j)=>events[j+1]??0)
const edit=events=>(base,t)=>base.map((v,j)=>events[t+j+1]??v)
const hop=duration=>base=>base.map((m,i)=>i>=12+duration&&i<38?m&~16:m)
export const takes={
  'clip-11':[49,166,54,hop(6),hop(7)],
  'clip-10':[370,278,258,null,base=>base.map(m=>m|16)],
  'clip-27':[156,238,178,edit({325:16,333:0}),edit({319:16,333:0})],
  'clip-34':[339,172,140,null,edit({468:1})],
  'clip-47':[162,184,160,taps({23:1,35:16,85:16,129:1,142:16}),taps({35:16,85:16,129:1,142:16})],
  'clip-49':[1324,178,166,taps({36:2,130:16}),taps({31:16,70:16,109:16})],
  'clip-40':[94,212,142,taps({14:16,35:1,66:4,97:4,157:16}),taps({14:16,35:2,52:4,69:4,86:4,103:2,120:8,157:16})],
  'clip-52':[60,184,160,taps({12:1,41:8,70:8,99:4,128:1}),taps({12:2,31:2,50:8,69:8,88:4,107:4,126:2,145:2})],
}
export function split(id,masks){
  const [tick,steps,poster,...routes]=takes[id]
  const base=Array.from({length:steps},(_,i)=>masks[tick+i]??0)
  const [a,b]=routes.map(fn=>fn?fn(base,tick):base)
  return {tick,steps,poster,a,b}
}
