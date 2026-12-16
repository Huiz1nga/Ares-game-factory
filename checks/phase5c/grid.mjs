// Full capability-grid stress test, independent of all fixed or sealed game-title draws.
import {available,profiles} from '../../studio/forge/all.mjs'
import {trace,apply,factory} from './playback.mjs'
import {digest} from '../phase5/common.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
const dir=resolve('.local/weave')
await mkdir(dir,{recursive:true})
const cells=[]
const stress=process.argv.includes('--stress')
for(const engine of available){
  const batch=[]
  for(const pattern of ['sweep','switch','pulse'])for(const world of ['ink','neon','alpine','dusk'])for(const feel of ['flow','weight','snap']){
    for(const [target,difficulty,seed] of stress?[[3,'easy',1],[7,'hard',9999]]:[[5,'normal',42]]){
      const config={engine,pattern,world,feel,seed,target,difficulty}
      try{
        const proof=await trace(config)
        const make=await factory(config),repeat=apply(make(config),proof.runs)
        const unchanged=apply(make(config),proof.runs,()=>0)
        const blind=apply(make(config),proof.runs,k=>k&16)
        const held=apply(make(config),proof.runs,()=>16)
        const {ticksExecuted,...last}=repeat
        const agreed=digest(last)===proof.end
        const playable=proof.reset&&agreed&&proof.status==='won'&&proof.score===target&&unchanged.score<target&&held.score<target
        batch.push({config,playable,reset:proof.reset,agreed,frames:ticksExecuted,score:proof.score,status:proof.status,
          noInput:unchanged.score,actionTimingOnly:blind.score,held:held.score,inputHash:digest(proof.runs),finalHash:proof.end})
      }catch(error){batch.push({config,playable:false,error:error.message.slice(0,170)})}
    }
  }
  cells.push(...batch)
  console.log(engine,batch.length,'won',batch.filter(v=>v.playable).length,'action timing only',batch.filter(v=>v.config.target===v.actionTimingOnly).length,'held',batch.filter(v=>v.config.target===v.held).length)
}
const failed=cells.filter(v=>!v.playable)
const report={humanEvidence:false,synthetic:true,subjects:'engine × pattern × world × feel; no title eligibility inferred',profileCount:profiles.length,stress,total:cells.length,won:cells.length-failed.length,failures:failed,cells}
await writeFile(dir+(stress?'/stress.json':'/grid.json'),JSON.stringify(report)+'\n')
if(failed.length)console.log('first failure',JSON.stringify(failed[0]).slice(0,325))
console.log('FINISHED',report.won,'of',report.total)
if(!stress&&failed.length)process.exitCode=1
