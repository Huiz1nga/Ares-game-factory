import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
export const model='gemini-4-neon-xhigh'
export const hash=raw=>createHash('sha256').update(raw).digest('hex')
const clean=(s,n=140)=>{
  assert.equal(typeof s,'string','string required')
  s=s.trim().normalize('NFC')
  assert(s&&[...s].length<=n&&!/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069<>]|https?:|javascript:|[A-Z]:[\\/]/i.test(s),'invalid text')
  return s
}
export function normalize(group,payload,receipt,policy){
  assert.equal(receipt.actual,model,'wrong effective model')
  assert.equal(receipt.model,model,'wrong requested model')
  assert.equal(receipt.credits,false,'credit fallback not allowed')
  assert.equal(policy.useG1Credits,false,'no credits policy')
  for(const key of ['command','write_file','read_file','read_url','execute_url','download_url','mcp'])assert(policy.permissions.deny.includes(key+'(*)'),'tools limited to given inputs')
  assert.equal(receipt.status,'SUCCESS')
  assert.equal(receipt.exit,0)
  assert.equal(receipt.mode,'request-review')
  assert.deepEqual(receipt.toolCounts,{})
  const {components,rows}=payload
  assert(Array.isArray(rows)&&Array.isArray(components))
  assert(components.length>=1&&components.length<=3)
  const keys=new Set()
  const parts=components.map(p=>{
    assert(typeof p.key==='string'&&/^[a-zA-Z][a-zA-Z0-9._-]{0,44}$/.test(p.key)&&!keys.has(p.key),'invalid component key')
    keys.add(p.key)
    return {key:group.id+'/'+p.key,title:clean(p.title,35),input:clean(p.input),state:clean(p.state,320),win:clean(p.win),loss:clean(p.loss),ab:clean(p.ab,210)}
  })
  assert.deepEqual(rows.map(r=>r.n).sort((a,b)=>a-b),[...group.ids].sort((a,b)=>a-b),'missing/duplicate row or extra id')
  const items=rows.map(r=>{
    assert(['ask','partial','gap'].includes(r.fit))
    assert(r.fit==='gap'?r.use===null:keys.has(r.use),'component mismatch')
    const options=r.options.map(s=>clean(s,36))
    assert.equal(options.length,2)
    assert.notEqual(...options)
    return {n:r.n,use:r.use===null?null:group.id+'/'+r.use,fit:r.fit,why:clean(r.why),question:clean(r.question,68),options}
  })
  return {id:group.id,proof:'unverified',parts,items}
}
export function parse(raw){
 const text=raw.trim().replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\x60{3}\s*$/,'')
 return JSON.parse(text)
}
