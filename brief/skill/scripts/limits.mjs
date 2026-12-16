// Operational budgets for a single submitted playthrough. Legacy probes keep their own protocol.
import assert from 'node:assert/strict'
const integer=(x,lo,hi)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi
export function playLimits(p){
 if(p.geometry!==true)return
 const bounded=(n,low,high)=>n==null||integer(n,low,high)
 assert(bounded(p.wait,0,6000)&&bounded(p.settle,0,3000)&&bounded(p.filmSeconds,1,180),'limit initial wait or film duration')
 assert(Array.isArray(p.reject)&&p.reject.length>=2&&p.reject.length<=12,'provide 2–12 checks')
 for(const mode of ['desktop','phone']){
   const config=p[mode]
   const [width,height]=mode==='desktop'?[1280,720]:[844,390]
   if(config.size)assert.deepEqual(config.size,{width,height},'test standard viewports in suite; additional sizes separately')
   const start=config.start??p.start??[]
   assert(Array.isArray(start)&&start.length<=5&&start.every(e=>typeof e==='string'&&e.length<=100),'too many menu steps')
   assert(typeof config.inputs==='string'&&config.inputs.trim()&&config.inputs.length<=8000,'input plan length')
   const tokens=config.inputs.trim().split(/\s+/)
   assert(tokens.length<=650&&tokens.every(t=>t.length<=240),'split excessive input')
   const pictures=tokens.filter(t=>t==='!').length
   assert(pictures<=50&&pictures===config.stages?.length,'limit to 50 screenshots')
   const delays=tokens.filter(t=>/^\d{2,}$/.test(t)).map(Number)
   const holds=tokens.filter(t=>/,\d+:\d+$/.test(t)).map(t=>Number(t.split(':').at(-1)))
   assert([...delays,...holds].every(n=>integer(n,0,90000))&&[...delays,...holds].reduce((a,n)=>a+n,0)<=180000,'excessive pause')
   assert(tokens.filter(t=>t.startsWith('until=')).length<=40,'split a long or fragile test')
   for(const phrase of [config.expect,...config.stages,...tokens.filter(t=>t.startsWith('until=')).map(t=>t.slice(6))]){
     assert(typeof phrase==='string'&&phrase.trim()&&phrase.length<=160,'length of visible cue')
     assert(!/(?:\([^)]*(?:[*+?]|\{\d+,?\})[^)]*\))\s*(?:[*+]|\{\d+,?\})/.test(phrase),'use short HUD phrases, no nested repeats')
   }
 }
}
