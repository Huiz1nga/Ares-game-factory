// Receipts must belong to an auditor-owned, write-once ledger. A public product claim is not a receipt.
// Only accepts content addressed blobs from a caller-supplied local reader. Never follows URLs or paths.
import {hash} from './draw.mjs'
const digest=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
export function verifyReceipts(index,expected,reader){
  if(!Array.isArray(index)||!digest(expected)||hash(JSON.stringify(index))!==expected)throw Error('ledger mismatch')
  const get=h=>{
    if(!digest(h))throw Error('invalid address')
    const v=reader(h)
    if(!Buffer.isBuffer(v)||hash(v)!==h)throw Error('missing or changed evidence')
    return v
  }
  const receipts=new Map()
  for(const ref of index){
    const note=JSON.parse(get(ref))
    if(!digest(note.ticket)||receipts.has(note.ticket)||!Array.isArray(note.files)||note.files.length===0||
      note.verdict!=='verified'||typeof note.basis!=='string'||!note.basis.trim())throw Error('invalid receipt')
    for(const file of note.files)get(file)
    receipts.set(note.ticket,ref)
  }
  return receipts
}
