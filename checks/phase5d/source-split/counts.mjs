import assert from 'node:assert/strict'
export const roles=['play','art','touch']
export const labels=['missing','confirm','partial','strong']
export const indices=[0,1,2]
export const count=(xs,fn)=>xs.reduce((d,x)=>{const k=fn(x);d[k]=(d[k]||0)+1;return d},{})
export function grade(item){
  if(!item)return 0
  if(item.proof?.decision==='confirm')return 1
  assert.equal(item.proof?.decision,'pass')
  if(item.confidence==='partial')return 2
  assert.ok(['strong','measured','editorial'].includes(item.confidence))
  return 3
}
export const pair=([before,after])=>labels[before]+'>'+labels[after]
export const tag=(before,after)=>4*before+after
const tagPair=t=>[t>>2,t%4]
export function counts(inputs){
  const all=inputs.reduce((s,[x,y,n])=>{
    s.before[x]+=n;s.after[y]+=n
    const k=pair([x,y])
    s.transitions[k]=(s.transitions[k]||0)+n
    s.n+=n
    for(const rank of [1,2,3]){
      const m=s.thresholds[rank-1]
      if(x>=rank)m.before+=n
      if(y>=rank)m.after+=n
      if(x<rank&&y>=rank)m.gained+=n
      if(x>=rank&&y<rank)m.lost+=n
    }
    return s
  },{before:[0,0,0,0],after:[0,0,0,0],transitions:{},n:0,
    thresholds:['ready','pass','strong'].map(label=>({label,before:0,after:0,gained:0,lost:0}))})
  return all
}
// Exact without-replacement counts for ordered, distinct reference IDs.
// Each bucket represents an identical paired before/after state for one role.
export function ordered(rows){
  const buckets=indices.map(i=>count(rows,x=>x[i]))
  const ab=count(rows,([a,b])=>[a,b]),ac=count(rows,([a,,c])=>[a,c])
  const bc=count(rows,([,b,c])=>[b,c]),abc=count(rows,t=>t)
  const entries=[]
  for(const [a,x] of Object.entries(buckets[0]))for(const [b,y] of Object.entries(buckets[1]))for(const [c,z] of Object.entries(buckets[2])){
    const n=x*y*z-(ab[[a,b]]||0)*z-(ac[[a,c]]||0)*y-(bc[[b,c]]||0)*x+2*(abc[[a,b,c]]||0)
    assert.ok(Number.isSafeInteger(n)&&n>=0)
    if(!n)continue
    const states=[a,b,c].map(tagPair)
    entries.push([Math.min(...states.map(t=>t[0])),Math.min(...states.map(t=>t[1])),n])
  }
  const totals=counts(entries)
  const len=rows.length
  assert.equal(totals.n,len*(len-1)*(len-2))
  return totals
}
