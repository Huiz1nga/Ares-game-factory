// 自造训练局。输入留在同一局面内交叉回放，不能据此评判玩家或原作。
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {createScene as aim} from '../../production/forge/aim/index.mjs'
import {createScene as jump} from '../../production/forge/jump/index.mjs'
import {createScene as drive} from '../../production/forge/drive/index.mjs'
import {createScene as sport} from '../../production/forge/sport/index.mjs'
import {createScene as survive} from '../../production/forge/survive/index.mjs'
import {contract} from './contract.mjs'
import {contrast} from './probe.mjs'
const factories={aim,jump,drive,sport,survive}
const types=['follow','reverse','rudder','height','lift','gentle','direct','cursor','balance','edge','redirect']
const seeds=[1,13,29,47,312,944,5317,9999]
const worlds=['ink','dusk','alpine','neon']
export function exercise(type,config){
  const factory=factories[config.engine]
  const traces=contrast(factory,config,type)
  assert.ok(traces)
  for(const {keys,outcomes} of traces){
    assert.ok(keys.length&&keys.length<=300)
    for(const output of outcomes){
      const scene=factory({...config,feel:output.feel,tempo:'steady'})
      const first=scene.snapshot()
      const run=()=>{
        for(const k of keys)scene.step(1/60,k)
        return scene.snapshot()
      }
      const result=run()
      if(config.engine==='aim')assert.equal(result.score,output.score)
      if(config.engine==='sport')assert.equal(result.shots,output.shots)
      scene.reset()
      assert.deepEqual(scene.snapshot(),first)
      assert.deepEqual(run(),result)
    }
  }
  const [[a,b],second]=traces.map(t=>t.outcomes)
  if(type==='follow'||type==='cursor'){
    assert.equal(a.score,1)
    assert.equal(second[1].score,1)
    assert.ok(a.ready&&second[1].ready)
    assert.ok(a.ready!==b.ready||second[0].ready!==second[1].ready||a.score!==b.score||second[0].score!==second[1].score)
  }else if(type==='rudder'||type==='gentle'){
    assert.ok(a.peak<b.peak&&a.afterRelease>b.afterRelease)
  }else if(type==='direct'){
    assert.ok(a.initialSpeed>b.initialSpeed&&a.framesToNonpositive<b.framesToNonpositive)
  }else if(type==='height'){
    assert.ok(second[0].height>a.height&&second[1].height>b.height)
  }else if(type==='lift'){
    assert.ok(a.power<b.power&&a.shots===1&&b.shots===1&&second.every(x=>x.shots===0))
  }else{
    assert.ok(a.framesToNonpositive>b.framesToNonpositive)
    if(type!=='redirect')assert.ok(a.grounded&&b.grounded)
    if(type==='reverse')assert.ok(second[1].grounded&&second[0].grounded===(config.difficulty==='easy'))
    if(type==='balance'||type==='edge')assert.ok(second[0].grounded&&!second[1].grounded)
  }
  return traces
}
export function verifyTrials(){
  const cases={},summary={setups:0,relations:types.length,pairs:0,tracking:{same:0,different:0},easyRescue:0,reverseOff:0}
  for(const [i,seed] of seeds.entries())for(const difficulty of ['easy','normal','hard']){
    const settings={world:worlds[i%4],seed,difficulty,target:[3,5,7][i%3]}
    summary.setups++
    for(const type of types){
      const [engine,pattern]=contract(type).scene.split('.')
      const runs=exercise(type,{engine,pattern,...settings})
      summary.pairs+=runs.length
      if(type==='follow')for(const {outcomes:[a,b]} of runs)summary.tracking[a.score===b.score?'same':'different']++
      if(type==='reverse')summary[runs[1].outcomes[0].grounded?'easyRescue':'reverseOff']++
      if(seed===47&&difficulty==='normal'||seed===29&&difficulty==='hard'&&type==='follow'){
        cases[type+(difficulty==='hard'?'-hard':'')]={settings,scene:engine+'.'+pattern,
          runs:runs.map(({keys,reference,kind,n,outcomes})=>({kind,reference,n,ticks:keys.length,outcomes}))}
      }
    }
  }
  return JSON.parse(JSON.stringify({summary,cases}))
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {summary,cases}=verifyTrials()
  console.log(summary)
  for(const name of ['follow-hard','reverse','gentle'])console.log(name,JSON.stringify(cases[name]))
}
