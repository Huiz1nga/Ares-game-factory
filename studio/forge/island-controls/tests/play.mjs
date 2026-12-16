// Public API probes. Step the adapters exactly once per game step.
import assert from 'node:assert/strict'
import {createScene as build} from '../../../../production/forge/construct/index.mjs'
import {createScene as dive} from '../../../../production/forge/expedition/index.mjs'
import * as tips from '../index.mjs'
export const create=c=>c.engine==='construct'?build(c):dive(c)
export const config=(engine,pattern,edits={})=>({engine,pattern,seed:4819,world:'dusk',feel:'flow',target:5,difficulty:'normal',...edits})
export const patterns=['sweep','switch','pulse']
export const modes=['construct','expedition'].flatMap(e=>patterns.map(p=>config(e,p)))
export const xy=i=>({x:76+100*(i%7),y:88+81*Math.floor(i/7)})
export function session(c){
  const g=create(c),nav=tips.createGestures(c)
  const read=g.snapshot
  function run(keys={},n=1){
    while(n-->0)g.step(1/60,keys)
    return read()
  }
  function touch(point,until){
    const {x,y}=point
    assert.ok(nav.tap(x,y,read()))
    for(let frame=0;nav.pending()&&frame<548;frame++){
      const s=run(nav.step(read())||{})
      if(until?.(s)){
        nav.clear()
        return s
      }
    }
    assert.ok(!nav.pending())
    return read()
  }
  function text(){
    const s=read()
    const v=tips.feedbackFor(c,s)
    assert.deepEqual(s,read())
    return v
  }
  return {g,read,nav,run,touch,text}
}
