import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {createScene} from '../index.mjs'
import {makeDriver} from './replay.mjs'

const base=Object.freeze({engine:'circuit',seed:137,world:'alpine',feel:'flow',pattern:'sweep',difficulty:'normal',target:5})
const patterns=['sweep','switch','pulse']
const worlds=['alpine','neon','dusk','ink']
const feels=['snap','flow','weight']
const levels=['easy','normal','hard']
const game=patch=>createScene({...base,...patch})
const dt=1/60
function steps(g,keys={},n=1){
  for(let i=0;i<n;i++)g.step(dt,keys)
  return g.snapshot()
}
function tap(g,key){
  steps(g,{[key]:true})
  return steps(g)
}
const rotate=mask=>((mask<<1)&15)+(mask>>3)
function replay(g,log){
  // No level key is passed to this driver. Do not grant a pristine start.
  const input=makeDriver({engine:'circuit'})
  let s=g.snapshot(),n=0
  while(s.status==='playing'&&n++<1300){
    const cmd=input(s,n)
    const after=steps(g,cmd)
    if(s.moves!==after.moves){
      assert.ok(cmd.action)
      assert.equal(after.moves,s.moves+1)
      assert.equal(s.remaining,after.remaining+1)
      assert.equal(after.tiles.filter(t=>t.goal&&t.goal===t.power).length,after.score)
      if(log)log.push(after)
    }else assert.equal(after.score,s.score)
    s=after
  }
  assert.equal(s.status,'won')
  assert.equal(s.score,s.target)
  assert.ok(s.remaining>=0)
  return s
}

test('模块、参数、深拷贝、起始静止，方向键不耗步，长按动作只旋转一次',()=>{
  const source=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.equal(source.match(/export /g).length,1)
  assert.doesNotMatch(source,/\b(import|eval|fetch|window|document|XMLHttpRequest|WebSocket|Math\.random|setTimeout|Date)\b/)
  for(const patch of [{engine:'other'},{world:'other'},{difficulty:'other'},{feel:'other'},
    {pattern:'other'},{target:4},{seed:0},{seed:1.2},{seed:10000}])assert.throws(()=>game(patch),TypeError)
  const g=game(),a=g.snapshot()
  assert.deepEqual(Object.keys(g).sort(),['draw','reset','snapshot','step'])
  for(const bad of [0,-1,NaN,Infinity])g.step(bad,{action:true})
  g.snapshot().tiles[0].ports=12345
  assert.deepEqual(g.snapshot(),a)
  const idle=steps(g,{},300)
  assert.equal(idle.score,0)
  assert.equal(idle.remaining,a.limit)
  assert.equal(steps(g,{left:true,right:true},31).cursor,a.cursor)
  const moved=tap(g,'left')
  assert.equal(moved.tiles[moved.cursor].source,1)
  const locked=tap(g,'action')
  assert.equal(locked.moves,0)
  assert.equal(locked.event,'fixed')
  tap(g,'right')
  const turn=steps(g,{action:true},600)
  assert.equal(turn.moves,1)
  assert.equal(turn.tiles[a.cursor].ports,rotate(a.tiles[a.cursor].ports))
  assert.equal(turn.remaining,a.limit-1)
  g.reset();assert.deepEqual(g.snapshot(),a)
})

test('三种手感对同一长按的第一次重发和后续切换有不同帧界',()=>{
  for(const [feel,delay,interval] of [['snap',11,4],['flow',18,7],['weight',25,11]]){
    const g=game({feel,target:7})
    assert.equal(steps(g,{right:true},delay).x,2)
    assert.equal(steps(g,{right:true}).x,3)
    assert.equal(steps(g,{right:true},interval-1).x,3)
    assert.equal(steps(g,{right:true}).x,4)
    assert.equal(steps(g,{left:true}).x,3)
    assert.equal(g.snapshot().moves,0)
    assert.equal(g.snapshot().score,0)
  }
})

test('折返齿轮联动反转，改选另一枚可逆转，接通后的星灯可以再熄灭',()=>{
  const g=game({pattern:'switch'}),initial=g.snapshot()
  const i=initial.cursor,j=initial.tiles[i].partner
  assert.equal(initial.tiles[j].partner,i)
  assert.equal(Math.abs(i-j),initial.cols)
  const after=tap(g,'action')
  assert.equal(after.tiles[i].ports,rotate(initial.tiles[i].ports))
  assert.equal(rotate(after.tiles[j].ports),initial.tiles[j].ports)
  assert.deepEqual(after.tiles.map(t=>t.ports).filter((n,k)=>n!==initial.tiles[k].ports).length,2)
  assert.ok(after.score>0)
  tap(g,j>i?'down':'up')
  const back=tap(g,'action')
  assert.deepEqual(back.tiles,initial.tiles)
  assert.equal(back.score,0)
  assert.equal(back.peak,after.score)
  assert.equal(back.event,'dimmed')
  assert.equal(back.moves,2)
})

test('双路整列下移，首尾循环，错色和混光不冒充点亮，胜利需要同帧齐亮',()=>{
  const g=game({pattern:'pulse',difficulty:'hard'}),a=g.snapshot()
  const b=tap(g,'action')
  for(let i=0;i<a.tiles.length;i++){
    const from=i%a.cols===a.x?(i-a.cols+a.tiles.length)%a.tiles.length:i
    for(const key of ['ports','source','goal'])assert.equal(b.tiles[i][key],a.tiles[from][key])
  }
  tap(g,'action')
  assert.deepEqual(tap(g,'action').tiles,a.tiles)
  g.reset()
  const history=[]
  const won=replay(g,history)
  assert.ok(history.some(s=>s.event==='dimmed'))
  assert.ok(won.tiles.some(t=>t.goal===1&&t.lit))
  assert.ok(won.tiles.some(t=>t.goal===2&&t.lit))
  const other=game({pattern:'pulse',target:7})
  let count=0
  for(let i=0;i<7;i++){
    const s=tap(other,'action')
    for(const t of s.tiles){
      if(t.goal&&t.power&&t.power!==t.goal){assert.equal(t.lit,false);count++}
    }
    if(i===1||i===3)tap(other,'right')
  }
  if(!count){
    for(let seed=1;seed<=48&&!count;seed++){
      const g=game({pattern:'pulse',target:7,seed})
      for(let i=0;i<3;i++){
        const s=tap(g,'action')
        for(const t of s.tiles)if(t.goal&&t.power&&t.goal!==t.power){
          assert.equal(t.lit,false);count++
        }
      }
    }
  }
  assert.ok(count>0)
})

test('最后一步先判解锁，反复误转会失败，终局静止，重开可再赢',()=>{
  const last=game()
  for(let k=0;k<4;k++)tap(last,'action')
  const win=replay(last)
  assert.equal(win.remaining,0)
  assert.equal(win.animating,false)
  assert.deepEqual(steps(last,{left:true,action:true},120),win)
  for(const pattern of patterns){
    const g=game({pattern}),initial=g.snapshot()
    for(let k=0;k<initial.limit;k++)tap(g,'action')
    const fail=g.snapshot()
    assert.equal(fail.status,'lost')
    assert.equal(fail.remaining,0)
    assert.deepEqual(steps(g,{action:true},300),fail)
    g.reset();assert.deepEqual(g.snapshot(),initial)
    replay(g)
  }
})

test('难度改变打乱程度和剩余机会，目标在板上逐格可见，画面切换保持同一道题',()=>{
  for(const pattern of patterns){
    const before=game({pattern}).snapshot()
    for(const world of worlds)assert.deepEqual(game({world,pattern}).snapshot(),before)
    for(const target of [3,5,7]){
      const s=game({pattern,target}).snapshot()
      assert.equal(s.tiles.filter(t=>t.goal).length,target)
    }
    assert.notDeepEqual(before.tiles,game({pattern,seed:9345}).snapshot().tiles)
    const samples=levels.map(difficulty=>replay(game({pattern,difficulty})))
    assert.deepEqual(samples.map(s=>s.remaining),[8,4,1])
    assert.ok(samples[0].moves<samples[1].moves&&samples[1].moves<samples[2].moves)
  }
})

test('公开状态驱动，三款机制 × 四世界 × 三手感 × 三难度 × 三目标 × 三种子共 972 局',()=>{
  let count=0,min=Infinity,max=0
  for(const pattern of patterns)for(const world of worlds)for(const feel of feels)
  for(const difficulty of levels)for(const target of [3,5,7])for(const seed of [1,251,9999]){
    const g=game({world,pattern,feel,difficulty,target,seed}),init=g.snapshot()
    assert.equal(init.score,0)
    assert.equal(init.tiles.length,init.rows*init.cols)
    const s=replay(g)
    max=Math.max(max,s.tick);min=Math.min(min,s.tick)
    g.reset();assert.deepEqual(g.snapshot(),init)
    count++
  }
  assert.equal(count,972)
  console.log({count,min,max})
})
