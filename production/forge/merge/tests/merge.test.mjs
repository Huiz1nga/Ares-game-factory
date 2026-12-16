import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import * as api from '../index.mjs'
import {makeDriver} from './replay.mjs'
import {makeMissDriver} from './miss.mjs'

const base={engine:'merge',world:'alpine',pattern:'sweep',target:5,seed:137,feel:'flow',difficulty:'normal'}
const patterns=['sweep','switch','pulse']
const worlds=['alpine','ink','dusk','neon']
const play=opt=>api.createScene({...base,...opt})
function steps(g,n=1,input={}){
  for(let i=0;i<n;i++)g.step(1/60,input)
  return g.snapshot()
}
function tap(g,key='action'){
  steps(g,1,{[key]:true})
  return steps(g)
}
function move(g,dest){
  let s=g.snapshot()
  for(let n=0;n<12&&s.cursor!==dest;n++){
    const dx=dest%6-s.x
    s=tap(g,dx?dx>0?'right':'left':dest>s.cursor?'down':'up')
  }
  assert.equal(s.cursor,dest)
  return s
}
function two(g,i,j){
  move(g,i);tap(g);move(g,j)
  return tap(g)
}
function run(g,control=makeDriver(base),stop=()=>false){
  let s=g.snapshot()
  while(s.tick<2500&&s.status==='playing'&&!stop(s)){
    assert.ok(s.productive>0)
    g.step(1/60,control(s,s.tick));s=g.snapshot()
  }
  return s
}
function lines(a){
  const found=new Set()
  for(let i=0;i<a.length;i++)for(const d of [1,6]){
    if(d===1&&i%6>3)continue
    if(a[i]===a[i+d]&&a[i]===a[i+2*d])
      for(let k=0;k<3;k++)found.add(i+k*d)
  }
  return [...found].sort((a,b)=>a-b)
}

test('配置、初始副本、静置提示、按键边沿和可移植模块',()=>{
  const src=readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  assert.deepEqual(Object.keys(api),['createScene'])
  assert.doesNotMatch(src,/\b(import|fetch|window|document|eval|WebSocket|XMLHttpRequest)\b/)
  for(const bad of [{engine:'x'},{target:10},{seed:-2},{seed:.5},{seed:10000},
    {difficulty:'x'},{pattern:'x'},{world:'x'},{feel:'x'}])assert.throws(()=>play(bad),TypeError)
  for(const pattern of patterns){
    const g=play({pattern}),start=g.snapshot(),copy=g.snapshot()
    copy.board.fill(0);copy.selection.push(0);copy.lastPick.push(1)
    assert.deepEqual(g.snapshot(),start)
    assert.equal(start.status,'playing')
    const idle=steps(g,3600)
    assert.equal(idle.score,0);assert.equal(idle.moves,0)
    assert.deepEqual(idle.board,start.board)
    assert.ok(idle.suggested.length>=2)
    assert.equal(idle.cursor,idle.suggested[0])
    const held=steps(g,120,{action:true})
    assert.equal(held.moves,0);assert.deepEqual(held.selection,[idle.cursor])
    g.reset();assert.deepEqual(g.snapshot(),start)
  }
})

test('未凑三枚原样退回，隔格或取消免费，连锁下落按横竖完整消除',()=>{
  const g=play(),a=g.snapshot().board
  assert.deepEqual(lines(a),[])
  const adjacent=a.findIndex((v,i)=>i%6!==5&&a[i+1]===v)
  assert.ok(adjacent>=0)
  const bad=two(g,adjacent,adjacent+1)
  assert.equal(bad.event,'noMatch');assert.equal(bad.moves,0)
  assert.equal(bad.animating,true)
  assert.deepEqual(steps(g,80).board,a)
  assert.equal(two(g,0,29).event,'far')
  assert.equal(two(g,6,6).event,'cancel')
  assert.equal(g.snapshot().moves,0)
  g.reset()
  const hit=run(g,makeDriver(base),s=>s.moves>0)
  const [i,j]=hit.lastPick
  assert.equal(Math.abs(i%6-j%6)+Math.abs(Math.floor(i/6)-Math.floor(j/6)),1)
  const changed=a.slice()
  changed[i]=a[j];changed[j]=a[i]
  assert.deepEqual(lines(changed),hit.waves[0].map(t=>t.index))
  assert.equal(hit.chain,2);assert.equal(hit.earned,2)
  assert.equal(hit.cleared,hit.waves.flat().length)
  assert.deepEqual(lines(hit.board),[])
  const steady=steps(g,180)
  assert.equal(steady.score,hit.score);assert.equal(steady.moves,hit.moves)
  assert.deepEqual(steady.board,hit.board)
})

test('合并目标由第二格决定，反选留下不同邻接，两个二级同果合出固定皇冠',()=>{
  const g=play({pattern:'switch'}),a=steps(g,250)
  const [i,j]=a.suggested
  assert.ok(a.board[i]<=5&&a.board[i]===a.board[j])
  const different=a.board.findIndex((v,k)=>k%6!==5&&a.board[k+1]!==v)
  assert.equal(two(g,different,different+1).event,'different')
  assert.equal(g.snapshot().remaining,a.limit)
  const reverse=two(g,j,i)
  assert.equal(reverse.board[j],0);assert.equal(reverse.board[i],a.board[i]+5)
  g.reset()
  const good=two(g,i,j)
  assert.equal(good.board[i],0);assert.equal(good.board[j],a.board[i]+5)
  assert.equal(good.score,0)
  assert.notDeepEqual(good.board,reverse.board)
  const next=steps(g,280),[from,to]=next.suggested
  assert.equal(next.board[from],next.board[to]);assert.ok(next.board[from]>5)
  const medal=two(g,from,to)
  assert.equal(medal.score,1);assert.equal(medal.board[from],0);assert.equal(medal.board[to],11)
  assert.equal(medal.destination,to)
  steps(g,80);move(g,to);assert.equal(tap(g).event,'fixed')
  assert.equal(g.snapshot().moves,2)
})

test('连线只接受正交同种，沿原路撤回，过短确认不扣步，长链奖励',()=>{
  const cfg={...base,pattern:'pulse',seed:907,difficulty:'hard',target:7}
  const g=play(cfg),s=steps(g,300),[a,b,c]=s.suggested
  move(g,a);tap(g);move(g,b);move(g,c)
  assert.deepEqual(g.snapshot().selection,[a,b,c])
  move(g,b);assert.deepEqual(g.snapshot().selection,[a,b])
  const short=tap(g)
  assert.equal(short.event,'short');assert.equal(short.moves,0)
  assert.deepEqual(short.board,s.board)
  const ix=s.board.findIndex((v,i)=>i%6!==5&&v!==s.board[i+1])
  move(g,ix);tap(g)
  const no=tap(g,'right')
  assert.equal(no.event,'blocked');assert.equal(no.cursor,ix)
  g.reset()
  const bonus=run(g,makeDriver(cfg),s=>s.earned>1)
  assert.equal(bonus.earned,2);assert.ok(bonus.lastPick.length>=5)
  assert.equal(new Set(bonus.lastPick).size,bonus.lastPick.length)
  assert.equal(new Set(bonus.waves[0].map(t=>t.fruit)).size,1)
})

test('非目标操作可能造成补盘，保留未完成请求和既有皇冠',()=>{
  for(const pattern of ['pulse','switch']){
    let count=0
    for(let seed=1;seed<=18&&!count;seed++){
      const g=play({pattern,target:7,seed}),poor=makeMissDriver()
      let s=g.snapshot()
      if(pattern==='switch')s=run(g,makeDriver(base),q=>q.score===1)
      while(s.status==='playing'&&s.tick<1800){
        const old=s
        s=steps(g,1,poor(old))
        if(old.refills<s.refills){
          assert.ok(s.productive>0)
          if(!s.earned)assert.equal(s.wanted,old.wanted)
          for(const [i,v] of old.board.entries())if(v===11)assert.equal(s.board[i],11)
          count++
        }
      }
    }
    assert.ok(count>0)
  }
})

test('三种手感实际改变重发和动画，三种难度改变步数与提示时机，四世界保持同一题',()=>{
  for(const feel of ['snap','flow','weight']){
    const g=play({feel})
    tap(g,'left');const home=steps(g,40,{left:true})
    assert.equal(home.x,0)
    steps(g,1)
    assert.equal(steps(g,home.repeatDelay,{right:true}).x,1)
    assert.equal(steps(g,1,{right:true}).x,2)
    assert.equal(steps(g,home.repeatInterval,{right:true}).x,3)
    assert.equal(home.turnFrames,{snap:6,flow:10,weight:14}[feel])
  }
  for(const pattern of patterns){
    const start=play({pattern}).snapshot()
    for(const world of worlds)assert.deepEqual(play({world,pattern}).snapshot(),start)
    const configs=['easy','normal','hard'].map(difficulty=>play({pattern,difficulty}).snapshot())
    assert.equal(new Set(configs.map(s=>s.limit)).size,3)
    assert.equal(new Set(configs.map(s=>s.helpAfter)).size,3)
    assert.notDeepEqual(start.board,play({pattern,seed:701}).snapshot().board)
  }
})

test('有意错配目标会失败，停在终局，重开后同题重放通关',()=>{
  const controls=[]
  for(const [pattern,seed,target,difficulty] of [['sweep',137,5,'normal'],['switch',222,3,'normal'],['pulse',907,7,'hard']]){
    const cfg={...base,pattern,seed,target,difficulty},g=play(cfg),original=g.snapshot()
    const loss=run(g,makeMissDriver())
    assert.equal(loss.status,'lost');assert.equal(loss.remaining,0)
    assert.deepEqual(steps(g,80,{right:true}),loss)
    g.reset();assert.deepEqual(g.snapshot(),original)
    const end=run(g,makeDriver(cfg))
    assert.equal(end.status,'won');assert.equal(end.score,target)
    assert.deepEqual(steps(g,56,{action:true}),end)
    g.reset();assert.deepEqual(g.snapshot(),original)
    controls.push([pattern,loss.score,'lost',end.score,'won'])
  }
  console.log(controls)
})

test('4 场景 × 3 规则 × 3 手感 × 3 难度 × 3 目标 × 3 种子，公开状态驱动 972 局',()=>{
  let count=0,shortest=Infinity,longest=0
  for(const pattern of patterns)for(const world of worlds)for(const feel of ['snap','flow','weight'])
    for(const difficulty of ['easy','normal','hard'])for(const target of [3,5,7])for(const seed of [1,251,9999]){
      const config={...base,world,pattern,feel,difficulty,target,seed}
      const scene=play(config),start=scene.snapshot()
      const end=run(scene,makeDriver(config))
      assert.equal(end.status,'won',JSON.stringify(config));assert.equal(end.score,target)
      assert.ok(end.moves<=end.limit)
      shortest=Math.min(shortest,end.tick);longest=Math.max(longest,end.tick)
      count++;scene.reset();assert.deepEqual(scene.snapshot(),start)
    }
  assert.equal(count,972)
  console.log({count,shortest,longest})
})
