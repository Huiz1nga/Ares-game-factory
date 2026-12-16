// 风铃夜市。时间单位为一次邀请。旧灯和本次受邀者同时送出一波。
export function festival(day=0) {
  const turn = Math.floor(day/2)%6
  const at = i => (i+6-turn)%6
  const bits = day%2 ? 14 : 7
  const need = Array.from({length:6},(_,i)=>1+((bits>>at(i))&1))
  return {day,need,veil:need.map((_,i)=>at(i)%3===0),lit:0,acts:[],help:false,state:'play',wave:0}
}
export function clue(s){
  const secret=s.need.findIndex((n,i)=>s.veil[i]&&n===2)
  return (secret+(s.day%2?5:1))%6
}
export function has(mask,i){return Boolean(mask & (1<<i))}
export function count(mask){let n=0;for(let i=0;i<6;i++) n+=+has(mask,i);return n}
export function neighbors(mask,i){return +has(mask,(i+1)%6)+ +has(mask,(i+5)%6)}
export function ring(s,i){
  if(s.state!=='play'||!Number.isInteger(i)||i<0||i>5||has(s.lit,i))return s
  const emit=s.lit|(1<<i)
  let lit=emit
  for(let j=0;j<6;j++)if(neighbors(emit,j)>=s.need[j])lit|=1<<j
  const acts=[...s.acts,i]
  return {...s,lit,acts,wave:lit^emit,state:lit===63?'won':acts.length===2?'lost':'play'}
}
export function reveal(s){return s.state==='play'&&!s.help?{...s,help:true}:s}
export function back(s){
  if(!s.acts.length)return s
  return s.acts.slice(0,-1).reduce(ring,reveal(festival(s.day)))
}
export function route(s){
  if(s.state!=='lost')return null
  const start=festival(s.day),first=s.acts[0]
  for(let i=0;i<=6;i++)for(let j=0;j<6;j++){
    const a=i===0?first:i-1
    if(ring(ring(start,a),j).state==='won')return [a,j]
  }
  return null
}
export function award(s){
  if(s.state!=='won')return ''
  const ending=s.acts.every(i=>s.need[i]===2)?'老铺领唱':'小巷合唱'
  return ending+' · '+(s.help?'排练章':'即兴章')
}
// --- FERRY ---
// 落潮邮渡。时间以秒计，水道全长为 1000 个逻辑单位。
export function ferry(day=0,guide=true){
  return {day,guide,phase:'ready',x:60,v:0,heavy:false,marks:0,boats:[],damage:0}
}
export function berth(s){
  const i=(Math.min(s.boats.length,3)+s.day)%4
  const left=[385,600,210,555][i],right=left+[335,348,290,306][i]
  return {left,right,gold:right-120}
}
export function drag(s){return s.heavy?225:440}
export function coast(s){return s.x+s.v*s.v/(2*drag(s))}
export function launch(s){return s.phase!=='ready'?s:{...s,x:60,v:0,phase:'hold'}}
export function letGo(s){return s.phase!=='hold'?s:{...s,phase:'coast'}}
export function cancel(s){return s.phase!=='hold'?s:{...s,phase:'ready',x:60,v:0}}
export function toggle(s){return s.phase==='ready'?{...s,guide:!s.guide}:s}
export function settle(s){
  const {left,right,gold}=berth(s)
  const x=Math.round(s.x + 1e-9)
  const grade=x<left||x>right?0:x>=gold?2:1
  const damage=s.damage+ +(grade===0),marks=s.marks+grade
  const boats=[...s.boats,{grade,x,heavy:s.heavy,left,right,gold}]
  const phase=damage===2?'lost':boats.length===4?(marks>=5?'won':'lost'):'ready'
  return {...s,x,v:0,damage,marks,boats,phase,heavy:grade===2}
}
export function move(s,t){
  if(!Number.isFinite(t)||t<=0)return s
  if(s.phase==='hold'){
    const a=375,cap=275,rise=Math.min(t,(cap-s.v)/a),v=Math.min(cap,s.v+a*rise)
    const x=s.x+s.v*rise+0.5*a*rise*rise+v*(t-rise)
    return {...s,v,x:Math.min(1000,x)}
  }
  if(s.phase==='coast'){
    const stop=s.v/drag(s)
    if(t>=stop-1e-10)return settle({...s,x:coast(s)})
    return {...s,x:s.x+s.v*t-0.5*drag(s)*t*t,v:s.v-drag(s)*t}
  }
  return s
}
