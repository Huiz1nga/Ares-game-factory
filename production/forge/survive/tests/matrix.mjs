import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {sample,steer,replay,fixed,breeze,guardian,noDash} from './replay.mjs'

// 首次直奔金光，保留所有失败。仅失败配置再择路，使用同一转向器、同一组按键和同一种子。
export function verify(){
  const stats={configs:0,idleLosses:0,firstWins:0,alternateWins:0,unresolved:[],firstFailures:[]}
  const worlds=['alpine','dusk','neon','ink']
  for(const pattern of ['sweep','switch','pulse'])for(const feel of ['flow','snap','weight'])
    for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7])for(const seed of [1,73,9999]){
      const config={...sample,pattern,feel,difficulty,target,seed}
      const first=replay(config,steer(config))
      let run=first,route='gold'
      if(first.final.status!=='won'){
        for(const choice of ['mixed',1,2,4,8,16,32]){
          if(typeof choice==='number'&&choice>=2**target)break
          const alternate=replay(config,steer(config,choice))
          if(alternate.final.status==='won'){run=alternate;route=choice;break}
        }
        stats.firstFailures.push({pattern,feel,difficulty,target,seed,first:first.final,route,next:run.final})
      }
      for(const world of worlds){
        const variant={...config,world}
        const idle=replay(variant,()=>({}))
        assert.equal(idle.final.status,'lost')
        assert.equal(idle.final.score,0)
        stats.idleLosses++
        stats.configs++
        const check=replay(variant,fixed(first.inputs))
        assert.deepEqual(check.final,first.final)
        assert.deepEqual(check.events,first.events)
        if(first.final.status==='won')stats.firstWins++
        else if(run.final.status==='won'){
          const retry=replay(variant,fixed(run.inputs))
          assert.deepEqual(retry.final,run.final)
          assert.deepEqual(retry.events,run.events)
          stats.alternateWins++
        }else stats.unresolved.push(variant)
      }
    }
  return stats
}
if(process.argv.includes('--record')){
  const bytes=await readFile(new URL('../index.mjs',import.meta.url))
  const hard={...sample,pattern:'switch',difficulty:'hard',seed:1,target:7}
  const evidence={
    synthetic:true,source:createHash('sha256').update(bytes).digest('hex'),fps:60,
    matrix:verify(),
    guardian:replay(sample,fixed(guardian)),
    guardianSameDirections:replay(sample,fixed(noDash(guardian))),
    breeze:replay(sample,fixed(breeze)),
    breezeSameDirections:replay(sample,fixed(noDash(breeze))),
    idle:replay(sample,()=>({})),
    hardFirst:replay(hard,steer(hard)),hardDetour:replay(hard,steer(hard,2))
  }
  await writeFile(new URL('../evidence/replay.json',import.meta.url),JSON.stringify(evidence,null,2)+'\n')
  const {firstFailures,...brief}=evidence.matrix
  console.log('矩阵',brief,'首次失败规则组合',firstFailures.length)
  for(const [name,r] of Object.entries(evidence))if(r.final)console.log(name,r.final.status,r.final.score,r.final.dodges,r.final.time)
}
