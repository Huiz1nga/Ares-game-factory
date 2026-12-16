// Internal synthetic draws. No UI, local services, external requests or external data.
import assert from 'node:assert/strict'
import {games,search} from '../../library/explore.mjs'
import {draw,poolsFor,inspect} from '../../studio/mixer/selection.mjs'
import {createGame} from '../../production/rules.mjs'
import {base,blind,digest,distribution,masksFor,measure,order,readJSON,rng,rounds,save} from './common.mjs'

const b=blind(), ids=games.map(g=>g.id)
assert.deepEqual(ids.slice().sort(),b.catalog,'目录已变，不能覆盖旧基线')
const actual=order.map(role=>new Set(search('',{role}).map(g=>g.id)))
const pools=poolsFor(games)
const strict=pools.map(rows=>new Set(rows.map(r=>r.id)))
const masks=[actual,strict].map(s=>measure(ids,s))
const blindRows=b.rows.map(({n,ids})=>({n,ids,filter:masksFor(ids,actual),strict:masksFor(ids,strict)}))
const summarize=key=>Object.fromEntries(['fixed','flexible'].map(m=>[m,blindRows.filter(r=>r[key][m]).length]))
const cache=new Map()
function keys(config){
  const {engine,params:{palette,pace,forgiving,target}}=config
  const setting=[engine,palette,pace,forgiving,target].join('/')
  if(!cache.has(setting)){
    // Same level data within one engine: test the actual initial state, excluding its palette.
    const s=createGame(config).state
    const map=engine==='grid'?[s.crystals,s.cracks]:engine==='route'?s.gate:s.order
    const feedback=[s.retries,s.steps??s.limitMs??s.slowMs,s.fastMs??'-'].join('/')
    cache.set(setting,{engine,setting,map:engine+'/'+digest(map).slice(0,12),rule:engine+'/'+feedback})
  }
  return cache.get(setting)
}
const random=rng(), rows=[]
for(let i=0;i<rounds;i++){
  const trio=draw(pools,null,random)
  const picks=trio?.map(({game,moment})=>[game.id,moment.id])??[]
  const row={n:i+1,picks}
  rows.push(row)
  try{
    assert.equal(new Set(picks.map(p=>p[0])).size,3)
    const a=inspect(trio)
    assert(a,'严格池未通过 inspect')
    assert.deepEqual(inspect(trio),a,'相同引用二次编译不一致')
    assert.equal(a.config.params.target,5)
    Object.assign(row,keys(a.config))
  }catch(e){row.failure=e.message.slice(0,240)}
}
const accepted=rows.filter(r=>!r.failure)
const summary={synthetic:true,humanEvidence:false,base,sampler:'studio/mixer draw(pools,null,LCG(42)), continuous stream',
  poolHash:b.poolHash,drawHash:b.drawHash,filters:masks[0],strict:masks[1],
  blind100:{filter:summarize('filter'),strict:summarize('strict')},
  attempted:rows.length,accepted:accepted.length,failed:rows.length-accepted.length,
  first:rows[0],sequenceHash:digest(rows),
  input:distribution(rows.map(r=>r.picks.map(([id])=>id).join('/'))),
  ...Object.fromEntries(['engine','setting','map','rule'].map(k=>[k,distribution(accepted.map(r=>r[k]))]))}
const data={summary,rows,blindRows}
if(process.argv.includes('--freeze'))save('old-1000.json',data)
else assert.deepEqual(digest(data),digest(readJSON('old-1000.json')),'与旧样本不符，保留首测记录')
const {input,...brief}=summary
console.log(JSON.stringify({...brief,inputUnique:input.unique}))
if(summary.failed)process.exitCode=1
