import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {createScene as current} from '../index.mjs'
import {createScene as old} from '../replay-v1.mjs'
import {sample,patterns} from './matrix.mjs'
import {burst,cycle,runBatch} from './compare.mjs'

const config={...sample,pattern:'switch'}
const frames=(g,n=1,input={})=>{
  for(let i=0;i<n;i++)g.step(1/60,input)
  return g.snapshot()
}
const press=(g,k,n=18)=>{frames(g,1,{[k]:true});return frames(g,n-1)}
const until=(g,fn)=>{
  for(let n=0;n<=650;n++){
    const s=g.snapshot()
    if(fn(s))return s
    g.step(1/60,{})
  }
  assert.fail('等待公开状态超时')
}

test('封存字节和旧输入都可复核，不覆盖旧图与旧证据',async()=>{
  const data=await readFile(new URL('../replay-v1.mjs',import.meta.url))
  assert.equal(createHash('sha256').update(data).digest('hex'),'83fdf1c19cad3e6b2593bab1a31a66a2f562f1cd00084e2b93ec8168d751c53a')
  const c={...config,seed:1,difficulty:'hard',feel:'weight'}
  assert.equal(burst(old,c,'lar',6,3).dispatches,0)
  assert.equal(burst(old,c,'laa',6,3).dispatches,1)
  const before=cycle(old,c,360),after=cycle(current,c,360)
  assert.equal(before.status,'won');assert.equal(after.status,'lost')
  assert.equal(before.seconds,after.seconds)
  assert.ok(after.history.some(x=>x.kind==='gift'&&x.total===2))
})

test('确认锁岛，切岛不改目的地，同帧到期逐个发，松开再按才能追派',()=>{
  for(const feel of ['snap','flow','weight'])for(const pattern of patterns)for(const spacing of [2,4,6,8,10,12,14,18]){
    const c={...config,feel,pattern,difficulty:'hard'}
    for(const hold of [1,Math.min(spacing-1,3)]){
      const move=burst(current,c,'lar',spacing,hold)
      assert.deepEqual(move.lanes.map(l=>l.assigned),[1,0,0]);assert.equal(move.selected,1)
      const pair=burst(current,c,'laa',spacing,hold)
      assert.deepEqual(pair.lanes.map(l=>l.assigned),[2,0,0])
      const split=burst(current,c,'lara',spacing,hold)
      assert.deepEqual(split.lanes.map(l=>l.assigned),[1,1,0])
      const recall=burst(current,c,'laur',spacing,hold)
      assert.equal(recall.recalls,1);assert.equal(recall.dispatches,1)
      const empty=burst(current,c,'aal',spacing,hold)
      assert.doesNotMatch(empty.control,/召回本岛艇/)
      assert.match(empty.control,/调来/)
    }
  }
})

test('快照是副本，缓冲不预支资源，重置清空未执行指令，派完有明确反馈',()=>{
  const g=current({...config,feel:'weight'}),initial=g.snapshot()
  press(g,'left',2);press(g,'action',2);press(g,'action',2)
  const s=press(g,'action',2)
  assert.equal(s.commands.length,3);assert.equal(s.available,2)
  assert.deepEqual(s.commands.map(x=>x.at),[14,14,14])
  assert.match(s.control,/排队 3/)
  s.commands[0].id=2;s.commands.length=0
  assert.equal(frames(g,5).dispatches,0)
  assert.equal(frames(g).dispatches,1)
  assert.equal(frames(g).dispatches,2)
  const r=frames(g)
  assert.equal(r.lanes[0].assigned,2);assert.equal(r.event,'busy')
  assert.equal(r.pending,'');assert.equal(r.commands.length,0)
  g.reset()
  press(g,'left',2);press(g,'action',2)
  g.reset()
  assert.deepEqual(g.snapshot(),initial)
  assert.equal(frames(g,35).dispatches,0)
})

test('加急从到齐开始，料齐才接单。借调受限但可主动撤艇，完成后两艇返港',()=>{
  for(const feel of ['snap','flow','weight']){
    const c={...config,feel,difficulty:'hard'}
    const setup=()=>{
      const g=current(c)
      for(const k of ['left','action','right','action'])press(g,k)
      until(g,s=>s.stock.every(x=>x===3))
      press(g,'right');press(g,'down')
      const joined=press(g,'down')
      assert.ok(joined.express)
      assert.equal(joined.transferFrom,null)
      const wait=until(g,s=>s.lanes[2].workers===1)
      assert.equal(wait.lanes[2].stage,'rally')
      assert.equal(wait.lanes[2].work,0)
      const pair=until(g,s=>s.lanes[2].workers===2)
      assert.equal(pair.expressRate,2);assert.equal(pair.lanes[2].work,2)
      return g
    }
    const a=setup(),b=setup()
    const handsOff=frames(a,1,{left:true})
    assert.equal(handsOff.transferFrom,null)
    frames(a,14);const blocked=press(a,'down',2)
    assert.equal(blocked.event,'busy');assert.equal(blocked.transfers,2)
    const before=frames(b,17)
    assert.equal(before.lanes[2].work,blocked.lanes[2].work)
    const cancel=frames(b,1,{up:true})
    assert.equal(cancel.recalls,1);assert.equal(cancel.express,false)
    assert.equal(cancel.lanes[2].work,before.lanes[2].work+1)
    const fast=until(a,s=>s.score===1),slow=until(b,s=>s.score===1)
    assert.ok(fast.tick<slow.tick)
    assert.equal(fast.history[0].total,2);assert.equal(slow.history[0].total,1)
    assert.deepEqual(fast.stock,slow.stock);assert.deepEqual(fast.used,[1,1])
    assert.ok(fast.crew.every(p=>p.mode==='return'))
    assert.equal(frames(a,fast.returnFlight).available,2)
    assert.equal(slow.lanes[2].workers,1)
    assert.equal(slow.available,1)
  }
})

test('双果单只占一席，错派暂停保留进度，转去原料岛或召回均能恢复',()=>{
  for(const via of ['down','up']){
    const g=current(config)
    for(const k of ['left','action','right','action'])press(g,k)
    const full=until(g,s=>s.stock.every(x=>x===3))
    assert.equal(full.nextSlots,1)
    press(g,'right');press(g,'down')
    const fresh=until(g,s=>s.score===1)
    assert.equal(fresh.packSlots,1);assert.equal(fresh.expressRate,null)
    assert.deepEqual(fresh.order,[2,1])
    const part=frames(g,21)
    const jam=press(g,'down')
    assert.equal(jam.lanes[2].stage,'crowded')
    assert.match(jam.hint,/冷箱/)
    const after=frames(g,90)
    assert.equal(after.lanes[2].work,part.lanes[2].work)
    assert.deepEqual(after.used,part.used)
    if(via==='down')press(g,'right')
    const fixed=press(g,via)
    assert.equal(fixed.lanes[2].workers,1)
    assert.ok(fixed.lanes[2].work>part.lanes[2].work)
    const delivered=until(g,s=>s.score===2)
    assert.deepEqual(delivered.used,[3,2]);assert.equal(delivered.history[1].total,1)
    assert.equal(delivered.expressRate,3)
  }
})

test('看单快装和一次误派后纠正都可达标，公开轨迹重放一致',()=>{
  for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7])for(const mistake of [false,true]){
    const c={...config,difficulty,target,feel:'weight'}
    const {s,jam,trace}=runBatch(c,mistake)
    assert.equal(jam,mistake);assert.equal(s.status,'won')
    assert.ok(s.history.some(e=>e.total===2)&&s.history.some(e=>e.total===1))
    const replay=current(c),keys=new Map(trace)
    for(let i=0;i<s.tick;i++)replay.step(1/60,keys.has(i)?{[keys.get(i)]:true}:{})
    assert.deepEqual(replay.snapshot(),s)
  }
})
