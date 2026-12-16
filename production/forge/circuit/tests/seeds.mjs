import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'

// Each seed gets the three mechanisms. Other dimensions follow independent cycles.
const stats=[]
for(const pattern of ['sweep','switch','pulse']){
  let minFrames=Infinity,maxFrames=0,maxMoves=0,minMoves=Infinity,oneStep=0
  const distinct=new Set()
  for(let seed=1;seed<=9999;seed++){
    const config={engine:'circuit',pattern,seed,target:[3,5,7][seed%3],
      difficulty:['easy','normal','hard'][Math.floor(seed/3)%3],
      feel:['weight','flow','snap'][Math.floor(seed/9)%3],
      world:['ink','dusk','alpine','neon'][Math.floor(seed/27)%4]}
    const game=createScene(config),driver=makeDriver(config)
    let s=game.snapshot()
    assert.equal(s.score,0,JSON.stringify(config))
    assert.equal(s.tiles.filter(t=>t.goal).length,s.target)
    distinct.add(s.tiles.map(t=>String.fromCharCode(33+t.ports+t.goal*16+t.source*48+(t.partner+1)*96)).join(''))
    try{
      while(s.status==='playing'&&s.tick<1400){
        game.step(1/60,driver(s,s.tick))
        s=game.snapshot()
      }
    }catch(e){console.error(config);throw e}
    assert.equal(s.status,'won',JSON.stringify(config));assert.equal(s.score,s.target)
    if(s.moves===1)oneStep++
    minFrames=Math.min(minFrames,s.tick);maxFrames=Math.max(maxFrames,s.tick)
    minMoves=Math.min(minMoves,s.moves);maxMoves=Math.max(maxMoves,s.moves)
  }
  stats.push({pattern,runs:9999,distinct:distinct.size,minFrames,maxFrames,minMoves,maxMoves,oneStep})
}
console.table(stats)
