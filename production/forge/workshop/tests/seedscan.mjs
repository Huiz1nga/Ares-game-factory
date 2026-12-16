// Full configured seed range at the tightest deadline and slowest station travel.
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {demo,replay} from './matrix.mjs'

const result={synthetic:true,human:false,source:createHash('sha256').update(readFileSync(new URL('../index.mjs',import.meta.url))).digest('hex'),
  world:'ink',feel:'weight',difficulty:'hard',target:7,from:1,to:9999,routes:{}}
for(const pattern of ['pulse','switch','sweep']){
  const stats={won:0,fastest:Infinity,slowest:0,leastCoins:Infinity,mostCoins:0}
  for(let seed=result.from;seed<=result.to;seed++){
    const config={...demo,pattern,seed,feel:result.feel,world:result.world,difficulty:result.difficulty,target:result.target}
    const {tick,state}=replay(config)
    stats.won++
    if(tick>stats.slowest){stats.slowest=tick;stats.slowestSeed=seed}
    stats.fastest=Math.min(tick,stats.fastest)
    stats.leastCoins=Math.min(state.coins,stats.leastCoins)
    stats.mostCoins=Math.max(state.coins,stats.mostCoins)
  }
  result.routes[pattern]=stats
  console.log(pattern,stats)
}
if(process.argv.includes('--record'))writeFileSync(new URL('../evidence/seedscan.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
