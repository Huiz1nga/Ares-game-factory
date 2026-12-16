import assert from 'node:assert/strict'

// An anonymous three-letter profile gives one candidate's evidence for play, art and handling.
// An order maps destination slot -> source position. Identity is the only default.
export const identity=[0,1,2]
export const orders=[identity,[1,0,2],[0,2,1],[2,1,0],[1,2,0],[2,0,1]]
const valid=s=>typeof s==='string' && /^[SWG]{3}$/.test(s)
const bins=()=>[0,0,0,0]
const square=()=>bins().map(bins)
const total=xs=>xs.reduce((n,x)=>n+x,0)
const plus=(obj,key,n)=>{obj[key]=(obj[key]||0)+n}
export const cumulative=xs=>xs.map((_,i)=>total(xs.slice(0,i+1)))
export const policies=['original','permitted','keepPlay','askMove','protected','fewestGaps','firstSuggestion']

export function classify(value,cautious=false){
  if(value===null)return 'G'
  assert.ok(['dossier','rule'].includes(value?.mode),'非默认供给，不可按原参考计入')
  const decision=value.proof?.decision
  assert.ok(['pass','confirm'].includes(decision),'候选缺少可识别的决策')
  if(decision==='confirm'||(cautious&&value.confidence==='partial'))return 'W'
  return 'S'
}

export function options(codes,locked=[]){
  assert.ok(codes.length===3&&codes.every(valid))
  assert.ok(locked.every(i=>identity.includes(i)))
  return orders.filter(p=>locked.every(i=>p[i]===i)).map(order=>{
    const shape=order.map((src,slot)=>codes[src][slot]).join('')
    const moved=order.filter((src,i)=>src!==i).length
    const gaps=shape.split('G').length-1
    const weak=shape.split('W').length-1
    const fields=gaps+weak
    return {order,shape,moved,gaps,weak,fields,withConsent:fields+Number(moved>0)}
  })
}

// One new approval for the entire rearrangement, distinct from choosing or confirming a slot.
// When the objective ties, retain the original order. If a move is needed prefer fewer changes,
// then fewer gaps, then the stable order above. The UI suggestion is descriptive only.
export function choose(codes,locked=[]){return decide(options(codes,locked))}
function decide(choices){
  const original=choices[0]
  function best(field,rows=choices){
    const rank=x=>100*x[field]+10*x.moved+(field==='gaps'?x.fields:x.gaps)
    return rows.reduce((a,b)=>rank(a)<=rank(b)?a:b)
  }
  return {original,
    permitted:best('fields'),
    keepPlay:best('fields',choices.filter(c=>c.order[0]===0)),
    askMove:best('withConsent'),
    protected:best('withConsent',choices.filter(c=>c.gaps<=original.gaps&&
      identity.every(i=>original.shape[i]!=='S'||c.order[i]===i))),
    fewestGaps:best('gaps'),
    firstSuggestion:original.gaps?(choices.find(c=>c.gaps===0)||original):original}
}

export function denominator(n){
  assert.ok(Number.isSafeInteger(n)&&n>=3,'需要至少三款')
  const size=n*(n-1)*(n-2)
  assert.ok(Number.isSafeInteger(size*6),'组合数量超出安全整数范围')
  return size
}
export function weight(frequencies,[a,b,c]){
  const x=frequencies[a],y=frequencies[b]-Number(b===a),z=frequencies[c]-Number(c===a)-Number(c===b)
  return x>0&&y>0&&z>0?x*y*z:0
}
export function cohorts(codes){
  const result={}
  for(const code of codes){assert.ok(valid(code));plus(result,code,1)}
  return Object.fromEntries(Object.entries(result).sort(([a],[b])=>a<b?-1:a>b?1:0))
}

// Independent inclusion-exclusion check. Same-row intersections matter even in the original order.
export function distinct(frequencies,shape){
  const one=[0,0,0],two=[0,0,0]
  let three=0
  for(const [profile,count] of Object.entries(frequencies)){
    const matches=identity.map(i=>profile[i]===shape[i])
    for(const i of identity){
      if(matches[i])one[i]+=count
      if(matches[(i+1)%3]&&matches[(i+2)%3])two[i]+=count
    }
    if(matches.every(Boolean))three+=count
  }
  return one[0]*one[1]*one[2]-total(one.map((v,i)=>v*two[i]))+2*three
}

function emptyStats(){
  return {fields:bins(),missing:bins(),confirm:bins(),cost:bins(),mix:square(),
    movement:bins(),movedByFields:bins(),transition:square(),shape:{},firstAsk:{},
    sameSource:0,consentIfNotGranted:0,decisions:0,newStrongByMove:0,
    gapFreeWithMoreFields:0,addedGaps:0,savedFields:0}
}
function record(out,original,x,n,charge){
  const decisions=x.fields+(charge&&x.moved?1:0)
  out.fields[x.fields]+=n
  out.missing[x.gaps]+=n
  out.confirm[x.weak]+=n
  out.cost[decisions]+=n
  out.mix[x.gaps][x.weak]+=n
  out.movement[x.moved]+=n
  out.transition[original.fields][x.fields]+=n
  plus(out.shape,x.shape,n)
  const first=x.gaps?'G':x.weak?'W':null
  plus(out.firstAsk,first?first+x.shape.indexOf(first):'none',n)
  if(x.moved){
    out.movedByFields[x.fields]+=n
    out.consentIfNotGranted+=n
    if(x.fields===0&&original.fields>0)out.newStrongByMove+=n
  }else out.sameSource+=n
  if(!x.gaps&&x.fields>original.fields)out.gapFreeWithMoreFields+=n
  if(x.gaps>original.gaps)out.addedGaps+=n
  out.savedFields+=(original.fields-x.fields)*n
  out.decisions+=decisions*n
}

export function compute(frequencies){
  const keys=Object.keys(frequencies)
  assert.ok(keys.every(k=>valid(k)&&Number.isSafeInteger(frequencies[k])&&frequencies[k]>0))
  const n=total(Object.values(frequencies)),size=denominator(n)
  const stats=Object.fromEntries(policies.map(k=>[k,emptyStats()]))
  const feasible=square()
  let sum=0,nonempty=0
  for(const a of keys)for(const b of keys)for(const c of keys){
    const codes=[a,b,c]
    const count=weight(frequencies,codes)
    if(!count)continue
    nonempty++
    sum+=count
    const choices=options(codes)
    const selected=decide(choices)
    // Budgets overlap. Count an original ordered triple once per budget, never once per witness.
    for(let g=0;g<=3;g++)for(let w=0;w<=3;w++){
      if(choices.some(x=>x.gaps<=g&&x.weak<=w))feasible[g][w]+=count
    }
    for(const k of policies)record(stats[k],selected.original,selected[k],count,k==='askMove'||k==='protected')
  }
  assert.equal(sum,size)
  for(const [k,s] of Object.entries(stats)){
    for(const arr of [s.fields,s.missing,s.confirm,s.cost,s.movement,s.mix.flat(),s.transition.flat(),
      Object.values(s.shape),Object.values(s.firstAsk)])assert.equal(total(arr),size)
    assert.equal(s.movement[1],0)
    assert.equal(s.sameSource+s.consentIfNotGranted,size)
    assert.equal(s.decisions,total(s.fields.map((v,i)=>v*i))+(['askMove','protected'].includes(k)?s.consentIfNotGranted:0))
    assert.equal(s.decisions,total(s.cost.map((v,i)=>v*i)))
    assert.equal(s.decisions,total(s.mix.flatMap((row,g)=>row.map((v,w)=>v*(g+w))))+
      (['askMove','protected'].includes(k)?s.consentIfNotGranted:0))
    s.atMost=cumulative(s.cost)
    s.needsAuthor=size-s.cost[0]
    s.previewWithoutGap=size-s.missing.slice(1).reduce((a,b)=>a+b,0)
    s.unapprovedNeedsAuthor=size-s.fields[0]+s.movedByFields[0]
  }
  for(const a of 'SWG')for(const b of 'SWG')for(const c of 'SWG'){
    const shape=a+b+c
    assert.equal(stats.original.shape[shape]||0,distinct(frequencies,shape),'不放回校验失败')
  }
  assert.equal(stats.askMove.cost[0],stats.original.cost[0])
  assert.equal(stats.permitted.unapprovedNeedsAuthor,stats.original.needsAuthor)
  assert.equal(stats.fewestGaps.missing[0],stats.firstSuggestion.missing[0])
  assert.equal(stats.keepPlay.movement[3],0)
  assert.equal(stats.protected.addedGaps,0)
  assert.equal(feasible[0][0],stats.permitted.fields[0])
  assert.equal(feasible[0][3],stats.fewestGaps.missing[0])
  assert.equal(feasible[3][3],size)
  for(let k=0;k<4;k++){
    assert.ok(stats.original.atMost[k]<=stats.askMove.atMost[k]&&stats.askMove.atMost[k]<=stats.permitted.atMost[k])
    assert.ok(stats.original.atMost[k]<=stats.keepPlay.atMost[k]&&stats.keepPlay.atMost[k]<=stats.permitted.atMost[k])
    assert.ok(stats.original.atMost[k]<=stats.protected.atMost[k]&&stats.protected.atMost[k]<=stats.askMove.atMost[k])
    assert.equal(stats.permitted.fields[k]%6,0)
    assert.equal(stats.fewestGaps.missing[k]%6,0)
  }
  return {n,size,unordered:size/6,nonempty,stats,feasible}
}

