// Auditors supply a fixed adapter for a frozen build. Never pass raw snapshots or names to clustering.
import {jsonHash} from './draw.mjs'
const controls=['left','right','up','down','action']
const input=mask=>Object.fromEntries(controls.map((k,i)=>[k,Boolean(mask&(1<<i))]))
const check=(ok,reason)=>{if(!ok)throw Error(reason)}
const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<=2)
const pos=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

// Commands, score transitions, and the normalized actor position are independently read on each tick.
// A separate reviewer must check the adapter, interactive objective and actual rendered output.
export function playback(makeScene,project,maskStream,options={target:5}){
  const checkMask=m=>Number.isInteger(m)&&m>=0&&m<32
  check(Array.isArray(maskStream)&&maskStream.length>0&&maskStream.length<=3600&&
    Array.from(maskStream).every(checkMask)&&maskStream.some(Boolean),'inputs')
  const scene=makeScene(),read=()=>{
    const raw=scene.snapshot(),s={status:raw.status,target:raw.target,score:raw.score,xy:project(raw)}
    check(validPoint(s.xy)&&s.target===options.target&&Number.isInteger(s.score)&&
      ['playing','won','lost'].includes(s.status),'projection')
    return structuredClone(s)
  }
  const first=read()
  check(first.status==='playing'&&first.score===0,'opening')
  function run(masks){
    const rows=[read()]
    for(const mask of masks){
      if(rows.at(-1).status!=='playing')break
      scene.step(1/60,input(mask))
      rows.push(read())
    }
    return rows
  }
  function again(masks){
    scene.reset()
    check(jsonHash(read())===jsonHash(first),'reset')
    return run(masks)
  }
  const live=run(maskStream)
  const replay=again(maskStream)
  check(jsonHash(live)===jsonHash(replay),'divergent replay')
  const last=live.at(-1)
  check(last.status==='won'&&last.score===options.target&&live.length===maskStream.length+1,'unfinished')
  const changes=live.slice(1).flatMap((s,i)=>s.score!==live[i].score?[[i+1,s.score]]:[])
  check(jsonHash(changes.map(x=>x[1]))===jsonHash(Array.from({length:options.target},(_,k)=>k+1)),'score sequence')
  const idle=again(Array(3600).fill(0))
  check(idle.at(-1).status!=='won','idle win')
  const muted=again(maskStream.map(m=>m&15))
  const pulse=Array.from({length:180},(_,i)=>i<30?2:i<60?0:i<90?1:i<120?0:i<140?16:i<160?4:8)
  const test=again(pulse)
  const shared=Math.min(test.length,idle.length)
  check(shared>30,'short probe')
  const delta=(a,b)=>a.xy.map((v,i)=>v-b.xy[i])
  const signal=[6,12,18,24,30,36,42,48,54,60,72,90,105,120,132,140,160,180]
    .map(t=>t<shared?delta(test[t],idle[t]):null)
  const moved=signal.filter(v=>v&&pos(v,[0,0])>=0.005).length
  check(moved>=2,'no control effect')
  return {frameCount:maskStream.length,changes,inputHash:jsonHash(maskStream),traceHash:jsonHash(live),
    idleHash:jsonHash(idle),mutedSame:jsonHash(muted)===jsonHash(live),signal}
}

// Downsample a HUD-free, aligned RGBA frame to channel-average cells.
// Compare positions of relatively strong edges, not colour, text or isolated pixel hashes.
export function edges(rgba,w=960,h=540){
  check([w,h].every(Number.isSafeInteger)&&w>=64&&h>=36&&rgba.length===4*w*h,'frame size')
  const grid=Array.from({length:36},(_,j)=>Array.from({length:64},(_,i)=>{
    const v=[0,0,0]
    let n=0
    for(let y=Math.floor(j*h/36);y<Math.floor((j+1)*h/36);y++)
      for(let x=Math.floor(i*w/64);x<Math.floor((i+1)*w/64);x++){
        const p=(w*y+x)*4
        for(let c=0;c<3;c++)v[c]+=rgba[p+c]
        n++
      }
    return v.map(x=>x/n)
  }))
  const scores=[]
  for(let y=1;y<35;y++)for(let x=1;x<63;x++){
    const a=grid[y][x],b=grid[y][x+1],c=grid[y+1][x]
    scores.push(Math.max(...a.flatMap((v,k)=>[Math.abs(v-b[k]),Math.abs(v-c[k])])))
  }
  const cutoff=Math.max(12,[...scores].sort((a,b)=>b-a)[Math.floor(scores.length*.10)])
  return scores.flatMap((s,i)=>s>=cutoff?[i]:[])
}
export function visualDifference(before,after){
  check(before.length===3&&after.length===3,'three matched frames')
  const distance=before.map((a,i)=>{
    const b=new Set(after[i]),aa=new Set(a),both=new Set([...aa,...b]).size
    if(Math.min(aa.size,b.size)<20)return null
    return 1-[...aa].filter(x=>b.has(x)).length/both
  })
  return {distance,changed:distance.filter(v=>v!==null&&v>=.25).length>=2}
}

function near(a,b,r){
  const d=a.flatMap((v,i)=>v&&b[i]?[pos(v,b[i])]:[])
  // Missing tail after a loss is never evidence of extra diversity.
  return d.length<3||Math.sqrt(d.reduce((s,n)=>s+n*n,0)/d.length)<r
}
export function comparable(x){
  return x&&typeof x.mechanic==='string'&&x.mechanic.trim().length>0&&
    Array.isArray(x.layout)&&x.layout.length===5&&Array.from(x.layout).every(validPoint)&&
    Array.isArray(x.response)&&x.response.length===18&&Array.from(x.response).every(p=>p===null||validPoint(p))&&
    x.response.filter(Boolean).length>=5
}
// Connected components are conservative for chains of nearly identical scenes. No distinct IDs as features.
export function clusters(rows){
  check(rows.every(comparable),'invalid measurements')
  const parent=rows.map((_,i)=>i)
  function find(i){
    while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
    return i
  }
  for(let i=0;i<rows.length;i++)for(let j=0;j<i;j++){
    const a=rows[i],b=rows[j]
    if(a.mechanic===b.mechanic&&find(i)!==find(j)&&near(a.layout,b.layout,.04)&&near(a.response,b.response,.02))
      parent[find(i)]=find(j)
  }
  const sizes=Object.values(Object.groupBy(parent,(_,i)=>find(i))).map(g=>g.length).sort((a,b)=>b-a)
  const n=rows.length
  return {n,unique:sizes.length,maxShare:n?sizes[0]/n:null,repeated:n-sizes.length,
    pairCollision:n>1?sizes.reduce((s,v)=>s+v*(v-1),0)/(n*(n-1)):null}
}
