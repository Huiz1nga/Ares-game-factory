import {mission,tick,upgrade} from '../field/game.mjs'
for(let route of [0,1])for(let t=0;t<8;t++){
 const s=mission(route,100)
 let marks=[],last=0
 for(let i=0;i<120*100&&s.phase==='play';i++){
  let tickn=i/120,walk=t>=3,dir=t>=6?Math.floor(tickn/1.75)%4:Math.floor(tickn/1.19)%4,phase=tickn%5
  if(s.wave!==last){last=s.wave;marks.push([tickn.toFixed(2),s.p.hp])}
  const melee=s.mobs.some(m=>m.kind==='knight'&&m.alarm>0&&m.alarm<.13)
  tick(s,{fire:t!==0,guard:t>=2&&melee&&(t!==5&&t!==7),x:walk?[1,0,-1,0][dir]:0,z:walk?[0,1,0,-1][dir]:0,dash:t===4&&i%504===70||t>=6&&i%495===100,dashHeld:t>=6&&i%495>100&&i%495<152},1/120)
  if(s.phase==='upgrade')upgrade(s,t%2)
 }
 console.log(route,t,s.phase,Math.round(s.elapsed),s.kills,s.counters,s.p.hp,JSON.stringify(marks))
}
