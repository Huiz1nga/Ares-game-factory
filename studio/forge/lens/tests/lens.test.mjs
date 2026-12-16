import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as lens from '../index.mjs'
import {available,actions,patterns,feels,example,run,player} from './player.mjs'
const {makeDemo}=lens
const tape=d=>Array.from({length:d.frames},(_,t)=>d.keys(t))
const variant=(engine,opts={})=>feels.map(feel=>run(example(engine,{...opts,feel})))

test('单一导出，无外部依赖、读盘、计时和引擎调用，未知引擎不作模拟',()=>{
  assert.deepEqual(Object.keys(lens),['makeDemo'])
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/\b(import|eval|fetch|document|window|Date|performance|navigator|createScene|makeDriver|localStorage|setTimeout|random)\b/)
  assert.equal(available.length,21)
  for(const c of [null,undefined,{},{engine:'other'}])assert.equal(makeDemo(c),null)
})

test('全部公开预设三种路线的按键和总时长不随手感、世界、种子或速度更改',()=>{
  for(const e of available)for(const pattern of patterns){
    const cfg=example(e,{pattern}),d=makeDemo(Object.freeze(cfg))
    assert.ok(d.name&&d.guide)
    assert.ok(Number.isInteger(d.frames)&&d.frames>=90&&d.frames<=240)
    const base=tape(d)
    assert.ok(base.some(v=>Object.keys(v).length))
    assert.deepEqual(base.at(-1),{})
    for(const t of [d.frames,d.frames+5,-1,.5,NaN])assert.deepEqual(d.keys(t),{})
    for(const [i,input] of base.entries()){
      for(const [k,v] of Object.entries(input))assert.ok(actions.includes(k)&&v===true)
      assert.ok(!(input.left&&input.right)&&!(input.up&&input.down))
      const changed=d.keys(i);changed.left='changed'
      assert.deepEqual(d.keys(i),input)
    }
    for(const [i,feel]of feels.entries()){
      const other=makeDemo({...cfg,feel,world:['ink','dusk','neon'][i],tempo:['quick','relaxed','think'][i],look:'pixel',seed:127*i+1,target:7})
      assert.equal(other.name,d.name)
      assert.equal(other.guide,d.guide)
      assert.deepEqual(tape(other),base)
    }
  }
})

test('指标不读提示，不修改公开快照，不随先前调用、画风或手感标签改变',()=>{
  for(const e of available){
    const cfg=example(e),p=player(cfg),d=p.demo
    const before=p.scene.snapshot(),a=d.metric(before)
    const s=Object.freeze({...before,hint:'故意替换的提示',feel:'not-a-feel'})
    const after=run(cfg)
    assert.equal(d.metric(after.end),after.metric)
    assert.equal(d.metric(s),a)
    assert.equal(makeDemo({...cfg,feel:'weight'}).metric(s),a)
    assert.deepEqual(p.scene.snapshot(),before)
    const restyled=run({...cfg,look:'pixel'})
    assert.deepEqual(restyled.trace,after.trace)
    for(const str of [a,...after.trace]){
      assert.match(str,/[\u4e00-\u9fff]/)
      assert.doesNotMatch(str,/undefined|NaN|Infinity|frame|hint|tick|\b(?:flow|snap|weight)\b|帧/)
    }
  }
})

test('相同屏幕输入适配原时钟，确认原时钟下 21 个预设的结果差异',()=>{
  for(const e of available){
    const c=example(e),d=makeDemo(c)
    const sessions=feels.map(feel=>player({...c,feel},d))
    const end=[]
    for(let t=0;t<d.frames;t++){
      const key=Object.freeze(d.keys(t))
      sessions.forEach((p,i)=>{end[i]=p.screen(key)})
    }
    assert.equal(new Set(end.map(s=>d.metric(s).split(' · 可早 ')[0])).size,3,e)
    assert.ok(end.every(s=>s.status==='playing'))
    assert.deepEqual(run(c).end,run(c).end)
    for(const [tempo,rate] of [['relaxed',.82],['quick',1.12]]){
      const r=run({...c,tempo},d)
      assert.equal(r.steps,Math.floor(d.frames*(e==='pulse'?1:rate)+1e-8))
    }
  }
})

test('移动取真实位移，切换工位、牌、地块和光标均不消耗操作',()=>{
  for(const e of ['jump','survive','aim','quest'])for(const r of variant(e)){
    const percent=((r.end.x-r.start.x)*100/960).toFixed(1)
    assert.ok(r.metric.includes(percent+'% 画宽'))
    if(e==='jump'||e==='quest'){assert.ok(r.end.grounded);assert.equal(r.end.jumps,1)}
    if(e==='aim')assert.equal(r.end.clicks,0)
  }
  for(const e of ['deck','workshop','idle','collect','circuit','merge','settle','tactics']){
    for(const r of variant(e)){
      assert.equal(r.end.score,r.start.score)
      assert.equal(r.end.serial??r.end.turn,0)
      assert.equal(r.end.money,r.start.money)
      if(r.end.cols)assert.ok(r.metric.includes((1+r.end.cursor%r.end.cols)+' 列'))
      if(e==='deck')assert.equal(r.end.plays,0)
    }
  }
  assert.deepEqual(variant('stealth').map(r=>r.end.steps),[6,5,3])
})

test('改向和音乐判定发生在引擎内，受阻和相同判定均按实显示',()=>{
  const story=variant('story')
  assert.deepEqual(story.map(r=>r.end.phase),['choice','reply','choice'])
  assert.deepEqual(story.map(r=>r.end.revisions),[0,1,1])
  assert.equal(story[2].end.cancelled,true)
  const first=variant('pulse',{pattern:'pulse'})
  assert.deepEqual(first.map(r=>r.end.hits),[1,2,0])
  assert.deepEqual(first.map(r=>r.metric.split(' · ')[0]),['稍早','稍早','抢拍'])
  const wrong=variant('pulse',{pattern:'switch',seed:3})
  assert.ok(wrong.every(r=>r.start.next.key==='right'&&r.end.hits===0))
  assert.deepEqual(wrong.map(r=>r.end.last),['wrong','wrong','early'])
  const hard=variant('pulse',{pattern:'pulse',difficulty:'hard'})
  assert.ok(hard.every(r=>r.end.attempts===1&&r.end.status==='playing'))
  assert.equal(hard[0].end.last,'early')
  assert.equal(hard[2].end.last,'early')
  assert.equal(hard[1].end.hits,1)
  const ice=variant('logic',{pattern:'pulse'})
  for(const r of ice){
    assert.match(r.metric,new RegExp('尝试 '+r.end.presses+' 次'))
    assert.ok(r.metric.endsWith('· '+r.end.turn+' 步'))
  }
  assert.ok(ice.some(r=>r.end.presses>r.end.turn))
})
