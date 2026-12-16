// No reader, key, browser profile or command-line extraction path is supplied here.
// An independently authorized audit host must inject the isolated executor and its sealed frame.
import {readFileSync} from 'node:fs'
import {manifest,methods} from './freeze.mjs'
import {digest,must} from './plan.mjs'
import {dispatch} from './batch.mjs'
import {paintRows} from './paint.mjs'
import {summary} from './join.mjs'

export function guard(expected){
  const lock=JSON.parse(readFileSync(new URL('candidate-lock.json',import.meta.url),'utf8'))
  const live={node:process.version,candidate:manifest(),methods:methods()}
  must(expected===lock.key&&digest(lock.doc)===expected&&digest(live)===expected,'frozen build mismatch')
  return true
}

export async function captureFrame({expected,read,ledger,open,storeEvidence,concurrency=4}){
  // "open" supplies a boundary OUTSIDE the candidate. runOnce(ids) has access to no other row.
  must(typeof read==='function'&&typeof open==='function'&&typeof storeEvidence==='function','missing review host')
  guard(expected)
  const rows=await dispatch({size:1000,concurrency,ledger,open,read,timeoutMs:30000})
  guard(expected)
  for(let j=0;j<rows.length;j+=12){
    const page=rows.slice(j,j+12)
    paintRows(page)
    for(const row of page)await storeEvidence(row.n,row)
  }
  guard(expected)
  return summary(rows)
}
