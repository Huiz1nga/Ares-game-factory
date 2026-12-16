import {createScene as story} from '../../forge/story/index.mjs'
import {createScene as quest} from '../../forge/quest/index.mjs'
import {withConsequence} from './index.mjs'
import assert from 'node:assert/strict'

export const cfg=(engine,opts={})=>({engine,world:engine==='story'?'ink':'alpine',pattern:'sweep',feel:'flow',
  target:5,difficulty:'normal',seed:73,...opts})
export function trial(engine,enabled=true,opts={}){
  const config=cfg(engine,opts)
  const make=withConsequence(engine==='story'?story:quest,enabled)
  const scene=make(config)
  const snap=()=>scene.snapshot()
  const dt=1/60
  const press=(keys={},frames=1)=>{
    for(let i=0;i<frames;i++)scene.step(dt,keys)
    return snap()
  }
  function click(index,frames=12){
    press({[index===0?'left':'right']:true,action:true})
    return press({},frames)
  }
  function indexOf(key){
    const index=snap().options.findIndex(o=>(engine==='story'?o.actor:o.kind)===key)
    assert.notEqual(index,-1)
    return index
  }
  function finish(){
    for(let i=0;i<1200&&snap().phase==='run'&&snap().status==='playing';i++){
      const s=snap(), dx=s.next?.x-s.x
      const need=s.mission.stars-s.stars
      const conserve=s.stamina<2&&s.nodes.length-s.cursor>need
      const jump=need>0&&s.grounded&&!(s.held&4)&&!conserve&&dx>30&&dx<106
      scene.step(dt,{right:true,action:jump})
    }
    if(snap().status==='playing'){
      assert.equal(snap().phase,'report')
      press({action:true});press({})
    }
    return snap()
  }
  function play(key){
    const s=click(indexOf(key))
    if(s.phase==='reply')return click(1)
    if(s.phase==='run')return finish()
    return s
  }
  return {scene,snap,press,click,indexOf,play,finish}
}
export function compact(s){
  return {status:s.status,phase:s.phase,score:s.score,options:s.options.map(o=>({
    id:o.actor??o.kind,allowed:o.consequence?.allowed??true,stamp:o.consequence?.cost??null,
    refill:o.consequence?.gain??null,warning:o.warning||undefined})),
    balance:s.consequence?.balance??null,rejected:s.consequence?.rejected??null}
}

