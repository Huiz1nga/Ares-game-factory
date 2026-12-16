import {protocol,json,digest} from './input.mjs'
const f=json('matrix.json')
if(digest(f)!==json('stamp.json').sha256)throw Error('Scope mismatch')
function rank(xs,fn){
  return xs.map(r=>({r,h:digest(protocol.seed+'|'+fn(r))})).sort((a,b)=>a.h<b.h?-1:a.h>b.h?1:0).map(y=>y.r)
}
const items=[]
function add(direction,stratum,rows,n,rest){
  rank(rows,r=>[direction,stratum,r.id].join('|')).forEach((r,i)=>{
    if(i<n||rest)items.push({direction,stratum,initial:i<n,id:r.id})
  })
}
for(const k of protocol.directions){
  const pool=f.filter(x=>x.grade!=='core'&&x.families[k])
  add(k,'positive',pool.filter(x=>x.families[k].reason==='candidate'),12,true)
  add(k,'negative',pool.filter(x=>x.families[k].reason!=='candidate'),6,false)
}
const strong=f.filter(x=>x.first?.confidence==='strong'&&x.first.decision==='pass')
for(const grade of ['part','core','analogy'])add('current',grade,strong.filter(x=>x.grade===grade),grade==='analogy'?0:10,true)
export const cases=[]
for(const [i,dir] of [...protocol.directions,'current'].entries()){
  const seq=rank(items.filter(x=>x.direction===dir),x=>'shuffle|'+dir+'|'+x.id)
  seq.forEach((x,j)=>cases.push({...x,ticket:'GFDKNS'[i]+String(j+1).padStart(3,'0')}))
}
