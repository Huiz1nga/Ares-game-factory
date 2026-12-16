export const defaults = Object.freeze({goal:4, acceleration:11, trafficSpeed:12})
export function validate(o={}) {
  return Object.fromEntries(Object.entries(defaults).map(([k,v])=>{
    const n=o?.[k], [lo,hi]=({goal:[2,7],acceleration:[8,14],trafficSpeed:[9,16]})[k]
    return [k,Number.isInteger(n)&&n>=lo&&n<=hi?n:v]
  }))
}
export const step = 1/120
// Coordinates are metres. x points east, z south. Zero heading faces north.
export const spawn=78, road=12, limit=88
export const edge=[[ -limit,-19 ],[limit,-19],[limit,14]]
for(const s of [1,-1]){
  const rim=[[s*road,101]]
  for (let i=0;i<=12;i++){
    const a=i*Math.PI/24
    rim.push([s*(32-20*Math.cos(a)),34-20*Math.sin(a)])
  }
  if(s===1)edge.push(...rim.reverse())
  else edge.push(...rim,[-limit,14])
}
export const drums=[]
for(const s of [-1,1])for(const [x,z] of [[10,65],[10,46],[10,45],[11,32],[13,23],[14,23],[17,19],[23,14],[44,12],[44,11],[61,-17],[9,-16],[10,-16],[11,-16],[10,-15],[10,-14],[4,92],[5,92]]) drums.push([x*s,z])
export function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
