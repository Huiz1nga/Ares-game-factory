// Only facts that reflect a committed change. Never use the cursor, message,
// elapsed time, remaining seconds, camera, command counter or current velocity.
export function facts(c,s){
 const {score,status}=s
 const choose=(...keys)=>Object.fromEntries(keys.map(k=>[k,s[k]]))
 const tile=t=>t.ports
 const extra=()=>{
 switch(c.engine){
 case 'drive':case 'jump':return {}
 case 'fly':return choose('misses')
 case 'traverse':return choose('visited')
 case 'survive':return choose('hp','gold','shield','wind')
 case 'circuit':return {ports:s.tiles.map(tile),moves:s.moves}
 case 'story':return {stock:s.committed}
 case 'workshop':return choose('raw','goods','coins')
 case 'tactics':return {hp:s.hp,land:s.land,unit:s.unit,lamps:s.lamps.map(x=>x.cell)}
 case 'deck':return choose('energy','light','spent','recovered','chain')
 case 'collect':return choose('hp','board')
 case 'duel':return choose('hp','dodges','charge')
 case 'pulse':return choose('hits','misses','lives')
 case 'stealth':return {lives:s.lives,marked:s.pads.filter(x=>x.marked).length}
 case 'quest':return {stamina:s.stamina,exp:s.experience,job:s.mission?.decision||null,team:s.active.map(x=>x.trait)}
 case 'idle':return choose('coins','ore','crystals','quarry','furnace','bursts','charge')
 case 'sport':return choose('hp')
 case 'merge':return choose('board','cleared')
 case 'settle':return choose('money','tiles')
 case 'logic':return choose('boxes','lit')
 case 'dispatch':return {misses:s.misses,lives:s.lives,free:s.available,crew:s.crew.map(t=>t.line),stock:s.lanes.map(t=>t.stock)}
 case 'construct':return choose('stock','built')
 case 'expedition':return {load:s.load,items:s.cargo.map(t=>t.kind)}
 case 'deduce':return choose('proof','lives')
 case 'aim':return choose('misses')
 default:throw Error('没有定义读数')
 }}
 return {score,status,...extra()}
}

