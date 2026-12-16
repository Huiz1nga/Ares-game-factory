import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'
import {infer} from './verify.mjs'

const worlds=['ink','alpine','neon','dusk']
const patterns=['sweep','switch','pulse']
const levels=['easy','normal','hard']
const feels=['flow','snap','weight']
const dt=1/60
const run=(scene,n,input={})=>{for(let i=0;i<n;i++)scene.step(dt,input)}
const tap=(scene,key='action')=>{scene.step(dt,{[key]:true});scene.step(dt,{})}
function point(scene,i) {
  const x=scene.snapshot().selected
  if(x!==i) tap(scene,(i-x+3)%3===1?'right':'left')
}
function choose(scene,i) {point(scene,i);tap(scene)}
function replay(scene) {
  const drive=makeDriver({})
  for(let i=0;i<800;i++) {
    const s=scene.snapshot()
    if(s.status!=='playing') break
    scene.step(dt,drive(s,i))
  }
  const s=scene.snapshot()
  assert.equal(s.status,'won')
  assert.equal(s.score,s.target)
  run(scene,120,{action:true,right:true})
  assert.deepEqual(scene.snapshot(),s)
  return s
}

test('324 种世界、玩法、难度、手感、目标组合经公开操作通关，同局重开完全一致',()=>{
  let count=0
  for (const world of worlds) for (const pattern of patterns) for(const difficulty of levels)
    for(const feel of feels) for (const target of [3,5,7]) {
      const config={world,pattern,difficulty,feel,target,seed:(count*3457)%9999+1}
      const scene=createScene(config)
      const first=scene.snapshot()
      assert.equal(first.status,'playing')
      const end=replay(scene)
      assert.equal(end.errors,0)
      assert.equal(end.score,target)
      scene.reset()
      assert.deepEqual(scene.snapshot(),first)
      assert.deepEqual(replay(scene),end)
      count++
    }
  assert.equal(count,324)
})

for(const pattern of patterns) for (const difficulty of levels) {
  const make=()=>createScene({pattern,difficulty,seed:9999,target:3})
  test(pattern+' '+difficulty+' · 空转、长按、猜中或只核一条都不能得分',()=>{
    const scene=make()
    const answer=infer(scene.snapshot())
    run(scene,3600)
    assert.equal(scene.snapshot().score,0)
    tap(scene,'up')
    choose(scene,answer[2])
    assert.equal(scene.snapshot().score,0)
    assert.equal(scene.snapshot().errors,0)
    assert.deepEqual(scene.snapshot().proof,[-1,-1])
    point(scene,answer[0])
    run(scene,720,{action:true})
    assert.deepEqual(scene.snapshot().proof,[answer[0],-1])
    run(scene,1)
    tap(scene,'down')
    choose(scene,answer[2])
    assert.equal(scene.snapshot().score,0)
    assert.equal(scene.snapshot().phase,1)
    assert.equal(scene.snapshot().errors,0)
    replay(scene)
  })
  test(pattern+' '+difficulty+' · 逐步误选、原位纠正、送错不计分、耗尽与复位',()=>{
    for(const phase of [0,1,2]) {
      const scene=make()
      const initial=scene.snapshot()
      assert.equal(initial.lives,4-levels.indexOf(difficulty))
      const answer=infer(initial)
      for(let i=0;i<phase;i++) choose(scene,answer[i])
      const before=scene.snapshot()
      choose(scene,(answer[phase]+1)%3)
      const s=scene.snapshot()
      assert.equal(s.phase,phase)
      assert.equal(s.errors,1)
      assert.equal(s.score,0)
      assert.deepEqual(s.proof,before.proof)
      assert.ok(s.feedback)
      const result=replay(scene)
      assert.equal(result.errors,1)
      assert.equal(result.lives,initial.maxLives)
      scene.reset()
      for(let i=0;i<initial.maxLives;i++) choose(scene,(answer[0]+1)%3)
      const lost=scene.snapshot()
      assert.equal(lost.status,'lost')
      assert.equal(lost.lives,0)
      run(scene,50,{action:true,left:true})
      assert.deepEqual(scene.snapshot(),lost)
      scene.reset()
      assert.deepEqual(scene.snapshot(),initial)
    }
  })
  test(pattern+' '+difficulty+' · 回看、撤销与下游证据依赖',()=>{
    const scene=make()
    const answer=infer(scene.snapshot())
    if(pattern==='pulse') {
      tap(scene,'down')
      choose(scene,answer[1])
      assert.equal(scene.snapshot().phase,0)
      assert.deepEqual(scene.snapshot().proof,[-1,-1])
    }
    choose(scene,answer[0])
    choose(scene,answer[1])
    tap(scene,'down')
    choose(scene,answer[0])
    assert.deepEqual(scene.snapshot().proof,[-1,pattern==='pulse'?-1:answer[1]])
    replay(scene)
  })
}

test('校钟偏差单变量反事实和 0/5 分等待边界',()=>{
  for(const difficulty of levels) for(let seed=1;seed<400;seed+=3) {
    const a=createScene({difficulty,pattern:'sweep',seed}).snapshot()
    const b=createScene({difficulty,pattern:'sweep',seed:seed+1}).snapshot()
    assert.deepEqual(a.options,b.options)
    assert.deepEqual({...a.clue,correction:b.clue.correction},b.clue)
    assert.notEqual(infer(a)[2],infer(b)[2])
  }
  const a=createScene({difficulty:'easy',seed:1}).snapshot()
  const wait=a.options.map(o=>o.depart-a.clue.dial-a.clue.correction)
  assert.ok(wait.includes(0)&&wait.includes(5))
})

test('换种子换题，换画面或手感保留同一推理关系',()=>{
  for(const pattern of patterns) {
    const sample=(seed,feel='flow',world='ink')=>createScene({seed,feel,world,pattern}).snapshot()
    const refs=new Set()
    for(let i=1;i<=80;i++){
      const r=sample(i)
      refs.add(JSON.stringify([r.notes,r.options]))
      for (const f of feels) for(const w of worlds) assert.deepEqual(infer(sample(i,f,w)),infer(r))
    }
    assert.ok(refs.size>70)
  }
})

test('左右同时按下中和，三档手感长按首发和复发符合帧数',()=>{
  for(const [feel,delay,interval] of [['flow',18,10],['snap',11,7],['weight',25,14]]) {
    const scene=createScene({feel})
    const pos=scene.snapshot().selected
    run(scene,80,{left:true,right:true})
    assert.equal(scene.snapshot().selected,pos)
    run(scene,1,{right:true})
    assert.equal(scene.snapshot().selected,pos,'松开左键不应让仍在按住的右键重发')
    run(scene,1)
    run(scene,delay,{right:true})
    assert.equal(scene.snapshot().selected,(pos+1)%3)
    run(scene,interval,{right:true})
    assert.equal(scene.snapshot().selected,(pos+2)%3)
    run(scene,1,{right:true})
    assert.equal(scene.snapshot().selected,pos)
  }
})

test('快照为值拷贝，修改嵌套字段不能改变关卡',()=>{
  for(const pattern of patterns) {
    const scene=createScene({pattern})
    const a=scene.snapshot(),b=scene.snapshot()
    b.options[0].town='伪造'
    if(b.clue.marks) b.clue.marks.fill('伪造')
    if(b.clue.route) {b.clue.route.fill(2);b.options[0].to.fill(8)}
    b.proof.fill(2)
    b.score=9
    assert.deepEqual(scene.snapshot(),a)
  }
})

test('绘制不演进状态，坐标有限，画布状态成对恢复',()=>{
  const fn=()=>{}
  let depth=0
  const ctx=new Proxy({
    save:()=>depth++,restore:()=>depth--,
    createLinearGradient:()=>({addColorStop:fn})
  },{get(o,k) {
    if(k in o) return o[k]
    return (...args)=>{for(const x of args) if(typeof x==='number') assert.ok(Number.isFinite(x),String(k))}
  }})
  for(const world of worlds) for(const pattern of patterns) {
    const scene=createScene({world,pattern})
    const driver=makeDriver({})
    for(let i=0;i<110;i++){
      const s=scene.snapshot()
      scene.draw(ctx)
      assert.deepEqual(s,scene.snapshot())
      assert.equal(depth,0)
      scene.step(dt,driver(s,i))
    }
  }
})

test('单模块可以内嵌，未依赖宿主资源或异步时钟',()=>{
  const text=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.equal((text.match(/export /g)||[]).length,1)
  assert.doesNotMatch(text,/\b(import|window|document|fetch|eval|setTimeout|Date|XMLHttpRequest|Audio|Image|localStorage)\b|Math\.random|https?:/)
})

test('先盖第二条再跳结论，回放能直接补第一条',()=>{
  for(const pattern of ['sweep','switch']) for(const difficulty of levels) {
    const scene=createScene({pattern,difficulty})
    const answer=infer(scene.snapshot())
    tap(scene,'down')
    choose(scene,answer[1])
    tap(scene,'up')
    assert.equal(scene.snapshot().phase,2)
    assert.deepEqual(scene.snapshot().proof,[-1,answer[1]])
    replay(scene)
  }
})

test('同一组票面仅改证据，时表支持三处去向，物证支持六种排除顺序',()=>{
  for(const pattern of ['sweep','switch']) for(const difficulty of levels) {
    const n=pattern==='sweep'?3:6
    const first=Array.from({length:n},(_,i)=>createScene({pattern,difficulty,seed:i+1}).snapshot())
    for(const s of first) {
      assert.deepEqual(s.options,first[0].options)
      assert.equal(s.selected,first[0].selected)
    }
    const all=first.map(infer)
    assert.equal(new Set(all.map(x=>x.join())).size,n)
    assert.equal(new Set(all.map(x=>x[2])).size,3)
  }
})

test('跨题保留扣心，连续两次无误才补一颗',()=>{
  for (const pattern of patterns){
    const scene=createScene({pattern,target:5,difficulty:'normal'})
    const s=scene.snapshot()
    choose(scene,(infer(s)[0]+1)%3)
    for(const lives of [2,2,3]){
      for(const i of infer(scene.snapshot())) choose(scene,i)
      assert.ok(scene.snapshot().settling)
      assert.equal(scene.snapshot().lives,lives)
      tap(scene)
    }
    replay(scene)
  }
})

test('反例回归 · 先划发车中位数的盲选规则不能稳定通关',()=>{
  // Reproduce the old shortcut. Read only ticket order, accepted stamps and hearts.
  for(const difficulty of levels) {
    let wins=0
    for(let seed=1;seed<=200;seed++) {
      const scene=createScene({pattern:'sweep',target:7,difficulty,seed})
      for(let round=0;round<7;round++) {
        const s=scene.snapshot()
        if(s.status!=='playing') break
        const sorted=[0,1,2].sort((a,b)=>s.options[a].depart-s.options[b].depart)
        tap(scene,'down')
        choose(scene,sorted[1])
        if(scene.snapshot().proof[1]===-1) break
        choose(scene,sorted[0])
        if(scene.snapshot().proof[0]===-1) choose(scene,sorted[2])
        const rest=sorted.find(i=>!scene.snapshot().proof.includes(i))
        choose(scene,rest)
        tap(scene)
      }
      if(scene.snapshot().status==='won') wins++
    }
    assert.ok(wins<200,'旧盲选规则仍然通吃')
  }
})

test('班表三联图首帧只改变一行证词，场景、指针与其余绘图指令相同',()=>{
  function record(world,seed) {
    const log=[]
    const ctx=new Proxy({}, {
      get:(o,k)=>(...args)=>{
        log.push([k,...args])
        if(k==='createLinearGradient')return {addColorStop:(...s)=>log.push(['stop',...s])}
      },
      set:(o,k,v)=>{log.push([k,typeof v==='object'?'gradient':v]);return true}
    })
    createScene({world,seed,pattern:'sweep'}).draw(ctx)
    return log.map(row=>JSON.stringify(row))
  }
  for(const world of worlds) {
    const base=record(world,1)
    for(const seed of [2,3]) {
      const next=record(world,seed)
      assert.equal(base.length,next.length)
      const diff=next.filter((r,i)=>r!==base[i])
      assert.equal(diff.length,1)
      assert.equal(JSON.parse(diff[0])[0],'fillText')
    }
  }
})
