import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {demo,replay} from './matrix.mjs'

const evidence={synthetic:true,human:false,source:createHash('sha256').update(readFileSync(new URL('../index.mjs',import.meta.url))).digest('hex'),
  world:'ink',feel:'weight',difficulty:'hard',target:7,from:1,to:9999,routes:{}}
for(const pattern of ['pulse','switch','sweep']){
  const stats={won:0,minFrames:Infinity,maxFrames:0,minPlays:Infinity,maxPlays:0}
  for(let seed=evidence.from;seed<=evidence.to;seed++){
    const config={...demo,pattern,seed,feel:evidence.feel,world:evidence.world,difficulty:evidence.difficulty,target:evidence.target}
    const {tick,state}=replay(config)
    stats.won++
    if(tick>stats.maxFrames){stats.maxFrames=tick;stats.longestSeed=seed}
    stats.minFrames=Math.min(tick,stats.minFrames)
    stats.minPlays=Math.min(state.plays,stats.minPlays)
    stats.maxPlays=Math.max(state.plays,stats.maxPlays)
  }
  evidence.routes[pattern]=stats
  console.log(pattern,stats)
}
if(process.argv.includes('--record'))writeFileSync(new URL('../evidence/seedscan.json',import.meta.url),JSON.stringify(evidence,null,2)+'\n')
