// New domain, private random token for every case. The order is independent of every older benchmark.
import {createHmac,randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {root,here,local,must,digest,read,doc,sha,save,write,safeDir,valid} from './paths.mjs'
import {mac,localProtection,derive} from './privacy.mjs'

const spec=join(here,'preregistration.json'),publicFile=join(here,'commitment.json')
const locked=join(local,'blind','independent.dpapi')
export function uniform(n,word){
  must(Number.isInteger(n)&&n>0&&n<2**32,'uniform')
  const limit=2**32-(2**32%n)
  for(let i=0;;i++){
    const w=word(i)
    must(Number.isInteger(w)&&w>=0&&w<2**32,'entropy')
    if(w<limit)return w%n
  }
}
export function draw(key,context,size){
  must(Buffer.isBuffer(key)&&key.length===32&&valid(context)&&Number.isInteger(size)&&size>=3,'parameters')
  const rows=Array.from({length:1000},(_,position)=>{
    const token=mac(key,['next-private-slot-v1',context,position])
    const available=Array.from({length:size},(_,i)=>i)
    const refs=['play','art','feel'].map(slot=>{
      const n=uniform(available.length,trial=>createHmac('sha256',key)
        .update(JSON.stringify(['next-uniform-v1',token,slot,trial])).digest().readUInt32BE(0))
      return available.splice(n,1)[0]
    })
    return {token,refs}
  })
  must(new Set(rows.map(x=>x.token)).size===1000,'row token collision')
  return rows
}
const proofs=(key,rows,registration)=>({
  entropyCommitment:sha(Buffer.concat([Buffer.from('11i:independent:'+registration),key])),
  orderCommitment:digest(['11i-private-order',registration,rows])})
export function seal(method,population){
  must(![spec,publicFile,locked].some(existsSync),'already registered')
  must(read(join(local,'.gitignore')).toString('utf8').trim()==='*'&&
    spawnSync('git',['check-ignore','--quiet','--','.local/bench-next/blind/independent.dpapi'],{cwd:root,windowsHide:true}).status===0,
    'private path not ignored')
  const claim={method,identity:digest(population),universe:population.length,rows:1000,positions:3000,
    orderedRoles:['play','art','feel'],attempt:1,at:new Date().toISOString()}
  const registration=digest(claim)
  const trial=Buffer.from('artificial round trip')
  must(localProtection('Unprotect',localProtection('Protect',trial,registration),registration).equals(trial),'protection test')
  save(spec,{...claim,registration})
  must(digest(doc(spec))===digest({...claim,registration}),'reservation')
  safeDir(join(local,'blind'))
  const key=randomBytes(32)
  let payload,rows
  try{
    rows=draw(key,registration,population.length)
    const proof=proofs(key,rows,registration)
    payload=Buffer.from(JSON.stringify({registration,key:key.toString('hex'),rows}))
    const blob=localProtection('Protect',payload,registration)
    write(locked,blob)
    must(read(locked).equals(blob),'sealed bytes')
    const data={registration,...proof,encryptedDigest:sha(blob),rows:1000,positions:3000}
    save(publicFile,{...data,commitment:digest(data)})
    return publicCommitment(method)
  }finally{key.fill(0);payload?.fill(0);rows?.forEach(r=>r.refs.fill(-1))}
}
export function publicCommitment(method){
  const {registration,...claim}=doc(spec),{commitment,...proof}=doc(publicFile)
  must(digest(claim)===registration&&method===claim.method&&claim.attempt===1&&claim.rows===1000&&claim.universe===3341&&
    claim.positions===3000&&registration===proof.registration&&proof.rows===1000&&proof.positions===3000&&
    [proof.encryptedDigest,proof.entropyCommitment,proof.orderCommitment].every(valid)&&digest(proof)===commitment,'commitment')
  return {method,registration,commitment,rows:1000,positions:3000,universe:claim.universe,identity:claim.identity}
}

// This function has no automatic call. Only the explicit, subsequent custodian release can invoke it.
export function approvedPacket({accepted,scope,population,certificate}){
  must(valid(accepted)&&scope===accepted&&digest(population)===certificate.identity,'scope')
  const {registration,encryptedDigest,entropyCommitment,orderCommitment}=doc(publicFile)
  must(digest(publicCommitment(certificate.method))===digest(certificate)&&registration===certificate.registration,'changed draw')
  const blob=read(locked)
  must(sha(blob)===encryptedDigest,'encrypted material')
  const plaintext=localProtection('Unprotect',blob,registration)
  let master,rows
  try{
    const packet=JSON.parse(plaintext)
    must(packet.registration===registration&&valid(packet.key),'registration')
    master=Buffer.from(packet.key,'hex')
    packet.key=null;rows=packet.rows
    must(digest(rows)===digest(draw(master,registration,population.length)),'sequence')
    const proof=proofs(master,rows,registration)
    must(proof.entropyCommitment===entropyCommitment&&proof.orderCommitment===orderCommitment,'draw proof')
    const cases=rows.map(({token,refs})=>({token,request:{op:'default',ids:refs.map(i=>population[i][0])}}))
    const key=derive(master,registration,'evidence')
    return {key,cases,close(){key.fill(0);for(const c of cases)c.request.ids.fill('')}}
  }finally{master?.fill(0);plaintext.fill(0);rows?.forEach(r=>r.refs.fill(-1))}
}
