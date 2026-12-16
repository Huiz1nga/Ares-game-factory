import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {at,kinds,run,raw,create,dt,btns} from './run.mjs'
import {budgetFor} from '../index.mjs'
const file=p=>new URL(p,import.meta.url)
const sha=v=>createHash('sha256').update(v).digest('hex')
const controls=['save','original','loose']
const worlds=['ink','alpine','neon','dusk'],seeds=[1,4967,9999]
const result={synthetic:true,humanEvidence:false,worlds,seeds,source:{},rows:{},exceptions:[],counterexamples:{}}
const example={}
const paths=['../index.mjs','./replay.mjs','./run.mjs','./matrix.mjs',...kinds.flatMap(e=>['index.mjs','tests/replay.mjs'].map(p=>'../../../forge/'+e+'/'+p))]
for(const p of paths)result.source[p]=sha(await readFile(file(p)))
function one(c,style,sample=false){
  const ledger=[]
  let last=0
  const {s,tape}=run(c,style,(a,b,mask,tick)=>{
    if(!sample)return
    if(b.budget.spent!==last){
      ledger.push({...b.budget.last,score:b.score})
      last=b.budget.spent
    }
  })
  const {budget,goal,...base}=s
  base.status=budget.baseStatus;base.hint=budget.baseHint
  const g=raw[c.engine](c),challenged=create(c)
  const before=challenged.snapshot()
  for(const [k,n] of tape)for(let i=0;i<n;i++){
    g.step(dt,btns[k]);challenged.step(dt,btns[k])
  }
  assert.deepEqual(g.snapshot(),base)
  assert.deepEqual(challenged.snapshot(),s)
  assert.equal(budget.limit,budgetFor(c).limit)
  assert.equal(goal.complete,base.status==='won'&&budget.spent<=budget.limit)
  assert.equal(s.status==='won',goal.complete)
  assert.equal(!!budget.firstOver,budget.over>0)
  if(c.engine==='dispatch')assert.equal(budget.spent,s.dispatches+s.transfers+s.recalls)
  if(c.engine==='workshop')assert.equal(budget.spent,2*budget.counts.press+s.level+s.score)
  if(c.engine==='settle')assert.equal(budget.spent,s.placed+s.removed+s.replaced+2*budget.counts.home)
  challenged.step(dt,btns[31])
  if(s.status!=='playing')assert.deepEqual(challenged.snapshot(),s)
  challenged.reset();assert.deepEqual(challenged.snapshot(),before)
  const rec={tick:budget.tick,base:budget.baseStatus,status:s.status,score:s.score,limit:budget.limit,
    spent:budget.spent,counts:budget.counts,firstOver:budget.firstOver}
  if(sample)return {...rec,ledger,tape,end:sha(JSON.stringify(s))}
  const r=result.rows[c.engine][style]
  r.n++;r.baseWins+=+(rec.base==='won');r[rec.status]++;r.over+=+(budget.over>0)
  r.maxSpent=Math.max(r.maxSpent,budget.spent)
  r.maxTicks=Math.max(r.maxTicks,budget.tick)
  const id=c.engine+'.'+style
  if(style!=='save'&&s.status==='won')result.counterexamples[id]??={c,...rec}
  if(base.status!=='won'||style==='save'&&!goal.complete)result.exceptions.push({c,style,...rec})
}
for(const engine of kinds){
  const row=result.rows[engine]={}
  example[engine]={c:at(engine)}
  for(const style of controls){
    row[style]={n:0,baseWins:0,won:0,lost:0,playing:0,over:0,maxSpent:0,maxTicks:0}
    for(const world of worlds)for(const feel of ['flow','snap','weight'])for(const difficulty of ['easy','normal','hard'])
      for(const target of [3,5,7])for(const seed of seeds)one(at(engine,{world,feel,difficulty,target,seed}),style)
    example[engine][style]=one(at(engine),style,true)
    const r=row[style]
    console.log(engine,style,r.n,r.baseWins,r.won,r.over,r.maxTicks)
  }
}
for(const p of paths)assert.equal(sha(await readFile(file(p))),result.source[p])
console.log('exceptions',result.exceptions.length,result.exceptions.slice(0,2))
for(const [key,value] of Object.entries({matrix:result,tapes:example})){
  const path=file('../evidence/'+key+'.json')
  if(process.argv.includes('--record'))await writeFile(path,JSON.stringify(value,null,2)+'\n',{flag:'wx'})
  else if(!process.argv.includes('--dry')){
    const previous=JSON.parse(await readFile(path,'utf8'))
    if(key==='matrix'){
      const {source:old,...original}=previous,{source:now,...current}=value
      for(const p of paths)if(old[p]!==now[p])console.warn('来源摘要改变，仅核对行为，保留旧记录',p)
      assert.deepEqual(current,original)
    }else assert.deepEqual(value,previous)
  }
}
if(result.exceptions.some(e=>e.style==='save'))process.exitCode=1
