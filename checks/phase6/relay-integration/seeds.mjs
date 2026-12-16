// 全种子、困难、7 目标。重放时读每次换区后的第一帧，核对双方机会与预算。
import {createScene} from '../../../production/forge/relay/index.mjs'
import {winScript} from './replay.mjs'
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
const count=process.argv.includes('--small')?36:9999
const summary={settings:{engine:'relay',difficulty:'hard',target:7,world:'ink',feel:'snap'},seeds:count,failures:[]}
const sum=r=>r.reduce((a,b)=>a+b,0)
const hits=(h,k)=>{h[k]=(h[k]||0)+1}
function check(config,stats){
  const keys=winScript(config),g=createScene(config)
  const starts=[g.snapshot()]
  let next=null
  for(const k of keys){
    if(next===0){starts.push(g.snapshot());next=null}
    g.step(1/60,k)
    if(next!==null)next--
    else{
      const s=g.snapshot()
      if(s.phase==='celebrate')next=s.wait
    }
  }
  const end=g.snapshot()
  assert.equal(end.status,'won')
  assert.equal(end.score,7)
  assert.equal(starts.length,7)
  assert.equal(end.tick,keys.length)
  assert.equal(end.history.length,7)
  assert.equal(end.misses+end.bumps,0)
  const fixed=[true,true,true]
  for(let i=0;i<7;i++){
    const s=starts[i],r=end.history[i],a=s.leader,b=1-a
    assert.equal(s.score,i)
    assert.equal(s.phase,'play')
    hits(stats.turnFirst,s.active)
    if(s.pattern!=='pulse')hits(stats.heading,s.direction)
    if(s.pattern==='sweep'){
      assert.ok((s.gates[a]-s.plates[a])*s.direction>0)
      assert.ok((s.plates[b]-s.gates[b])*s.direction>0)
      assert.deepEqual(r.positions,[s.finish,s.finish])
      assert.equal(r.left,4)
      assert.equal(r.steps,10)
    }else if(s.pattern==='switch'){
      const walk=(id,x,y)=>sum(s.roads[id].slice(Math.min(x,y),Math.max(x,y)))
      const prices=[1,2,3].map(j=>s.start+s.direction*j).map(k=>s.fares[k]+walk(a,s.start,k)+2*walk(b,s.finish,k))
      const best=Math.min(...prices)
      assert.equal(s.capacity-best,2)
      assert.equal(r.cost,best)
      assert.equal(r.positions[b],s.finish)
      assert.equal(r.left,2)
      assert.ok(Math.max(...prices)>s.capacity)
      const relative=(r.cross-s.start)*s.direction
      assert.equal(prices[relative-1],best)
      hits(stats.selected,relative)
      hits(stats.affordable,prices.filter(v=>v<=s.capacity).length)
      const winners=prices.map((v,j)=>v===best?j+1:0).filter(Boolean)
      if(winners.length>1)stats.tied++
      else hits(stats.uniqueBest,winners[0])
      for(let j=0;j<3;j++)fixed[j]&&=prices[j]<=s.capacity
    }else{
      assert.equal(r.strokes,(i+1)*2)
      assert.equal(r.left,6)
      assert.equal(s.turns,i*2+1)
      assert.ok(s.center>s.window&&s.center<1-s.window&&s.period>90&&s.deadline>2*s.period)
      hits(stats.firstGoldHalf,s.center<.5?'left':'right')
    }
  }
  if(config.pattern==='switch')fixed.forEach((yes,j)=>{if(yes)stats.fixedAffordable[j]++})
  if(!stats.fast||keys.length<stats.fast.frames)stats.fast={seed:config.seed,frames:keys.length}
  if(!stats.slow||keys.length>stats.slow.frames)stats.slow={seed:config.seed,frames:keys.length}
  stats.won++
}
for(const pattern of ['sweep','switch','pulse']){
  const stats={won:0,turnFirst:{}}
  if(pattern!=='pulse')stats.heading={}
  if(pattern==='switch')Object.assign(stats,{selected:{},uniqueBest:{},affordable:{},tied:0,fixedAffordable:[0,0,0]})
  if(pattern==='pulse')stats.firstGoldHalf={}
  for(let seed=1;seed<=count;seed++){
    const c={...summary.settings,pattern,seed}
    try{check(c,stats)}catch(e){summary.failures.push({pattern,seed,reason:e.message.slice(0,240)})}
  }
  summary[pattern]=stats
  console.log(pattern,stats)
}
const file=new URL('seeds.json',import.meta.url)
if(count===9999){
  if(process.argv.includes('--record'))writeFileSync(file,JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
  if(!process.argv.includes('--dry'))assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),summary)
}
console.log('failed',summary.failures.length,summary.failures.slice(0,2))
assert.equal(summary.failures.length,0)
