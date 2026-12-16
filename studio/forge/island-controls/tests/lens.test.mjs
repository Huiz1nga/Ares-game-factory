import assert from 'node:assert/strict'
import {test} from 'node:test'
import {clip,tempos,feels} from './lens.mjs'
import {modes} from './play.mjs'
import {explainFeel,makeDemo} from '../index.mjs'

test('6 模式 × 4 世界 × 7 时钟 × 3 手感，输入相同，无自动操作，远征滑行与总程分开',()=>{
  let runs=0
  for(const c of modes)for(const world of ['neon','dusk','alpine','ink'])for(const tempo of tempos){
    const ref=makeDemo({...c,world,tempo,feel:'snap'})
    const group=feels.map(feel=>{
      const config={...c,world,tempo,feel}
      const {label,how,limit}=explainFeel(config)
      assert.ok(label&&how&&limit)
      const own=makeDemo(config)
      assert.equal(own.frames,ref.frames)
      for(let i=0;i<ref.frames;i++)assert.deepEqual(ref.keys(i),own.keys(i))
      runs++
      return clip(config,ref)
    })
    const [a,b,d]=group
    if(c.engine==='construct'){
      assert.ok(a.column>b.column&&b.column>d.column)
      if(tempo==='relaxed'){
        assert.equal(d.delay,null)
        assert.match(explainFeel({...c,world,tempo,feel:'weight'}).how,/没到连移/)
      }
    }else{
      assert.ok(a.total>b.total&&b.total>d.total)
      assert.ok(a.glide<b.glide&&b.glide<d.glide)
      assert.ok(group.every(x=>x.shown.includes(String(x.total))))
    }
    assert.equal(new Set(group.map(v=>v.shown)).size,3)
  }
  assert.equal(runs,504)
})
test('手感或时钟未知时不捏造演示说明',()=>{
  for(const c of modes){
    assert.equal(explainFeel({...c,tempo:'invalid'}),null)
    assert.equal(explainFeel({...c,feel:null}),null)
  }
})
