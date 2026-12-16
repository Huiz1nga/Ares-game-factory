// T 是相对于整局的 60 Hz 逻辑步，视频 F0 为已执行 T 步的那个原片画面。
// 位掩码 1 左、2 右、4 上、8 下、16 确认。省略的一方延用原局接手后的操作。
const held=(...runs)=>()=>runs.flatMap(([mask,count])=>Array(count).fill(mask))
const taps=events=>base=>base.map((_,j)=>events[j+1]??0)
const edit=events=>(base,t)=>base.map((v,j)=>events[t+j+1]??v)
const sequence=(...masks)=>base=>base.map((_,i)=>i%18?0:masks[i/18]??0)
const vine=dir=>taps({10:4,24:4,38:dir,60:16,94:4,118:16})
const wire=(x,y)=>taps({14:16,48:x,74:16,104:y,134:16})

export const takes={
  'clip-09':[198,256,246,null,held([25,49],[17,30],[16,92],[22,50],[18,35])],
  'clip-13':[402,186,174,null,held([26,1],[10,59],[2,50],[18,1],[2,75])],
  'clip-16':[832,284,242,null,held([5,65],[4,25],[6,72],[4,38],[0,33],[5,51])],
  'clip-21':[962,158,138,null,edit({988:1})],
  'clip-23':[590,184,166,
    taps({14:8,46:16,86:2,128:16}),
    taps({12:2,26:2,46:16,74:1,88:1,102:1,116:1,140:16})],
  'clip-29':[310,184,146,vine(2),vine(4)],
  'clip-30':[354,184,162,wire(4,2),wire(1,1)],
  'clip-31':[611,170,130,edit({662:17}),null],
  'clip-32':[173,216,202,sequence(16,2,16,2,16,2,16,4,16),sequence(2,16,2,16,2,16,1,16,2,4,16)],
  'clip-33':[180,208,154,null,taps({8:1,18:1,28:1,38:1,48:4,58:4,68:4,78:4,88:1,98:1,108:1,118:1,128:8,138:16})],
  'clip-35':[116,198,150,taps({32:1,92:16}),taps({32:2,92:16})],
  'clip-38':[408,234,204,null,edit({418:2,473:2,475:2,587:2})],
  'clip-41':[224,216,158,sequence(1,16,8,16),sequence(8,2,16,16,1,8,16,16)],
}
export function split(id,masks){
  const [tick,steps,poster,...routes]=takes[id]
  const base=Array.from({length:steps},(_,i)=>masks[tick+i]??0)
  const [a,b]=routes.map(fn=>fn?fn(base,tick):base)
  return {tick,steps,poster,a,b}
}
