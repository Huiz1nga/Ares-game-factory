// Independent snapshot-only controllers for open, non-catalogue fixtures.
// No product tests, recommendation fields, prior solutions or answer tables.
import {circuitScore} from './events.mjs'
import {ensure} from './contracts.mjs'
export const presets={story:'switch',tactics:'sweep',circuit:'pulse',workshop:'sweep'}
const directional=[1,2,4,8]
const press=m=>[m,0]
function cursor(i,end,w){
  const dx=end%w-i%w,dy=Math.floor(end/w)-Math.floor(i/w)
  return [...Array(Math.abs(dx)).fill(dx>0?2:1),...Array(Math.abs(dy)).fill(dy>0?8:4)].flatMap(press)
}
function command(s){
  if(s.phase==='reply')return press(16)
  const {pairs,mark,negative,reversed}=s.clue
  const choose=s.options.findIndex(o=>((pairs.find(p=>p.object===o.object).mark===mark)!==negative)!==reversed)
  ensure(choose>=0,'no inference')
  return [...press(choose?2:1),...press(16)]
}
function crop(s){
  // Shortest legal approach to the nearest unclaimed bud. Break equal distances by board position.
  const w=s.cols,dist=(a,b)=>Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w))
  const priority=k=>Math.min(...s.buds.map(b=>dist(k,b)))
  const chosen=s.legal.slice().sort((a,b)=>priority(a)-priority(b)||a-b)[0]
  ensure(chosen!=null,'no cell')
  return [...cursor(s.cursor,chosen,w),...press(16)]
}
function circuit(s){
  // Plan once using the public board graph only, without executing alternative scenes.
  const {cols,rows,tiles}=s
  let best=null
  for(let i=0;i<rows**(cols-1);i++){
    const shifts=Array.from({length:cols},(_,x)=>x===0?0:Math.floor(i/rows**(x-1))%rows)
    const cost=shifts.reduce((a,b)=>a+b)
    if(cost>s.limit||cost>=(best?.cost??Infinity))continue
    const trial=tiles.map((_,j)=>tiles[(j-shifts[j%cols]*cols+tiles.length)%tiles.length])
    if(circuitScore({cols,rows,tiles:trial})===s.target)best={shifts,cost}
  }
  ensure(best,'no column solution')
  const stream=[]
  let at=s.cursor%cols
  for(let i=1;i<cols;i++)if(best.shifts[i]){
    stream.push(...cursor(at,i,cols))
    at=i
    for(let j=0;j<best.shifts[i];j++)stream.push(...press(16))
  }
  return stream
}
function orders(s){
  const dest=s.order.blocked?(s.available[3]?3:0):s.available[2]?2:s.available[1]?1:0
  const steps=(dest-s.selected+4)%4, moves=steps>2?[1]:Array(steps).fill(2)
  return [...moves.flatMap(press),...Array(21).fill(0),...press(16)]
}
export const prototypes={duel:'switch',deck:'switch',aim:'sweep',collect:'sweep'}
function cards(s){
  const pool=s.phase==='draft'?s.offers:s.hand
  const value=t=>s.phase==='draft'?t.light+t.gain*.7-t.cost*.4:
    t.cost>s.energy?-5:t.light+Math.min(s.cap-s.energy,t.gain)*1.2
  const best=pool.reduce((a,v,i)=>value(v)>value(pool[a])?i:a,0)
  return [...(best===s.selected?[]:press((best-s.selected+3)%3===1?2:1)),...Array(18).fill(0),...press(16)]
}
function place(s){
  return [...cursor(s.cursor,s.cols+s.request.at%s.cols,s.cols),...press(16)]
}
function aim(s){
  if(s.ready)return [16,0]
  const x=s.subject.x-s.x-s.vx*.065,y=s.subject.y-s.y-s.vy*.065
  return [(Math.abs(x)<5?0:x>0?2:1)|(Math.abs(y)<5?0:y>0?8:4)]
}
function duel(s){
  if(s.phase==='cue'&&!s.airborne&&s.lane!==s.goal)return press(s.lane>s.goal?1:2)
  if(s.phase==='flight'&&s.requiredAim!==s.aim&&s.requiredAim)return press(s.requiredAim>0?2:1)
  if(s.phase==='window'&&s.ticksToBeat<=1)return press(16)
  return [0]
}
export function decision(engine){
  const next={story:command,tactics:crop,circuit,workshop:orders,duel,deck:cards,aim,collect:place}[engine]
  let queue=[],planned=false
  return s=>{
    if(!queue.length){
      if(engine==='circuit'&&planned)throw Error('exhausted plan')
      queue=next(s);planned=true
    }
    return queue.shift()
  }
}
export const tapProbe=[...directional.flatMap(k=>[...Array(42).fill(k),...Array(7).fill(0)]),
  ...[2,1,2,1].flatMap(k=>[k,16,...Array(22).fill(0)])]

