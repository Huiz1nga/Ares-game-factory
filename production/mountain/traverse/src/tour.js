// The same five sections support three equipment rotations. No DOM, network, clock or random source.
export function stageFlight(lead) {
 const order=['ski','bike','board']
 const start=order.indexOf(lead)
 if(start<0)throw Error('未知出发装备')
 return [lead,order[(start+1)%3],order[(start+2)%3],'wing',lead]
}
export const short={ski:'双板',bike:'摩托',board:'单板',wing:'翼装'}
export const missions={ski:'蓄力空翻后稳稳落地',board:'压刃转弯过一道门',bike:'加满油门穿过一道门',wing:'俯冲穿过一个光环',finish:'冲刺段通过四道旗门'}
export const coaching={
 ski:'跳台前按住蓄力，飞起后松开，双板回正。',
 board:'入弯时按方向，让单板侧倾穿过旗门。',
 bike:'过门前按住油门至少半秒，方向对准门心。',
 wing:'近环时短按俯冲，下沉穿环，松手拉平。',
 finish:'来回穿四门，短按转向，提前回正。'
}
export const challenge=s=>s.zone===4?'finish':s.sport
export function resetStage(s,z){
 // A new sport always starts with a neutral throttle. The current line, downhill
 // velocity, balance, contact and penalties persist across the exchange.
 s.first=s.index;s.armed=0;s.lesson=0
 if(z===3){s.swapTo=s.team[4];return}
 const next=s.team[z]
 s.gear=next;s.sport=next;s.swapTo=null;s.throttle=0;s.charge=0;s.depart=1
 if(z===4)s.wing=false
}
export function tourTick(s,action){
 if(s.marks&(1<<s.zone))return
 const k=challenge(s)
 if(k==='ski'&&s.air?.trick===2)s.armed=1
 let pass=false,land=false
 for(const e of s.events){
   if(e.type==='pass')pass=true
   if(e.type==='landing'&&e.label.startsWith('完美'))land=true
 }
 const earned=k==='finish'?s.zoneHits>=4:k==='ski'?s.armed&&land:
    k==='bike'?pass&&action&&s.throttle>.91:k==='wing'?pass&&s.depth>2:
    pass&&Math.abs(s.edge)>.42&&Math.abs(s.steer)>.25
 if(land||!s.air)s.armed=0
 if(!earned)return
 s.marks|=1<<s.zone;s.lesson=s.t+1.5
 s.events.push({type:'mark',at:s.t,zone:s.zone})
}
export function countMarks(s){
 return s.team.reduce((n,_,i)=>n+((s.marks>>i)&1),0)
}
