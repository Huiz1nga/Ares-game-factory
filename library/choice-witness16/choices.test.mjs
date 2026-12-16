import test from 'node:test'
import assert from 'node:assert/strict'
import {createScene as story} from '../../production/forge/story/index.mjs'
import {createScene as deduce} from '../../production/forge/deduce/index.mjs'
import {createScene as tactics} from '../../production/forge/tactics/index.mjs'
import {createScene as dispatch} from '../../production/forge/dispatch/index.mjs'
function start(code,seed=5,feel='snap'){
 const [engine, pattern]=code.split('.')
 const game=({story,deduce,tactics,dispatch})[engine]({engine,pattern,seed,target:5,feel,difficulty:'normal',world:'ink'})
 const get=game.snapshot
 const press=k=>game.step(1/60,k?{[k]:true}:{})
 const tap=k=>{press(k);for(let i=1;i<16;i++)press()}
 return {get,press,tap}
}

const matrix=[2,23,190,8347].flatMap(seed=>['snap','flow','weight'].map(feel=>[seed,feel]))
function choose(scene,index){
  assert.equal(scene.get().phase,'choice')
  scene.tap(index?'right':'left')
  scene.tap('action')
  assert.equal(scene.get().phase,'reply')
  scene.tap('action')
}
function run(prefix,settings) {
  const scene=start('story.sweep',...settings)
  for(const i of prefix) choose(scene,i)
  return scene
}
test('story.sweep · 对同一个选择节点改按一次，关系耗尽会终局',t=>{
  for(const settings of matrix){
    // 同一局所有前缀，找第一次一边离开、一边可继续的节点，不预设角色或答案。
    let split
    for(let depth=0;depth<4&&!split;depth++){
      for(let n=0;n<2**depth&&!split;n++){
        const prefix=Array.from({length:depth},(_,i)=>(n>>i)&1)
        const scene=start('story.sweep',...settings)
        for(const i of prefix) if(scene.get().status==='playing')choose(scene,i)
        if(scene.get().status!=='playing')continue
        const arms=[0,1].map(i=>run([...prefix,i],settings))
        const out=arms.find(a=>['fox-left','owl-left'].includes(a.get().ending?.id))
        const keep=arms.find(a=>a.get().status==='playing')
        if(out&&keep)split={out,keep,prefix}
      }
    }
    assert.ok(split,settings.join('/'))
    const {out,keep,prefix}=split
    assert.equal(out.get().status,'lost')
    assert.equal(Math.min(out.get().committed.fox,out.get().committed.owl),0)
    assert.equal(keep.get().score,prefix.length+1)
    const end=out.get()
    out.tap('action')
    assert.deepEqual(out.get(),end)
    if(settings[0]===190&&settings[1]==='snap')t.diagnostic(JSON.stringify({prefix,end:end.ending.id,continue:keep.get().status}))
  }
})

test('story.switch · 同两项可改口，首段选择改变末段判断条件，不增行动',()=>{
  function matching(s){
    const c=s.clue
    return s.options.findIndex(o=>((c.pairs.find(p=>p.object===o.object).mark===c.mark)!==c.negative)!==c.reversed)
  }
  for(const settings of matrix){
    const revise=start('story.switch',...settings), initial=revise.get()
    const wrong=1-matching(initial)
    revise.tap(wrong?'right':'left')
    revise.tap('action')
    assert.equal(revise.get().verdict,false)
    revise.tap('left')
    revise.tap('action')
    assert.equal(revise.get().revisions,initial.revisions-1)
    assert.deepEqual(revise.get().options,initial.options)
    assert.deepEqual(revise.get().clue,initial.clue)
    const [a,b]=[0,1].map(first=>{
      const s=start('story.switch',...settings)
      choose(s,first)
      for(let k=1;k<4;k++)choose(s,matching(s.get()))
      return s.get()
    })
    assert.deepEqual(a.options,b.options)
    assert.notEqual(a.clue.mark,b.clue.mark)
    assert.notEqual(matching(a),matching(b))
  }
})

test('story.pulse · 先换什么决定同样下一笔是否透支，选项仍可按',()=>{
  for(const settings of matrix){
    // 第三章有一笔整批交换。先查看两条路径的价格，不读取场景内部状态。
    const reference=start('story.pulse',...settings)
    choose(reference,0);choose(reference,0)
    const bulk=reference.get().options.findIndex(o=>Math.min(o.delta.oil,o.delta.rope)===-4)
    assert.notEqual(bulk,-1)
    const arms=[bulk,1-bulk].map(first=>{
      const s=start('story.pulse',...settings)
      choose(s,first);choose(s,1-bulk)
      const {options,committed}=s.get()
      choose(s,bulk)
      return {options,committed,status:s.get().status}
    })
    assert.deepEqual(arms[0].options.map(o=>o.label),arms[1].options.map(o=>o.label))
    assert.notDeepEqual(arms[0].committed,arms[1].committed)
    assert.ok(arms[0].options[bulk].warning)
    assert.equal(arms[1].options[bulk].warning,'')
    assert.deepEqual(arms.map(a=>a.status),['lost','playing'])
  }
})

test('deduce.switch · 资料开局已给，未核对时不能交卷，划错扣机会',()=>{
  for(const settings of matrix){
    const {tap,get}=start('deduce.switch',...settings)
    const {clue:c,options,notes,lives}=get()
    assert.equal(notes.length,2)
    const markBad=o=>c.marks.includes(o.mark)===(c.shapeRule==='except')
    const stripeBad=({stripes:n})=>({odd:n%2===0,even:n%2!==0,min:n<c.stripes,max:n>c.stripes,except:n===c.stripes,either:!c.pair?.includes(n)})[c.stripeRule]
    const confirm=i=>{
      assert.ok(i>=0)
      if(i!==get().selected)tap((get().selected+1)%3===i?'right':'left')
      assert.equal(get().selected,i)
      tap('action')
    }
    tap('up');assert.equal(get().phase,2)
    tap('action');assert.equal(get().phase,0)
    assert.equal(get().score,0)
    const correct=options.findIndex(o=>!markBad(o)&&!stripeBad(o))
    confirm(correct)
    assert.equal(get().lives,lives-1)
    confirm(options.findIndex(markBad))
    confirm(options.findIndex(stripeBad))
    assert.equal(get().phase,2)
    assert.deepEqual(get().notes,notes)
    confirm(correct)
    assert.equal(get().score,1)
  }
})

test('tactics.switch · 预读落点拦截与原地等待均过一回合',()=>{
  for(const settings of matrix){
    for(const move of [false,true]){
      const {get,tap}=start('tactics.switch',...settings)
      const {foes,legal,cursor,cols}=get(), next=foes[0].next[0]
      assert.ok(legal.includes(next))
      const dx=next%cols-cursor%cols,dy=Math.floor(next/cols)-Math.floor(cursor/cols)
      if(move){
        for(let i=0;i<Math.abs(dx);i++)tap(dx<0?'left':'right')
        for(let i=0;i<Math.abs(dy);i++)tap(dy<0?'up':'down')
      }
      tap('action')
      assert.equal(get().turn,1)
      assert.equal(get().unit,move?next:cursor)
      assert.equal(get().score,Number(move))
    }
  }
})

test('dispatch.sweep · 相同首个时限，合派能交重件，分派会错过重件',()=>{
  for(const settings of matrix){
    for(const pair of [true,false]){
      const {tap,get,press}=start('dispatch.sweep',...settings)
      const lane=get().lanes.find(l=>l.need===2)
      if(get().selected!==lane.id)tap(lane.id===0?'left':'right')
      tap('action')
      tap(pair?null:'right')
      tap('action')
      assert.equal(get().available,0)
      assert.equal(get().lanes[lane.id].assigned,pair?2:1)
      for(let tick=get().tick;tick<=lane.due;tick++)press()
      assert.equal(get().misses,Number(!pair))
      if(pair)assert.equal(get().score,1)
    }
  }
})
