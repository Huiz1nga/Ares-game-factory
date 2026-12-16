import {forkKit} from '../../../studio/highlights/portable/choice/engine.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {tapes} from '../../../studio/highlights/portable/choice/tapes.mjs'
import {factory} from '../../phase5c/playback.mjs'
import {games} from '../../../fusion/weave/components.mjs'
import {writeFileSync} from 'node:fs'
const test=forkKit(),kit=batonKit(),attempts=[]
const cases=process.argv.includes('--long')?[31,493,880]:[31]
for(const engine of [...Object.keys(games),'promise','roster']){
  let before=attempts.length,stats={ok:0,score:0,join:0}
  const make=await factory({engine})
  for(const pattern of ['promise','roster'].includes(engine)?['sweep']:['sweep','switch','pulse']){
    for(const feel of ['flow','snap','weight'])for(const seed of cases)for(const difficulty of ['normal','easy','hard']){
      const c={engine,pattern,seed,world:'alpine',target:5,feel,difficulty}
      const t=performance.now(),r=test.pick(make,c,kit,{table:tapes[c.engine]})
      const ms=performance.now()-t
      stats.ok+=+!!r;stats.score+=+!!r?.impact.changed.includes('进度');stats.join+=+!!r?.point
      attempts.push({c,ms,result:r?.impact.summary||null,labels:r?.labels,from:r?.d.from,length:r?.d.length,here:r?.here,lead:r?.point?test.count(r.point.runs):0})
    }
  }
  console.log(engine,attempts.length-before,stats.ok,stats.score,stats.join)
}
writeFileSync(new URL('../../../.local/p19/probes.json',import.meta.url),JSON.stringify(attempts)+'\n')
const times=attempts.map(x=>x.ms).sort((a,b)=>a-b)
console.log('tested',attempts.length,'supported',attempts.filter(x=>x.result).length,'P95',times[Math.floor(times.length*.95)],'max',times.at(-1))
