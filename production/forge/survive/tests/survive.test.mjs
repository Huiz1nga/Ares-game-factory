import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import * as runtime from '../index.mjs'
import {verify} from './matrix.mjs'
import {sample,replay,steer,dt,guardian,breeze,noDash,fixed} from './replay.mjs'
const {createScene}=runtime
function advance(scene,n,input={}){
  for(let i=0;i<n;i++)scene.step(dt,input)
  return scene.snapshot()
}
function begin(config=sample){return createScene(config)}

test('单个导出、拒绝非法配置、首帧静止、快照独立、无网络或时钟',()=>{
  assert.deepEqual(Object.keys(runtime),['createScene'])
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/\b(import|eval|Function|fetch|XMLHttpRequest|WebSocket|requestAnimationFrame|localStorage|sessionStorage|setTimeout|Date)\b|Math\.random|https?:/)
  for(const [field,value] of [['engine','fly'],['world','test'],['pattern','random'],['seed',0],['seed',1.1],['seed',10000],
     ['target',6],['difficulty','insane'],['feel','smooth']]){
    assert.throws(()=>begin({...sample,[field]:value}),/配置有误/)
  }
  const scene=begin(),f=scene.snapshot()
  assert.deepEqual(Object.keys(scene).sort(),['draw','reset','snapshot','step'])
  assert.equal(f.time,0);assert.equal(f.status,'playing');assert.equal(f.target,3)
  const touched=scene.snapshot()
  touched.foes[0].x=0;touched.cores.length=0;touched.hp=0
  for(const bad of [NaN,0,-1,Infinity])scene.step(bad,{right:true})
  assert.deepEqual(scene.snapshot(),f)
  assert.notDeepEqual(begin({...sample,seed:74}).snapshot().cores,f.cores)
})

test('双轴归一、反向抵消、手感起步与松手滑行、场地边界',()=>{
  const response={}
  for(const feel of ['flow','snap','weight']){
    const scene=begin({...sample,feel})
    const f=advance(scene,12,{right:true})
    const held=advance(scene,18,{right:true})
    const release=advance(scene,30)
    response[feel]={vxAt200ms:+f.vx.toFixed(2),coastPxIn500ms:+(release.x-held.x).toFixed(2),radius:f.radius,recharge:f.recharge}
    scene.reset()
    const d=advance(scene,12,{right:true,up:true})
    assert.ok(d.y<275&&d.x>480&&Math.abs(Math.hypot(d.vx,d.vy)-f.vx)<1e-6)
    scene.reset()
    const still=advance(scene,12,{left:true,right:true,down:true,up:true})
    assert.equal(still.x,480);assert.equal(still.y,275)
    scene.reset()
    const edge=advance(scene,120,{down:true,action:true})
    assert.equal(edge.y,453)
  }
  const {flow,snap,weight}=response
  assert.ok(snap.vxAt200ms>flow.vxAt200ms&&flow.vxAt200ms>weight.vxAt200ms)
  assert.ok(weight.coastPxIn500ms>flow.coastPxIn500ms&&flow.coastPxIn500ms>snap.coastPxIn500ms)
  console.log('手感',JSON.stringify(response))
})

test('按下沿闪避，持有不连发，冷却内重复无效，重开清除按键',()=>{
  const scene=begin()
  const start=advance(scene,1,{left:true,action:true})
  assert.equal(start.dashes,1);assert.ok(start.dash>0&&start.inv>0)
  advance(scene,3)
  assert.equal(advance(scene,1,{action:true}).dashes,1)
  const late=advance(scene,103,{action:true})
  assert.equal(late.dashes,1);assert.equal(late.cooldown,0)
  advance(scene,1)
  assert.equal(advance(scene,1,{action:true}).dashes,2)
  scene.reset()
  assert.deepEqual(advance(scene,1,{left:true,action:true}),start)
})

test('主动转向追踪，冲刺预警位置固定，突进后停顿，接触后有保护时间',()=>{
  const scene=begin()
  const first=scene.snapshot().foes[0]
  const chase=advance(scene,40,{up:true}).foes[0]
  assert.ok(chase.x>first.x&&chase.y>first.y)
  const mirror=advance(begin(),40,{down:true}).foes[0]
  assert.ok(mirror.vy>chase.vy)
  scene.reset()
  const aimed=advance(scene,130).foes[2]
  assert.equal(aimed.state,'aim')
  const still=advance(scene,25,{down:true}).foes[2]
  assert.deepEqual([still.x,still.y,still.dx,still.dy],[aimed.x,aimed.y,aimed.dx,aimed.dy])
  const rush=advance(scene,20).foes[2]
  assert.equal(rush.state,'rush');assert.ok(rush.x<still.x)
  assert.equal(advance(scene,30).foes[2].state,'stun')
  const idle=replay(sample,()=>({}))
  assert.deepEqual(idle.events.map(o=>[o.frame,o.hp]),[[257,2],[328,1],[399,0]])
  assert.equal(idle.final.status,'lost')
})

test('成长二选一，护盾不叠层且能挡一次，青光加速与缩短冷却，拾取不重复',()=>{
  const scene=begin(),before=scene.snapshot()
  const a=advance(scene,70,{right:true})
  assert.ok(a.shield===1&&a.gold===1&&a.wind===0&&a.radius>before.radius)
  assert.equal(a.speed,before.speed)
  assert.notDeepEqual(a.cores,before.cores)
  assert.equal(advance(scene,7).score,1)
  scene.reset()
  const b=advance(scene,71,{left:true})
  assert.ok(b.gold===0&&b.wind===1&&b.speed>before.speed&&b.recharge<before.recharge)
  assert.equal(b.radius,before.radius)
  const fail=replay(sample,fixed(noDash(guardian)))
  assert.equal(fail.final.score,2)
  assert.equal(fail.final.blocks,1)
  assert.equal(fail.final.status,'lost')
  assert.deepEqual(fail.events.slice(1,3).map(e=>[e.shield,e.hp]),[[1,3],[0,3]])
})

test('两条无反馈轨迹通关，去掉闪避对照，停表与重开',()=>{
  const run=replay(sample,fixed(guardian))
  const fast=replay(sample,fixed(breeze))
  const control=replay(sample,fixed(noDash(breeze)))
  assert.deepEqual(run.events.filter(e=>e.event==='gold').map(e=>e.frame),[69,117,283])
  assert.deepEqual(fast.events.filter(e=>e.event==='wind').map(e=>e.frame),[70,118,230])
  assert.equal(fast.final.dodges,1)
  assert.equal(fast.events.find(e=>e.event==='evade').frame,190)
  assert.equal(control.events.find(e=>e.event==='hit').frame,192)
  assert.ok(control.final.time>fast.final.time)
  for(const [seq,status] of [[guardian,'won'],[breeze,'won'],[noDash(guardian),'lost'],[[],'lost']]){
    const scene=begin(),init=scene.snapshot(),play=fixed(seq)
    for(let i=1;i<=800;i++)scene.step(dt,play(null,i))
    const end=scene.snapshot()
    assert.equal(end.status,status)
    assert.deepEqual(advance(scene,15,{right:true,action:true}),end)
    scene.reset()
    assert.deepEqual(scene.snapshot(),init)
  }
})

test('三个刷点节奏，换路线保留困难折返首败',()=>{
  const [arc,turn,pulse]=['sweep','switch','pulse'].map(pattern=>{
    const s=advance(begin({...sample,pattern}),70,{right:true})
    return {x:s.cores.map(o=>o.x),y:s.cores.map(o=>o.y),count:s.foes.length}
  })
  assert.ok(arc.y.every(y=>y<156))
  assert.ok(turn.x.every(x=>x<200))
  assert.ok(pulse.x.every(x=>x>525&&x<570))
  assert.ok(turn.count>pulse.count)
  const hard={...sample,difficulty:'hard',pattern:'switch',seed:1,target:7}
  const first=replay(hard,steer(hard)),detour=replay(hard,steer(hard,2))
  assert.equal(first.final.status,'lost')
  assert.equal(first.final.score,4)
  assert.equal(detour.final.status,'won')
  assert.equal(detour.final.score,7)
  assert.ok(detour.final.wind>0)
})

test('全部世界、路线、手感、难度、目标和三个种子，胜负与四世界同输入复核',()=>{
  const {firstFailures,...stats}=verify()
  assert.deepEqual(stats,{configs:972,firstWins:928,alternateWins:44,idleLosses:972,unresolved:[]})
  assert.equal(firstFailures.length,11)
  console.log('回放',JSON.stringify(stats))
})
