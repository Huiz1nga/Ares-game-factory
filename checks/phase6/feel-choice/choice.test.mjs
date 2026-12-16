import {test} from 'node:test'
import assert from 'node:assert/strict'
import {engines,tiers,routes,modes,create,cfg} from './scenes.mjs'
import {feelChoices,measureFeel,chooseFeel,compareFeel} from './index.mjs'
import {paired,comparable,boardStep} from '../../../studio/forge/compare.mjs'
import {clockRate} from '../../../studio/forge/runtime.mjs'
import {authorChoice} from '../../../fusion/weave/intent.mjs'

test('25 类只改响应档。相同档位不把原来源改成手选，旧时钟完整保留',()=>{
  for(const e of engines)for(const tempo of [undefined,'steady','quick','relaxed','watch','think','strike']){
    const c=Object.freeze(cfg(e,'flow',{tempo}))
    const menu=feelChoices(c)
    assert.equal(menu.options.filter(o=>o.current).length,1)
    assert.ok(menu.origin.includes('自己设计'))
    assert.equal(chooseFeel(c,'flow'),null)
    const a=chooseFeel(c,'weight')
    assert.deepEqual(a.preview,{...c,feel:'weight'})
    assert.equal(comparable(c,a.preview,2),true)
    const resolved=authorChoice(a.slot,a.key)
    assert.equal(resolved.mode,'custom')
    assert.equal(resolved.feel,'weight')
    assert.equal(resolved.tempo,tempo)
  }
  const c=cfg('drive')
  assert.deepEqual(feelChoices(c),feelChoices({...c,title:'随意字段',id:'arbitrary'}))
  for(const bad of [null,{},cfg('__proto__'),cfg('drive',null),cfg('idle','snap',{tempo:'faster'})])
    assert.equal(feelChoices(bad),null)
  assert.throws(()=>chooseFeel(c,'~snap.quick'))
})
test('手感和节奏分开。静置原速、连贯相同，得分前顿挫也不生效',()=>{
  const a=cfg('idle'),steady={...a,tempo:'steady'},fast={...a,tempo:'quick'},slow={...a,tempo:'think'}
  assert.equal(comparable(a,steady,2),false)
  assert.equal(clockRate(a,false,0),clockRate(steady,false,0))
  assert.equal(clockRate({...a,tempo:'strike'},false,0),1)
  assert.equal(clockRate(fast,false,0),1.12)
  assert.equal(clockRate(slow,false,0),.38)
  const x=cfg('pulse')
  assert.equal(comparable(x,{...x,tempo:'quick'},2),false)
  assert.equal(clockRate({...x,tempo:'think'},false,0),1)
})
test('静置 10 秒及只切换工位不会改变同一配置的生产序列',()=>{
  for(const pattern of routes){
    const report=(feel,keys)=>{
      const s=create(cfg('idle',feel,{pattern}))
      for(let i=0;i<600;i++)s.step(1/60,{right:keys&&i<40})
      const {mined,refined,coins,ore,crystals,score}=s.snapshot()
      assert.ok(mined>0)
      return {mined,refined,coins,ore,crystals,score}
    }
    const idle=report('flow',false)
    for(const f of tiers)for(const act of [true,false])assert.deepEqual(report(f,act),idle)
  }
})
test('音乐 27 个组合，首拍按早按晚的边界内外各测一次，长音到尾松手',()=>{
  for(const pattern of routes)for(const difficulty of modes){
    const beats=[]
    for(const feel of tiers){
      const c=cfg('pulse',feel,{pattern,difficulty})
      const head=create(c).snapshot()
      beats.push([head.next.start,head.next.end,head.bpm])
      const judge=offset=>{
        const sc=create(c),note=head.next
        for(let i=1;i<=note.end+head.lateTicks+2;i++){
          const down=pattern==='sweep'?i>=note.start+offset&&i<note.end:i===note.start+offset
          sc.step(1/60,down?{[note.key]:true}:{})
          const s=sc.snapshot()
          if(s.hits+s.misses>0)return s.hits
        }
      }
      assert.equal(judge(-head.earlyTicks),1)
      assert.equal(judge(-head.earlyTicks-1),0)
      assert.equal(judge(head.lateTicks),1)
      assert.equal(judge(head.lateTicks+1),0)
    }
    assert.deepEqual(beats[0],beats[1]);assert.deepEqual(beats[0],beats[2])
  }
})
test('短按只选格不出手，持续按住才连换，机关一步慢放保留原局面',()=>{
  for(const e of ['tactics','merge','construct','deck','workshop','settle','circuit','collect','idle','deduce']){
    const c=cfg(e),m=measureFeel(c,create)
    const read=tiers.map(feel=>{
      const scene=create({...c,feel})
      for(let i=0;i<48;i++)scene.step(1/60,i===0?{[m.direction]:true}:{})
      const s=scene.snapshot()
      assert.equal(s.score,0)
      return s.cursor??s.selected
    })
    assert.equal(new Set(read).size,1)
    assert.equal(new Set(m.options.map(o=>o.reading.ticks)).size,3)
  }
  const c=cfg('logic','snap')
  const close=boardStep(create,c,{...c,feel:'weight'})
  while(close.step()){}
  assert.equal(close.sameEnd,true)
  assert.ok(close.sides[0].stopped<close.sides[1].stopped)
})
test('确认改向是否还能撤回，等待 3 帧与 7 帧时结果不同',()=>{
  const enter=(feel,delay)=>{
    const g=create(cfg('story',feel))
    for(let i=0;i<22;i++)g.step(1/60,{action:i===0,right:i===delay})
    return g.snapshot().phase
  }
  assert.deepEqual(tiers.map(f=>enter(f,3)),['reply','choice','choice'])
  assert.deepEqual(tiers.map(f=>enter(f,7)),['reply','reply','choice'])
})
test('反例保留，音乐可能同判，机关可能只有时机不同，换台不能朝场外跳',()=>{
  const m=compareFeel(cfg('pulse','snap',{pattern:'switch',difficulty:'hard',seed:9563,target:7}),'weight',create,paired)
  assert.equal(m.first,null)
  const t=compareFeel(cfg('logic','snap',{pattern:'pulse',difficulty:'easy',seed:6945,target:3}),'flow',create,paired)
  assert.ok(t.timingOnly&&t.sameEnd)
  const c=cfg('duel','flow',{pattern:'pulse',seed:8845,world:'ink'})
  const g=create(c)
  g.step(1/60,{right:true})
  assert.equal(g.snapshot().jumps,0)
  const menu=measureFeel(c,create)
  assert.equal(menu.direction,'left')
  assert.deepEqual(menu.options.map(o=>o.reading.ticks),[10,16,22])
})

