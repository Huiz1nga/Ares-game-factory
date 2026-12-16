// Offline only. One judgement per option in the masked order, one outcome per record.
import assert from 'node:assert/strict'
import {blind,load,read,locked,sha} from './frame.mjs'

const level={x:0,w:1,p:2,c:3}
export const meaning={x:'错向',w:'联想',p:'局部',c:'主要',u:'未定','-':'无项'}
const parse=(raw,cols)=>raw.split('\n').map((line,i)=>{
 const f=line.split('\t')
 assert.equal(f.length,cols,'columns at '+(i+1))
 assert.ok(f.every(Boolean))
 assert.equal(+f[0],i+1)
 return f.slice(1)
})
export function evaluate(plan,needs,ratings){
 const inputs=parse(needs,4),results=parse(ratings,5)
 assert.equal(inputs.length,plan.sample.length)
 assert.equal(results.length,inputs.length)
 return plan.sample.map((item,i)=>{
  const {no,group,n,N,offers,stratum}=item
  assert.equal(no,i+1)
  assert.ok(n>0&&n<=N)
  assert.equal(stratum,Math.min(offers.length,3))
  const [tier,cluster,goal]=inputs[i],[grade,other,take,gap]=results[i]
  const keys=blind(item),known=tier!=='U'
  assert.equal(keys.length,new Set(keys).size)
  const exists=k=>{
   const [e,p,...bad]=k.split('.')
   return !bad.length&&Object.hasOwn(plan.games,e)&&Object.hasOwn(plan.games[e].variants,p)
  }
  assert.ok(['A','B','U'].includes(tier))
  assert.equal(known,cluster!=='未定')
  assert.ok(keys.length?(grade.length===keys.length&&(known?/^[cpwx]+$/:/^u+$/).test(grade)):grade==='-', 'grades at '+no)
  const options=offers.map(([key,proof,mode])=>{
   assert.ok(exists(key)&&['pass','confirm'].includes(proof)&&['rule','dossier'].includes(mode))
   return {key,engine:key.split('.')[0],proof,mode,g:grade[keys.indexOf(key)]}
  })
  const [alt,altGrade,...bad]=other.split(':')
  if(other!=='-'){
   assert.ok(known&&!bad.length&&['c','p'].includes(altGrade)&&exists(alt)&&!keys.includes(alt)&&!grade.includes('c'),'alternate at '+no)
  }
  const best=known?(options.length?options.reduce((a,b)=>level[a.g]>=level[b.g]?a:b).g:'-'):'u'
  const head=options[0]?.g??'-'
  return {no,group,tier,cluster,goal,stratum,n,N,w:N/n,known,best,head,
    width:keys.length,engines:new Set(options.map(o=>o.engine)).size,
    options,take,gap,alt,altGrade:altGrade||'-'}
 })
}
export function frozen(){
 const p=locked(),a=load('needs-lock.json'),b=load('ratings-lock.json')
 assert.equal(p.method,sha(read('frame.mjs')))
 assert.equal(a.plan,p.digest)
 assert.equal(a.needs,sha(read('needs.tsv')))
 assert.equal(b.plan,sha(p))
 assert.equal(b.needs,sha(a))
 assert.equal(b.ratings,sha(read('ratings.tsv')))
 assert.ok(Date.parse(p.created)<=Date.parse(a.created)&&Date.parse(a.created)<=Date.parse(b.created))
 for(const bin of p.counts){
  const xs=p.sample.filter(x=>x.group===bin.group&&x.stratum===bin.stratum)
  assert.ok(xs.length===bin.n&&xs.every(x=>x.N===bin.N&&x.n===bin.n))
 }
 return {p,rows:evaluate(p,read('needs.tsv'),read('ratings.tsv'))}
}

export const sum=(xs,f)=>xs.reduce((v,x)=>v+f(x),0)
export const round=x=>Math.round(x*100)/100
export const count=(xs,fn)=>xs.filter(fn).length
const pass=x=>x.options.some(o=>o.proof==='pass')
const core=x=>x.best==='c'
const anyPassCore=x=>x.options.some(o=>o.g==='c'&&o.proof==='pass')
export const missed=x=>x.width>0&&x.known&&!core(x)
export const many=x=>x.width>=3
export const metrics={
 n:()=>true,brief:x=>x.tier==='A',tags:x=>x.tier==='B',unknown:x=>!x.known,known:x=>x.known,
 emptyKnown:x=>!x.width&&x.known,headCore:x=>x.head==='c',listedCore:core,betterListed:x=>core(x)&&x.head!=='c',
 onlyConfirmCore:x=>core(x)&&!anyPassCore(x),nonCore:missed,part:x=>x.best==='p',
 weak:x=>x.best==='w',wrong:x=>x.best==='x',passKnown:x=>pass(x)&&x.known,
 passWithoutCore:x=>pass(x)&&missed(x),atLeastTwoPassNoCore:x=>missed(x)&&count(x.options,o=>o.proof==='pass')>=2,
 partialAlt:x=>x.altGrade==='p',coreAlt:x=>x.altGrade==='c',
 cross3:x=>x.engines>=3,cross3NoCore:x=>x.engines>=3&&missed(x)
}
export const stats=(xs,weight=()=>1)=>Object.fromEntries(Object.entries(metrics).map(([k,f])=>[k,round(sum(xs,x=>f(x)?weight(x):0))]))
const by=(xs,fn)=>Object.fromEntries([...new Set(xs.map(fn))].sort().map(k=>[k,stats(xs.filter(x=>fn(x)===k))]))
export function summary(p,rows){
 const wide=rows.filter(many)
 const bins=Object.fromEntries(p.groups.map(g=>[g,wide.filter(x=>x.group===g)]))
 const equal=(xs,field)=>round(100*sum(p.groups,g=>{
  const ys=xs.filter(x=>x.group===g)
  return sum(ys,x=>metrics[field](x)?x.w:0)/sum(ys,x=>x.w)
 })/p.groups.length)
 // Sum region estimates with inverse sample probabilities. Never divide by observed known cases alone here.
 const projection=xs=>({observed:stats(xs),scaled:stats(xs,x=>x.w),
  equalCategoryPct:Object.fromEntries(['listedCore','nonCore','unknown','emptyKnown'].map(f=>[f,equal(xs,f)]))})
 const opts=rows.flatMap(x=>x.options)
 return {seed:p.seed,digest:p.digest,rows:rows.length,options:opts.length,
  grades:Object.fromEntries(Object.keys(meaning).slice(0,-1).map(g=>[g,count(opts,o=>o.g===g)])),
  all:projection(rows),many:projection(wide),byStratum:by(rows,x=>x.stratum),
  byWidth:by(wide,x=>Math.min(5,x.width)),byTier:by(wide,x=>x.tier),cross3:stats(wide.filter(x=>x.engines>=3)),
  byGroup:Object.fromEntries(Object.entries(bins).map(([g,xs])=>[g,{population:xs[0].N,...stats(xs)}])),
  indices:Object.fromEntries(['betterListed','coreAlt','passWithoutCore','atLeastTwoPassNoCore','unknown'].map(k=>[k,wide.filter(metrics[k]).map(x=>x.no)]))}
}
export function cases(rows){
 const cols=['序','大类','样本层','抽数','层规模','证据','方向','拟借的选择','首项','整列最佳','原顺序各项及等级','借到哪一步','最关键落差','未列备选','潜力']
 return [cols,...rows.map(x=>[x.no,x.group,x.stratum,x.n,x.N,x.tier,x.cluster,x.goal,meaning[x.head],meaning[x.best],
  x.options.map(o=>o.key+'('+meaning[o.g]+','+o.proof+','+o.mode+')').join(' ')||'-',x.take,x.gap,x.alt,meaning[x.altGrade]])].map(row=>row.join('\t')).join('\n')
}
export function matrix(p,rows){
 const cols=['大类','机制','出现款数','不明','可判','此机制含主要','仅其他机制含主要','整列缺主要','整列缺主要且该机制有pass','缺主要样本序']
 const data=[]
 for(const g of p.groups)for(const e in p.games){
  const ys=rows.filter(x=>many(x)&&x.group===g&&x.options.some(o=>o.engine===e))
  if(!ys.length)continue
  const hit=x=>x.options.some(o=>o.engine===e&&o.g==='c')
  data.push([g,e,ys.length,count(ys,x=>!x.known),count(ys,x=>x.known),count(ys,hit),count(ys,x=>core(x)&&!hit(x)),count(ys,missed),
    count(ys,x=>missed(x)&&x.options.some(o=>o.engine===e&&o.proof==='pass')),ys.filter(missed).map(x=>x.no).join(',')||'-'])
 }
 return [cols,...data].map(row=>row.join('\t')).join('\n')
}
