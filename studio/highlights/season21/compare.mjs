// 某些 V8 版本的三角函数有末位浮点差异。保留原始摘要，仅对非整数连续量使用录制器的误差界。
import assert from 'node:assert/strict'
import {decorate} from '../../forge/finish.mjs'
import {digest,decode,expand} from './choreography.mjs'

export async function reference(c,q,idle){
  const {createScene}=await import('../../../production/forge/'+c.engine+'/index.mjs')
  const make=decorate(createScene,true)
  const points={}
  const samples=[['lead',[],q.startHash],['main',q.afterRuns,q.endHash],['other',q.alternateRuns,q.altHash]]
  // 对照图只画两个选择。播放器验收则另传入不按键的等长轨迹。
  if(idle)samples.push(['idle',idle.runs,idle.endHash])
  for(const [name,runs,expected] of samples){
    const scene=make(c.config)
    for(const mask of expand(q.beforeRuns.concat(runs)))scene.step(1/60,decode(mask))
    const state=scene.snapshot()
    assert.equal(digest(state),expected)
    points[name]=state
  }
  return (name,browserState)=>{
    const source=points[name],hash=digest(browserState),nodeHash=digest(source)
    const offsets={}
    function match(a,b,key){
      if(a===b)return
      if(a&&b&&typeof a==='object'&&typeof b==='object'){
        assert.equal(Array.isArray(a),Array.isArray(b))
        assert.deepEqual(Object.keys(b),Object.keys(a))
        for(const k of Object.keys(a))match(a[k],b[k],key?key+'.'+k:k)
      }else if(typeof a==='number'&&typeof b==='number'&&!Number.isInteger(a)&&!Number.isInteger(b)){
        const d=Math.abs(a-b)
        assert.ok(d<=1e-12,c.id+' '+name+' '+key+' 差值 '+d)
        offsets[key]=d
      }else assert.deepEqual(b,a,c.id+' '+name+' '+key)
    }
    match(source,browserState,'')
    if(hash!==nodeHash)assert.ok(Object.keys(offsets).length)
    return {hash,nodeHash,offsets}
  }
}
