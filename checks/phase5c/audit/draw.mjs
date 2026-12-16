// No product / profile / score imports. This module has no file access.
import {createHmac,createHash} from 'node:crypto'
export const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
export const jsonHash=value=>hash(JSON.stringify(value))

export function uniform(n,next){
  if(!Number.isSafeInteger(n)||n<1||n>2**32)throw Error('invalid population')
  const limit=2**32-(2**32%n)
  for(let i=0;;i++){
    const x=next(i)
    if(!Number.isInteger(x)||x<0||x>=2**32)throw Error('invalid word')
    if(x<limit)return x%n // only discard the incomplete numerical tail
  }
}

// Rows contain zero-based positions in the frozen sorted catalogue, never game labels.
export function sample(size,count,key,domain){
  if(!Number.isInteger(size)||size<3||!Number.isInteger(count)||count<1||
     !Buffer.isBuffer(key)||key.length!==32||!domain)throw Error('invalid draw')
  return Array.from({length:count},(_,row)=>{
    const pool=Array.from({length:size},(_,i)=>i)
    return [0,1,2].map(slot=>{
      const j=uniform(pool.length,attempt=>createHmac('sha256',key)
        .update([domain,row,slot,attempt].join('/')).digest().readUInt32BE(0))
      return pool.splice(j,1)[0]
    })
  })
}

export function commitment(key,rows,frame){
  if(!Array.isArray(rows)||rows.length!==frame.count||
    rows.some(row=>!Array.isArray(row)||row.length!==3||new Set(row).size!==3||
      row.some(i=>!Number.isInteger(i)||i<0||i>=frame.size)))throw Error('invalid ledger')
  return {
    keyCommitment:hash(Buffer.concat([Buffer.from(frame.domain+'/key/'),key])),
    drawCommitment:jsonHash([frame.domain,'ordered-index-triples',rows])
  }
}
