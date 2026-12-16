import {advanceClock,clockRate,edgeBuffer} from '../../studio/forge/runtime.mjs'
import {createScene as pulse} from '../../production/forge/pulse/index.mjs'
import {createScene as duel} from '../../production/forge/duel/index.mjs'
import {comparisonRuns} from './compare.mjs'

// 固定每个显示帧 1/60 秒。使用真实时钟速率和输入边沿，不把计时标签差当作操作差。
function run(factory,cfg,commands){
  let debt=0,award=0,score=0
  const edges=edgeBuffer(),actor=factory(cfg),log=[]
  for(const {left,right,action} of commands){
    const raw=(left?1:0)|(right?2:0)|(action?16:0)
    edges.push(raw)
    const rate=clockRate(cfg,!!raw,award)
    award=Math.max(0,award-1000/60)
    debt=advanceClock(debt,rate/60,dt=>{
      const k=edges.take()
      actor.step(dt,{left:!!(k&1),right:!!(k&2),action:!!(k&16)})
    })
    const t=actor.snapshot()
    if(t.score>score)award=124
    score=t.score
    log.push([t.tick,t.score,t.misses,t.hits,t.last,t.phase,t.lane,t.dodges,t.event,t.buffered,t.hp])
  }
  const {tick,misses,hits,last,phase,lane,dodges,hp}=actor.snapshot()
  return {log,end:{tick,score,misses,hits,last,phase,lane,dodges,hp}}
}
export function baseline(first,options,proposed){
  const {engine,pattern}=first,factory=engine==='pulse'?pulse:duel
  const cases=[]
  for(const seed of [39,555,2037])for(const difficulty of ['easy','normal','hard']){
    const cfg={engine,pattern,seed,difficulty,world:'dusk',target:7}
    const rows=comparisonRuns(factory,cfg)
    if(!rows)throw Error('未经演练的分支')
    for(const row of rows){
      const observe=v=>run(factory,{...cfg,feel:v.feel,tempo:v.tempo},row.keys)
      const current=observe(proposed)
      for(const prior of options){
        const old=observe(prior)
        const same=JSON.stringify(old.log)===JSON.stringify(current.log)
        const changed=['score','hits','misses','dodges','hp'].some(key=>old.end[key]!==current.end[key])
        cases.push({prior:prior.feel+'.'+(prior.tempo||'standard'),same,changed,caseName:row.caseName,
          seed,difficulty,old:old.end,now:current.end})
      }
    }
  }
  return {windows:cases.length,same:cases.filter(x=>x.same).length,changed:cases.filter(x=>x.changed).length,
    example:cases.find(x=>x.seed===39&&x.difficulty==='normal'&&x.caseName==='early')}
}
