import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as api from '../index.mjs'
import {sample,replay,steer,fixedInput,dt} from './replay.mjs'

const {createScene}=api
const worlds=['alpine','dusk','neon','ink']
const controls=['flow','snap','weight']
const patterns=['sweep','switch','pulse']
const difficulties=['easy','normal','hard']
const stepN=(scene,n,input={})=>{
  for(let i=0;i<n;i++)scene.step(dt,input)
  return scene.snapshot()
}

test('单文件接口、初态、非法配置、外部对象隔离和重开',()=>{
  assert.deepEqual(Object.keys(api),['createScene'])
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/\b(import|eval|Function|fetch|XMLHttpRequest|WebSocket|requestAnimationFrame|localStorage|sessionStorage|setTimeout|Date)\b|Math\.random|https?:/)
  const scene=createScene(sample)
  assert.deepEqual(Object.keys(scene).sort(),['draw','reset','snapshot','step'])
  const initial=scene.snapshot()
  assert.equal(initial.status,'playing')
  assert.equal(initial.score,0)
  assert.equal(initial.target,5)
  assert.equal(initial.time,0)
  assert.equal(initial.z,0)
  const touched=scene.snapshot()
  touched.gate.x=NaN
  for(const dt of [0,-1,NaN,Infinity])scene.step(dt,{up:true})
  assert.deepEqual(scene.snapshot(),initial)
  stepN(scene,160,{right:true,up:true,action:true})
  scene.reset()
  assert.deepEqual(scene.snapshot(),initial)
  for(const [k,v] of [['engine','jump'],['seed',3.1],['seed',0],['seed',10000],['target',4],
    ['world','pink'],['pattern','grid'],['feel','calm'],['difficulty','expert']]){
    assert.throws(()=>createScene({...sample,[k]:v}),/配置有误/)
  }
})

test('持续方向输入、对向抵消、上下独立、转向和松手惯性差异',()=>{
  const metrics={}
  for(const feel of controls){
    const scene=createScene({...sample,feel})
    const up=stepN(scene,12,{up:true})
    assert.ok(up.y>19&&up.x===0&&up.pitch>0)
    scene.reset()
    const down=stepN(scene,12,{down:true})
    assert.ok(down.y<19&&down.x===0&&down.pitch<0)
    scene.reset()
    const both=stepN(scene,12,{left:true,right:true,up:true,down:true})
    assert.equal(both.x,0)
    assert.equal(both.y,19)
    scene.reset()
    const early=stepN(scene,12,{right:true})
    const held=stepN(scene,18,{right:true})
    const coasting=stepN(scene,30)
    assert.ok(early.x>0 && held.x>early.x && held.bank>early.bank && held.y===19)
    assert.ok(coasting.x>held.x && coasting.bank<held.bank)
    metrics[feel]={speedAt200ms:+early.vx.toFixed(3),driftIn500ms:+(coasting.x-held.x).toFixed(3),
      bankDegrees:+(held.bank*180/Math.PI).toFixed(2),radius:held.gate.radius}
  }
  const {snap,weight,flow}=metrics
  assert.ok(snap.speedAt200ms>flow.speedAt200ms && flow.speedAt200ms>weight.speedAt200ms)
  assert.ok(weight.driftIn500ms>flow.driftIn500ms && flow.driftIn500ms>snap.driftIn500ms)
  assert.ok(flow.radius>snap.radius)
  console.log('手感',JSON.stringify(metrics))
})

test('固定按键第 197、436、656 帧穿门，达到目标后冻结，无操作超出容错即失败',()=>{
  const p={...sample,target:3}
  const run=replay(p,fixedInput)
  assert.deepEqual(run.gates.map(x=>x.frame),[197,436,656])
  assert.equal(run.final.status,'won')
  assert.equal(run.final.misses,0)
  for(const [i,difficulty] of difficulties.entries()) {
    const scene=createScene({...p,difficulty})
    const initial=scene.snapshot()
    assert.equal(initial.retries,2-i)
    const terminal=stepN(scene,1200)
    assert.equal(terminal.status,'lost')
    assert.equal(terminal.misses,3-i)
    assert.equal(terminal.score,0)
    assert.equal(terminal.gate,null)
    assert.deepEqual(stepN(scene,60,{left:true,action:true}),terminal)
    scene.reset()
    assert.deepEqual(scene.snapshot(),initial)
  }
  const recovered=replay(p,f=>f.gateIndex===0?{}:steer(f,p.feel))
  assert.equal(recovered.final.status,'won')
  assert.deepEqual(recovered.gates.map(g=>g.score),[0,1,2,3])
  const winner=createScene(p)
  for(let i=0;i<656;i++)winner.step(dt,fixedInput(null,i))
  assert.deepEqual(stepN(winner,5,{action:true}),run.final)
})

test('同种子确定，世界不改变判定，路线形状、门距、高度、种子和加速都可测',()=>{
  const play=cfg=>replay(cfg,f=>steer(f,cfg.feel))
  const a=play(sample)
  assert.deepEqual(a,play(sample))
  for(const world of worlds)assert.deepEqual(a.gates,play({...sample,world}).gates)
  assert.notDeepEqual(a.gates,play({...sample,seed:74}).gates)
  const paths=patterns.map(pattern=>play({...sample,pattern}).gates.map(g=>g.gate))
  assert.ok(paths[1].every((gate,i)=>!i||gate.x*paths[1][i-1].x<0))
  assert.ok(paths[2][1].z-paths[2][0].z+30<paths[2][2].z-paths[2][1].z)
  assert.notDeepEqual(paths[0].map(g=>g.y),paths[1].map(g=>g.y))
  const fast=replay(sample,f=>steer(f,sample.feel,true))
  assert.ok(fast.final.time<a.final.time*.75 && fast.final.status==='won')
  console.log('5 门常速/持续加速',a.final.time.toFixed(2),fast.final.time.toFixed(2))
})

test('全部主题、路线、手感、难度、目标和三个种子交叉回放，对照常速与全程加速',()=>{
  let wins=0,losses=0
  for(const world of worlds)for(const pattern of patterns)for(const feel of controls)
    for(const difficulty of difficulties)for(const target of [3,5,7])for(const seed of [1,73,9999]){
      const config={engine:'fly',world,feel,pattern,difficulty,target,seed}
      for(const boost of [false,true]){
        const {final}=replay(config,f=>steer(f,feel,boost))
        assert.equal(final.status,'won',JSON.stringify({config,boost}))
        assert.equal(final.score,target)
        assert.equal(final.misses,0)
        wins++
      }
      const idle=replay(config,()=>({}))
      assert.equal(idle.final.status,'lost',JSON.stringify(config))
      losses++
    }
  assert.deepEqual([wins,losses],[1944,972])
  console.log('独立回放',wins,'胜',losses,'负')
})
