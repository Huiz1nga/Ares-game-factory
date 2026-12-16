// All strata are defined by the public primary choices. No title, rank or id filters.
import {profiles} from '../../../studio/forge/all.mjs'
import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const tier=(p,i)=>!p.available[i].length?'missing':p.available[i][0].proof.decision
export const specs={
  direct:{who:'先试一局再换画面',width:1366,height:850,states:['pass','pass','pass']},
  fix:{who:'想保留自己的三款，愿意回答一个问题',width:390,height:844,states:['missing','pass','pass']},
  check:{who:'想分清原作和工作台的联想',width:360,height:740,states:['confirm','pass','pass']},
  double:{who:'两项依据不足时，仍坚持原分工',width:320,height:640,states:['missing','pass','missing']},
  mixed:{who:'只想补没有的玩法，保留已找到的手感',width:375,height:812,states:['missing','pass','confirm']}
}
const states=['pass','confirm','missing']
function lists(xs){return xs.map((state,i)=>profiles.filter(r=>state===tier(r,i)))}
function count(xs){
  // Inclusion-exclusion for distinct ids in three ordered roles.
  const [a,b,c]=lists(xs).map(rows=>new Set(rows))
  const ab=[...a].filter(r=>b.has(r)),ac=[...a].filter(r=>c.has(r)),bc=[...b].filter(r=>c.has(r))
  return a.size*b.size*c.size-ab.length*c.size-ac.length*b.size-bc.length*a.size+2*ab.filter(r=>c.has(r)).length
}
export function draw(name,seed=1){
  const settings=specs[name]
  if(!Object.hasOwn(specs,name)||!Number.isSafeInteger(seed))throw Error('Unknown public stratum or seed')
  let z=seed>>>0
  const random=()=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296}
  const pools=lists(settings.states)
  for(let t=0;t<40;t++){
    const rows=pools.map(pool=>pool[Math.floor(random()*pool.length)])
    if(rows.every(Boolean)&&new Set(rows).size===3)return {...settings,seed,rows:rows.map((r,i)=>({
      id:r.id,title:r.title,slot:i,tier:tier(r,i),first:r.available[i][0]?.key||null,options:r.available[i].length
    }))}
  }
  throw Error('Empty stratum')
}
export function population(){
  const n=profiles.length,total=n*(n-1)*(n-2)
  const counts=[0,1,2].map(i=>Object.fromEntries(states.map(s=>[s,profiles.filter(r=>tier(r,i)===s).length])))
  const strata=[]
  for(const a of states)for(const b of states)for(const c of states){
    const items=[a,b,c],freq=count(items)
    strata.push({items,freq,share:freq/total})
  }
  if(strata.reduce((a,s)=>a+s.freq,0)!==total)throw Error('unrecognized state')
  const group=fn=>strata.filter(x=>fn(x.items)).reduce((a,x)=>a+x.freq,0)
  const split={allPass:group(t=>t.every(v=>v==='pass')),readyWithConfirm:group(t=>!t.includes('missing')&&t.includes('confirm')),
    oneMissing:group(t=>t.filter(v=>v==='missing').length===1),moreMissing:group(t=>t.filter(v=>v==='missing').length>1)}
  const checksum=sha(JSON.stringify(profiles.map(p=>[p.id,p.title,p.available.map(a=>a.map(v=>[v.key,v.proof?.decision]))])))
  return {n,total,counts,split,checksum,strata}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const all=population()
  const examples=Object.fromEntries(Object.keys(specs).map((name,k)=>[name,draw(name,20261215+k)]))
  writeFileSync(new URL('./population.json',import.meta.url),JSON.stringify({...all,examples},null,2)+'\n')
  console.log(all.n,all.counts,all.split)
  for(const [k,s] of Object.entries(examples))console.log(k,s.rows.map(v=>[v.title,v.first]))
}
