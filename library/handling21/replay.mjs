import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createScene as pulse} from '../../production/forge/pulse/index.mjs'
import {createScene as duel} from '../../production/forge/duel/index.mjs'
import {clockRate} from '../../studio/forge/runtime.mjs'
import {comparisonRuns} from './compare.mjs'

// 记录模拟 Web Audio 节点调度。不发声，不测延迟，不能据此推定音色或听感。
function traceSounds(factory,cfg,keys){
  const events=[],quiet=()=>{},param={setValueAtTime:quiet,linearRampToValueAtTime:quiet,exponentialRampToValueAtTime:quiet}
  const ctx={currentTime:0,state:'running',destination:{},
    createGain:()=>({connect:quiet,disconnect:quiet,gain:{...param}}),
    createOscillator(){
      let hz=null
      return {connect:quiet,disconnect:quiet,stop:quiet,
        frequency:{...param,setValueAtTime:value=>{hz=value}},
        start(when){events.push({hz,tick:Math.round(ctx.currentTime*60),when,type:this.type})}}
    }}
  const s=factory(cfg)
  assert.ok(s.audio(ctx,true))
  for(const [i,key] of keys.entries()){
    ctx.currentTime=(i+1)/60
    s.step(1/60,key)
  }
  s.dispose()
  return events
}
const branches=['pulse.pulse','duel.pulse','duel.sweep','duel.switch']
export function replay(){
  const totals={setups:0,pairs:0,different:0,same:0,judgementSoundPairs:0,byBranch:{}},examples=[]
  for(const [i,seed] of [1,17,39,88,240,557,1370,5321,9999].entries())for(const difficulty of ['easy','normal','hard']){
    const base={world:['ink','alpine','dusk','neon'][i%4],target:[3,5,7][i%3],difficulty,seed,tempo:'steady'}
    totals.setups++
    for(const b of branches){
      const [engine,pattern]=b.split('.'),cfg={...base,engine,pattern}
      const beat=engine==='pulse',factory=beat?pulse:duel
      for(const active of [true,false])for(const award of [0,120])assert.equal(clockRate(cfg,active,award),1)
      const res=comparisonRuns(factory,cfg)
      assert.ok(res)
      for(const {keys,outcomes,caseName} of res){
        const point=beat?'hits':'score'
        const expected=caseName==='early'?[1,0]:caseName==='lateMove'?[0,1]:
          ['onCue','onBeat'].includes(caseName)?[1,1]:[0,0]
        assert.deepEqual(outcomes.map(x=>x[point]),expected)
        assert.deepEqual(outcomes.map(x=>x.misses),expected.map(x=>1-x))
        if(beat){
          const grades={early:['good','early'],tooEarly:['early','early'],onBeat:['perfect','perfect'],heldFromPickup:['miss','miss']}
          assert.deepEqual(outcomes.map(x=>x.last),grades[caseName])
        }
        const scheduled=[]
        for(const entry of outcomes){
          const c={...cfg,feel:entry.feel},scene=factory(c),init=scene.snapshot()
          const run=()=>{
            for(const k of keys)scene.step(1/60,k)
            return scene.snapshot()
          }
          const result=run()
          assert.equal(result[point],entry[point])
          scene.reset()
          assert.deepEqual(scene.snapshot(),init)
          assert.deepEqual(run(),result)
          if(beat){
            const messages=traceSounds(factory,c,keys)
            const silence=traceSounds(factory,c,keys.map(()=>({})))
            const extra=messages.filter(m=>!silence.some(n=>m.tick===n.tick&&m.hz===n.hz&&m.type===n.type&&m.when===n.when))
            const count={early:1,good:1,perfect:2,miss:0}[entry.last]
            assert.equal(extra.length,count)
            if(extra.length){
              assert.equal(extra[0].tick,keys.findIndex(k=>k.action)+1)
              assert.equal(extra[0].type,entry.last==='early'?'triangle':'sine')
            }
            scheduled.push(extra.map(x=>x.type))
          }
        }
        totals.pairs++
        if(beat)totals.judgementSoundPairs++
        totals.byBranch[b]=(totals.byBranch[b]??0)+1
        totals[expected[0]===expected[1]?'same':'different']++
        if(seed===39&&difficulty==='normal'){
          const commands=keys.flatMap((k,i)=>Object.values(k).some(Boolean)?[[i+1,Object.keys(k).filter(name=>k[name])]]:[])
          examples.push({cfg,caseName,steps:keys.length,commands,outcomes,extraComparedWithIdle:scheduled})
        }
      }
    }
  }
  return {totals,examples}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {totals,examples}=replay()
  console.log(totals)
  for(const x of examples.filter(x=>x.caseName==='early').slice(0,2))console.log(JSON.stringify(x))
}
