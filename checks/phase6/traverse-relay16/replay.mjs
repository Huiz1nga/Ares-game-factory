// The only payload is config + run-length encoded input + an expected digest.
// Rebuild from tick zero. No setters, saved coordinates, scores or future moves.
const fields=['engine','world','feel','pattern','seed','target','difficulty']
const keys=['left','right','up','down','action']
const exact=(o,names)=>o&&typeof o==='object'&&!Array.isArray(o)&&
  Object.keys(o).length===names.length&&names.every(k=>Object.hasOwn(o,k))
const valid=c=>exact(c,fields)&&c.engine==='traverse'&&['flow','snap','weight'].includes(c.feel)&&
  ['alpine','ink','neon','dusk'].includes(c.world)&&['sweep','switch','pulse'].includes(c.pattern)&&
  ['easy','normal','hard'].includes(c.difficulty)&&[3,5,7].includes(c.target)&&Number.isInteger(c.seed)&&c.seed>=1&&c.seed<=9999

export function applyRuns(scene,runs){
  if(!Array.isArray(runs)||!runs.length||runs.length>3600)throw Error('无效时序')
  let count=0
  for(const pair of runs){
    if(!Array.isArray(pair)||pair.length!==2)throw Error('无效按键段')
    const [bits,n]=pair
    if(!Number.isInteger(bits)||bits<0||bits>31||!Number.isInteger(n)||n<=0||(count+=n)>3600)
      throw Error('按键或长度越界')
  }
  for(const [bits,n] of runs){
    const input=Object.fromEntries(keys.map((key,i)=>[key,!!(bits&(1<<i))]))
    for(let j=0;j<n;j++)scene.step(1/60,input)
  }
  return scene.snapshot()
}

export async function checkpoint(config,runs,s){
  // Omit translated hint text, round float noise and keep the public physics.
  const state=Object.fromEntries(Object.keys(s).filter(k=>k!=='hint').sort().map(k=>[k,s[k]]))
  const bytes=JSON.stringify([fields.map(k=>config[k]),runs,state],
    (_,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v)
  const bytesHash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(bytes))
  return Array.from(new Uint8Array(bytesHash),v=>v.toString(16).padStart(2,'0')).join('')
}

export async function resume(createScene,active,packet){
  if(!exact(packet,['version','config','hz','tick','runs','sha256'])||packet.version!==1||
    packet.hz!==60||!Number.isInteger(packet.tick)||packet.tick<1||packet.tick>3600||
    typeof packet.sha256!=='string'||!/^[0-9a-f]{64}$/.test(packet.sha256))throw Error('接手记录格式不符')
  const {config,runs,tick,sha256}=packet
  if(!valid(active)||!valid(config)||fields.some(k=>config[k]!==active[k]))
    throw Error('玩法设置不同，请按新版重新录制')
  const scene=createScene({...active})
  const s=applyRuns(scene,runs)
  if(s.status!=='playing'||s.tick!==tick)throw Error('接手步数或局面不符')
  if(await checkpoint(active,runs,s)!==sha256)throw Error('回放不一致，请重新录制')
  return scene
}
