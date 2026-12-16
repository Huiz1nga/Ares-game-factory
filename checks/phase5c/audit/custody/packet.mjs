// Only data supplied by the caller is processed here. No file access.
import {createHmac,hkdfSync,randomBytes} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {sample,commitment,hash,jsonHash} from '../draw.mjs'
import {must,digest,same,options} from '../bridge/plan.mjs'

export const valid=h=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)
export function dpapi(action,input,registration){
  must(['Protect','Unprotect'].includes(action)&&valid(registration)&&Buffer.isBuffer(input),'bad custody operation')
  // Bytes and entropy go through private pipes. No material in argv or environment variables.
  const script="$ErrorActionPreference='Stop';$s=[IO.MemoryStream]::new();[Console]::OpenStandardInput().CopyTo($s);"+
    "$d=$s.ToArray();$salt=[byte[]]::new(32);[Array]::Copy($d,$salt,32);$p=[byte[]]::new($d.Length-32);"+
    "[Array]::Copy($d,32,$p,0,$p.Length);$q=[Security.Cryptography.ProtectedData]::"+action+
    "($p,$salt,[Security.Cryptography.DataProtectionScope]::CurrentUser);[Console]::OpenStandardOutput().Write($q,0,$q.Length)"
  const bytes=Buffer.concat([Buffer.from(registration,'hex'),input])
  try{
    const out=spawnSync('pwsh.exe',['-NoLogo','-NonInteractive','-NoProfile','-Command',script],
      {windowsHide:true,input:bytes,timeout:30000,maxBuffer:4000000})
    must(out.status===0&&out.stdout?.length,'local protection failed')
    return out.stdout
  }finally{bytes.fill(0)}
}
export function binding(meta,claim,pub){
  const {registration,...doc}=meta
  must(valid(registration)&&registration===jsonHash(doc)&&meta.size===3341&&meta.count===1000&&meta.slots===3000&&
    claim.attempt===1&&claim.registration===registration&&pub.registration===registration&&
    pub.claimHash===jsonHash(claim)&&pub.count===meta.count&&pub.slots===meta.slots&&
    [pub.drawCommitment,pub.keyCommitment,pub.cipherHash].every(valid),'public commitment mismatch')
  return {registration,domain:meta.protocol+'/'+registration,count:meta.count,size:meta.size}
}
export function unpack({meta,claim,pub,blob,pool},scope){
  const frame=binding(meta,claim,pub)
  must(valid(scope.expected)&&valid(scope.protocols)&&hash(blob)===pub.cipherHash,'ciphertext mismatch')
  const ids=pool.ids
  must(pool.base===meta.base&&pool.count===meta.size&&ids.length===meta.size&&ids.every(x=>typeof x==='string'&&x.length)&&
    new Set(ids).size===meta.size&&same([...ids].sort(),ids)&&jsonHash(ids)===meta.idHash&&
    pool.idHash===meta.idHash&&pool.identityHash===meta.identityHash,'pool mismatch')
  const payload=dpapi('Unprotect',blob,frame.registration)
  let data
  try{data=JSON.parse(payload.toString('utf8'))}finally{payload.fill(0)}
  must(data.registration===frame.registration&&valid(data.key),'packet encoding')
  const master=Buffer.from(data.key,'hex')
  data.key=null
  const derive=purpose=>Buffer.from(hkdfSync('sha256',master,Buffer.from(frame.registration,'hex'),
    Buffer.from('11f/'+purpose),32))
  let key,auth
  try{
    // Authenticate exact sealed row order. No reordering or resampling on disagreement.
    must(jsonHash(sample(frame.size,frame.count,master,frame.domain))===jsonHash(data.rows),'draw mismatch')
    const proof=commitment(master,data.rows,frame)
    must(proof.drawCommitment===pub.drawCommitment&&proof.keyCommitment===pub.keyCommitment,'seal mismatch')
    key=derive('private-evidence')
    auth=derive('request-binding')
  }finally{master.fill(0)}
  const ordinal=n=>{must(Number.isInteger(n)&&n>=1&&n<=frame.count,'ordinal');return n-1}
  let closed=false
  const read=n=>{
    must(!closed,'closed')
    return data.rows[ordinal(n)].map(i=>ids[i])
  }
  const mac=(n,line)=>createHmac('sha256',auth).update(JSON.stringify([frame.domain,n,line,
    ['play','art','feel'],options])).digest('hex')
  const commitments=Object.freeze(Array.from({length:frame.count},(_,i)=>mac(i+1,read(i+1))))
  const fingerprint=digest(commitments)
  const grant=Object.freeze({method:'11e-full-order',size:1000,frame:fingerprint,expected:scope.expected,protocols:scope.protocols})
  function verifyRow(n,line,mark,request){
    return !closed&&same(request,grant)&&mark===commitments[ordinal(n)]&&same(line,read(n))&&mac(n,line)===mark
  }
  const close=()=>{
    key.fill(0);auth.fill(0);closed=true
    for(const row of data.rows)row.fill(-1)
  }
  return {read,verifyRow,key,commitments,frame:fingerprint,grant,close}
}
export function synthetic(){
  const ids=Array.from({length:3341},(_,i)=>'@fictional-only-'+String(i).padStart(4,'0'))
  const meta={registeredUTC:'synthetic',protocol:'artificial-11f',base:'fictional',size:ids.length,count:1000,slots:3000,
    idHash:jsonHash(ids),identityHash:digest(['practice',ids])}
  const pool={base:meta.base,count:meta.size,identityHash:meta.identityHash,idHash:meta.idHash,ids}
  meta.files={'pool.json':jsonHash(pool),'historical.json':jsonHash([])}
  meta.registration=jsonHash(meta)
  const registration=meta.registration,claim={registration,attempt:1,claimedUTC:'synthetic'}
  const frame={registration,domain:meta.protocol+'/'+registration,count:1000,size:ids.length}
  const key=randomBytes(32),rows=sample(frame.size,frame.count,key,frame.domain)
  const bytes=Buffer.from(JSON.stringify({registration,key:key.toString('hex'),rows}))
  try{
    const blob=dpapi('Protect',bytes,registration)
    const pub={registration,claimHash:jsonHash(claim),count:1000,slots:3000,...commitment(key,rows,frame),cipherHash:hash(blob)}
    return {meta,claim,pub,blob,pool}
  }finally{bytes.fill(0);key.fill(0)}
}
