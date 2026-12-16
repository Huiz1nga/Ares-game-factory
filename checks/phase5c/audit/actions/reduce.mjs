// Secondary, isolated reporting lane only. Never reads questions or overrides the earlier verdict.
import {contracts,ensure,rules} from './contracts.mjs'
import {contrastConfig} from './probe.mjs'
import {jsonHash} from '../draw.mjs'
import {verifyReceipts} from '../receipts.mjs'
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const digest=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v)
const actions=new Set(['gate','pickup','stop','commit','claim','relocate','place','shift','rotate','couple',
  'produce','deliver','build','purchase','avoid','return','resolve','spend','add','replace','capture','pair','sort','beat'])
const archetype=r=>{
  const types=[...new Set(r.events.filter(x=>actions.has(x)))].sort()
  ensure(types.length>0,'missing real actions')
  return types.join('/')
}
const noAudioOrArt=(r)=>{
  const s=r.signal
  ensure(Array.isArray(s)&&s.length>=30&&s.every(v=>Array.isArray(v)&&v.length>0&&v.every(Number.isFinite)),'missing standard probe')
  // Compare effective state transition timing without initial coordinates, station, layout IDs or labels.
  const delta=s.slice(1).map((p,i)=>p.some((x,j)=>Math.abs(x-s[i][j])>.0001))
  return {type:archetype(r),delta}
}
export function group(results){
  const rows=results.map(noAudioOrArt)
  const parent=rows.map((_,i)=>i)
  function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
  for(let i=0;i<rows.length;i++)for(let j=0;j<i;j++){
    const a=rows[i],b=rows[j]
    if(a.type!==b.type||root(i)===root(j))continue
    const n=Math.min(a.delta.length,b.delta.length)
    let diff=0
    for(let t=0;t<n;t++)diff+=Number(a.delta[t]!==b.delta[t])
    if(diff<Math.max(4,.05*n))parent[root(i)]=root(j)
  }
  const sizes=Object.values(Object.groupBy(parent,(_,i)=>root(i))).map(x=>x.length)
  const n=rows.length
  return {n,unique:sizes.length,largest:n?Math.max(...sizes)/n:null,
    collision:n>1?sizes.reduce((s,k)=>s+k*(k-1),0)/(n*(n-1)):null}
}

export function effects(r,v){
  ensure(r.engine===r.config.engine&&contracts[r.engine]&&v?.engine===r.engine,'engine binding')
  for(const [slot,key] of [['game','pattern'],['world','world'],['feel','feel']])
    ensure(eq(contrastConfig(r.config,key),r.controls[slot]),'control contamination')
  const movement=contracts[r.engine].mode==='move'||r.engine==='aim'
  const frameProof=x=>x?.distance?.length===3&&x.distance.filter(z=>Number.isFinite(z)&&z>=rules.edgeDistance&&z<=1).length>=rules.minChangedFrames
  return {play:r.playEffect===true,art:r.stableArt===true&&v.stable===true&&frameProof(v.pixels)&&frameProof(v.structural),
    feel:r.engine==='pulse'?r.timing?.changes>=2&&r.timing?.shifts.length===9:
      r.feel?.shared>=30&&r.feel.changed>=rules.minControlTicks&&
      (!movement||r.feel.rms>=rules.minContinuousRMS)&&!r.onlyAnimation}
}

export const receiptKey=(build,ordinal,request,output,kind)=>
  jsonHash([rules.id,build,ordinal,request,output,kind])

// Caller is the auditor, never the application. request is the privately salted commitment to the
// frozen original *ordered* identities and settings. Each receipt is a separately reviewed artifact.
export function secondary(frame,records,{build,index,indexHash,reader}){
  ensure(digest(build)&&Array.isArray(frame)&&frame.length===1000&&Array.from(frame).every(digest),'frame')
  const receipts=verifyReceipts(index,indexHash,reader)
  const map=new Map()
  for(const item of records){
    ensure(Number.isInteger(item.n)&&item.n>0&&item.n<=frame.length&&!map.has(item.n),'extra or duplicate output')
    map.set(item.n,item)
  }
  const stats={total:frame.length,missing:0,failed:0,unverified:0,unsupported:0,unauthorized:0,
    consented:0,originalDirect:0,originalWithRules:0,offline:0,firstVerdictUnchanged:true}
  const verified=[],direct=[]
  for(const [i,request] of frame.entries()){
    const item=map.get(i+1)
    if(!item){stats.missing++;continue}
    if(item.request!==request||item.build!==build){stats.unauthorized++;continue}
    const {probe:r,visual:v,labels}=item
    const result=jsonHash(item)
    const has=kind=>receipts.has(receiptKey(build,i+1,request,result,kind))
    if(item.status!=='ready'){stats.failed++;continue}
    if(!Array.isArray(labels)||labels.length!==3||!has('originalOrder')){
      stats.unauthorized++;continue
    }
    if(labels.includes('consented')){
      if(has('priorConsent'))stats.consented++
      else stats.unauthorized++
      continue
    }
    if(!labels.every(k=>k==='direct'||k==='rule')){stats.unsupported++;continue}
    const needs=['independentCapture','threeRoles','controlIntegrity','objective','replay','geometry','inputResponse',
      ...labels.map((k,i)=>rules.order[i]+'/'+k)]
    if(!needs.every(has)){stats.unverified++;continue}
    try{
      ensure(r.config.seed===42&&r.config.difficulty==='normal'&&r.config.target===5&&r.replay===true&&
        r.status==='won'&&r.score===5&&r.idle!=='won'&&r.inputs.length===r.frameCount&&r.frameCount<=rules.cap&&
        r.inputs.some(Boolean)&&r.events.length>=2,'no independent win')
      const mode=contracts[r.engine].mode
      if(mode==='move')ensure(has('originalMovementProof'),'retain movement gate')
      if(mode==='decision'||mode==='mixed')ensure(r.noAction&&r.noDirections,'single input')
      if(mode==='mixed')ensure(r.denied.fixed<5&&r.denied.muted<5,'mixed control')
      if(mode==='timed')ensure(r.noAction&&Number.isInteger(r.offBeat)&&r.offBeat<5&&has('rhythmWindow'),'missing timing control')
      ensure(Object.values(effects(r,v)).every(Boolean),'role not measured')
      noAudioOrArt(r)
    }catch{stats.unverified++;continue}
    verified.push(r)
    if(labels.includes('rule'))stats.originalWithRules++
    else{stats.originalDirect++;direct.push(r)}
    if(has('editExportOffline'))stats.offline++
  }
  const groups=group(verified)
  return {...stats,secondaryVerified:verified.length,groups,groupsDirect:group(direct),
    largestOfAll:verified.length?groups.largest*verified.length/frame.length:null}
}
