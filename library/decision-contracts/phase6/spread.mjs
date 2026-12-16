import {prove} from '../probe.mjs'
import {additional,sha} from './history.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {getJSON} from './run.mjs'

export async function spread(save=false){
  const seeds=[1,3333,6667,9999],worlds=['alpine','dusk','neon','ink']
  const difficulties=['easy','normal','hard'],feels=['snap','flow','weight'],targets=[3,5,7]
  const results={}
  for(const key of additional){
    const [engine,pattern]=key.split('.')
    const detail=[],facts={}
    const count=k=>facts[k]=(facts[k]||0)+1
    for(const [i,seed] of seeds.entries())for(const [d,difficulty] of difficulties.entries())
      for(const [f,feel] of feels.entries())for(const [t,target] of targets.entries()){
        const config={seed,difficulty,feel,target,world:worlds[(i+d+f+t)%4]}
        const {A,B}=await prove(engine,pattern,null,config)
        detail.push([config,A,B])
        const a=A.observed,b=B.observed
        if(engine==='construct'){
          assert.equal(b.recovered.score,1)
          count('corrected')
          if(pattern==='switch')count(a.turns?'rotated':'initial')
          if(pattern==='pulse')count(a.rockCount?'rockAlongEdge':'onlyWalls')
        }else{
          assert.equal(a.preDock,47)
          assert.equal(b.preDock,47)
          assert.equal(a.returns,1)
          assert.equal(b.returns,1)
          if(pattern==='pulse')count(a.oxygen>b.oxygen?'waitUsesMore':a.oxygen<b.oxygen?'waitUsesLess':'equalOxygen')
          if(pattern==='switch')count(b.stock.sun?'sunStored':'moonStored')
          if(pattern==='sweep')count(a.bankTick<b.bankTick?'shallowEarlier':'deepNotLater')
        }
      }
    assert.equal(detail.length,108)
    results[key]={count:detail.length,facts,observationsSHA256:sha(JSON.stringify(detail))}
  }
  const report={seeds,worlds,difficulties,feels,targets,results}
  if(save)writeFileSync(new URL('spread.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  assert.deepEqual(report,getJSON('spread.json'))
  return results
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)
  console.log(await spread(process.argv[2]==='--record'))
