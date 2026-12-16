import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {engines,tiers,routes,modes,worlds,cfg,create,games} from './scenes.mjs'
import {measureFeel,compareFeel} from './index.mjs'
import {paired,boardStep} from '../../../studio/forge/compare.mjs'
import {explainFeel} from '../../../studio/forge/guidance.mjs'

const stats={measured:0,compared:0,missing:0,sameCaption:0,identical:0,timingOnly:0,converged:0}
const examples=[],exceptions=[],byEngine={}
const pairs=[['snap','flow'],['flow','weight'],['snap','weight']]
const keys=['missing','sameCaption','identical','timingOnly','converged']
for(const engine of engines){
  const base=cfg(engine),m=measureFeel(base,create)
  const current=explainFeel(base)
  assert.ok(current?.label && current.label!=='暂无对照')
  examples.push({engine,label:games[engine].label,current,menu:m,clips:pairs.map(([a,b])=>({a,b,...compareFeel({...base,feel:a},b,create,paired)}))})
  byEngine[engine]=Object.fromEntries(keys.map(k=>[k,0]))
  for(const world of worlds)for(const pattern of routes)for(const difficulty of modes){
    const seed=1+(stats.measured*1531+449)%9999
    const c=cfg(engine,'flow',{world,pattern,difficulty,seed,target:[3,5,7][(worlds.indexOf(world)+modes.indexOf(difficulty))%3]})
    const v=measureFeel(c,create)
    stats.measured++
    function issue(type,detail){
      stats[type]++;byEngine[engine][type]++
      exceptions.push({type,c,...detail})
    }
    if(v.options.some(o=>!o.reading))issue('missing',{options:v.options})
    if(new Set(v.options.map(o=>o.caption)).size!==3)issue('sameCaption',{options:v.options})
    for(const [a,b] of pairs){
      const first={...c,feel:a},last={...c,feel:b}
      const read=compareFeel(first,b,create,paired)
      stats.compared++
      if(!read.first||read.sameEnd){
        issue(read.timingOnly?'timingOnly':!read.first?'identical':'converged',{pair:[a,b],first:read.first,end:read.end})
      }
      if(engine==='logic'){
        const close=boardStep(create,first,last)
        assert.ok(close)
        while(close.step()){}
        assert.ok(close.sameEnd&&close.sides.every(x=>Number.isInteger(x.stopped)))
        assert.deepEqual(close.sides.map(x=>x.stopped),[a,b].map(f=>v.options.find(o=>o.feel===f).reading.ticks))
      }
    }
  }
}
console.log(JSON.stringify(stats))
for(const [key,v]of Object.entries(byEngine))if(Object.values(v).some(Boolean))console.log(key,JSON.stringify(v))
const output={stats,byEngine,examples,exceptions}
const path=new URL('examples.json',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(path,JSON.stringify(output,null,2)+'\n')
else assert.equal(JSON.stringify(output)===JSON.stringify(JSON.parse(readFileSync(path))),true,'生产说明、动作或片段已有变化，另存复核。')

