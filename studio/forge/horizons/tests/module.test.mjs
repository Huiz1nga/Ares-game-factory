import {test} from 'node:test'
import assert from 'node:assert/strict'
import {worldLayer} from '../index.mjs'
const engines=['story','quest','traverse'],worlds=['ink','dusk','neon','alpine']
test('可单独内联，三引擎 × 四世界 × 三模式可选，不扩展到无关配置',async()=>{
  const single='export default ('+worldLayer.toString()+')'
  const fn=(await import('data:text/javascript;base64,'+Buffer.from(single).toString('base64'))).default
  for(const engine of engines)for(const world of worlds)for(const pattern of ['pulse','switch','sweep']){
    const c={engine,world,pattern}
    const x=fn(c)
    assert.equal(x.summary,worldLayer(c).summary)
    assert.equal(typeof x.drawScene,'function')
    assert.equal(x.draw({},null,1),false) // no bound scene: never overlay actors
  }
  for(const c of [null,{}, {engine:'collect',world:'ink'},{engine:'quest',world:'other'},
    {engine:'story',world:'dusk',pattern:'invalid'},{engine:'traverse',world:'neon',target:8}]){
    assert.equal(fn(c),null)
  }
})
test('无画布能力时原场景只画一次，不读取私有字段、快照或输入',()=>{
  if(typeof OffscreenCanvas!=='undefined')return
  for(const engine of engines){
    const ctx={},scene={draw(c){assert.equal(c,ctx);count++}}
    let count=0
    const x=worldLayer({engine,world:'ink'},scene)
    assert.equal(x.draw(ctx,{},1),false)
    assert.equal(count,1)
    assert.equal(x.drawScene(ctx,scene,2),false)
    assert.equal(count,2)
  }
})
