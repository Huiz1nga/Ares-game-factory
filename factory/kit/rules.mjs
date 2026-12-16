// Zaochang Rule Kit v1.0 • immutable input, reproducible transitions.
export const base=Object.freeze({theme:'route',goal:9,limit:6,modules:Object.freeze([])})
export const components=Object.freeze({
  cell:'带一格能量出发。缓行充一格，最多三格。快行消耗一格，没电时不可选。',
  tide:'偶数回合快行多得 2 分。',
  rest:'每次快行后，必须缓行一次才能再次快行。',
  gift:'连续两次缓行额外得到 1 分，此后每次连续缓行都再得 1 分。'
})
const freeze=x=>{if(x && typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x)}return x}
export function create(input={}){
 const p=freeze({...base,...input,modules:[...(input.modules??[])]})
 if(!['route','garden','grid'].includes(p.theme)||!['goal','limit'].every(k=>Number.isInteger(p[k])&&p[k]>0&&p[k]<=40)||
  !p.modules.every(x=>Object.hasOwn(components,x))||new Set(p.modules).size!==p.modules.length||
  Object.keys(p).some(k=>!['goal','limit','theme','modules','bonus','rule'].includes(k))||
  (p.bonus && (typeof p.bonus!=='function'|| !p.rule))) throw Error('规则不完整')
 const has=k=>p.modules.includes(k), reset=()=>freeze({turn:0,score:0,energy:has('cell')?1:null,history:'',status:'playing',last:0})
 function choices(s){
  if(s.status!=='playing')return []
  return (s.energy===0||(has('rest')&&s.history.endsWith('B')))?['A']:['A','B']
 }
 function move(s,key){
  if(!choices(s).includes(key))return s
  const a=key==='A', turn=s.turn+1,energy=has('cell')?Math.min(3,s.energy+(a?1:-1)):null
  const extra=p.bonus?.(s,key)??0
  if(!Number.isInteger(extra)||Math.abs(extra)>20)throw Error('invalid bonus')
  const last=(a?1:2)+(has('tide')&&!a&&turn%2===0?2:0)+(has('gift')&&a&&s.history.endsWith('A')?1:0)+extra
  const score=Math.max(0,s.score+last),status=score>=p.goal?'won':turn>=p.limit?'lost':'playing'
  return freeze({turn,score,energy,history:s.history+key,last,status})
 }
 return Object.freeze({p,reset,choices,move})
}
export function replay(recipe,sequence) {
 const game=create(recipe)
 return Array.from(sequence).reduce(game.move,game.reset())
}