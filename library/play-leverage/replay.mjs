// 内部演练。只调用公开场景输入和快照，完全不用原作文件。
import assert from 'node:assert/strict'
import {createScene as story} from '../../production/forge/story/index.mjs'
import {createScene as settle} from '../../production/forge/settle/index.mjs'
import {createScene as deck} from '../../production/forge/deck/index.mjs'

const factories={'story.sweep':story,'settle.sweep':settle,'deck.switch':deck}
function run(key,config,choose){
  const [engine,pattern]=key.split('.')
  const scene=factories[key]({...config,engine,pattern})
  const read=()=>scene.snapshot(), initial=read(), keys=[]
  function tap(k){
    // 每拍 20 帧。按下 1 帧，随后松开 19 帧，wait 则全部松开。
    keys.push(k)
    step(k)
  }
  function step(k){
    for(let i=0;i<20;i++)scene.step(1/60,i||k==='wait'?{}:{[k]:true})
  }
  const outcome=choose(read,tap)
  const end=read()
  scene.reset()
  assert.deepEqual(read(),initial)
  for(const k of keys)step(k)
  assert.deepEqual(read(),end)
  return {keys,...outcome}
}
function letter(first){
  return (read,tap)=>{
    let opening
    for(const actor of [first,0,1]){
      const s=read()
      if(s.status!=='playing')break
      tap(s.options[0].actor===actor?'left':'right')
      tap('action')
      assert.equal(read().phase,'reply')
      tap('action')
      opening??={who:read().memory.actor,hearts:[read().committed.fox,read().committed.owl],oil:read().committed.oil}
    }
    const s=read()
    return {opening,ending:s.ending?.id,actors:s.history.map(h=>h.actor)}
  }
}
function town(dir){
  return (read,tap)=>{
    const park=dir==='park'
    tap('action');tap(park?'up':'wait');tap('action')
    tap(dir==='mirror'?'left':'right')
    tap(dir==='far'?'right':'wait')
    tap('action');tap(park?'up':'down')
    const preview=read().preview
    tap('action')
    const s=read()
    assert.equal(s.tiles[7],park?'park':'water')
    assert.equal(s.tiles[s.cursor],'home')
    assert.equal(s.population,preview.people)
    return {service:s.tiles[7],home:s.cursor,budget:s.money,water:s.cells[s.cursor].water,people:s.population}
  }
}
function draft(kind,swap=false,follow){
  return (read,tap)=>{
    const select=i=>{
      assert.ok(i>=0)
      const j=read().selected
      tap(i===j?'wait':i===(j+1)%3?'right':'left')
    }
    for(let n=0;n<20&&read().phase==='play';n++){
      const s=read()
      const value=c=>c.playable?c.preview.light*10+c.preview.gain:-1
      const values=s.hand.map(value)
      select(values.indexOf(Math.max(...values)))
      tap('action')
    }
    const before=read()
    assert.equal(before.phase,'draft')
    select(before.offers.findIndex(c=>c.kind===kind))
    tap(swap?'up':'down')
    tap('action')
    const built=read()
    assert.equal(built.hand[built.selected].kind,kind)
    tap('action')
    const s=read()
    const result={draftAt:2*before.plays,event:built.event,size:built.deckSize,kind,energyBefore:built.energy,
      energy:s.energy,light:s.generated-built.generated,recycled:s.last.recycle,
      phase:s.phase,next:s.phase!=='play'||s.status!=='playing'?[]:s.hand.filter(c=>c.playable&&before.hand.some(h=>h.id===c.id))
        .map(c=>({id:c.id,light:c.preview.light,recycle:c.preview.recycle}))}
    if(follow){
      select(s.hand.findIndex(c=>c.id===follow))
      tap('action')
      const after=read()
      assert.equal(after.last.id,follow)
      result.follow={id:follow,light:after.generated-s.generated,recycled:after.last.recycle}
    }
    return result
  }
}
export function compare(key,settings={}){
  const config={world:'ink',seed:83,feel:'snap',difficulty:'normal',...settings,target:3}
  const plans={
    'story.sweep':[letter(0),letter(1)],
    'settle.sweep':[town('near'),town('far'),town('mirror'),town('park')],
    'deck.switch':[draft(6),draft(8),draft(6,true)]
  }[key]
  const paths=plans.map(plan=>run(key,config,plan))
  if(key==='deck.switch'){
    // 两局都留下的同一张旧牌，固定取编号较大者，不按有无收益筛选。
    const [a,b]=paths
    const id=Math.max(0,...a.next.filter(x=>b.next.some(y=>y.id===x.id)).map(x=>x.id))
    if(id)for(const i of [0,1])paths[i]=run(key,config,draft(paths[i].kind,false,id))
  }
  return paths
}
