import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as logic from '../index.mjs'
import {makeDriver,route} from './replay.mjs'
import {run,matrix,example,patterns,sample} from './audit.mjs'

const {createScene}=logic,dt=1/60
function frames(g,input,n=1){
  for(let i=0;i<n;i++)g.step(dt,input)
  return g.snapshot()
}
function press(g,...keys){
  for(const key of keys){frames(g,{[key]:true});frames(g,{})}
  return g.snapshot()
}
function position(s){
  const {turn,remaining,score,lit,current,closed,player,boxes,facing,minimumRemaining}=s
  return {turn,remaining,score,lit,current,closed,player,boxes,facing,minimumRemaining}
}
function replay(cfg,events){
  const g=createScene(cfg)
  for(const [count,input] of events.keys)frames(g,input,count)
  return g
}
test('模块仅导出 createScene，创建即可取首帧，不变更输入，不泄露可写棋盘',async()=>{
  const src=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  assert.deepEqual(Object.keys(logic),['createScene'])
  assert.doesNotMatch(src,/\b(import|eval|fetch|XMLHttpRequest|WebSocket|Function)\b/)
  for(const pattern of patterns){
    const cfg=Object.freeze(example(pattern)),g=createScene(cfg)
    const s=g.snapshot(),copy=structuredClone(s)
    assert.equal(s.status,'playing');assert.equal(s.tick,0)
    assert.equal(s.score,0);assert.ok(s.hint.length>4)
    assert.equal(s.goals.length,cfg.target)
    for(const k of ['boxes','goals','lit','gates','walls'])s[k].push(900)
    s.previews[0].to=-88
    assert.deepEqual(g.snapshot(),copy)
    assert.deepEqual(frames(g,{left:true,right:true,up:true,down:true}).player,copy.player)
    assert.notDeepEqual(createScene({...cfg,seed:87}).snapshot().goals,copy.goals)
    assert.deepEqual(createScene({...cfg,world:'ink'}).snapshot(),copy)
  }
  for(const bad of [{target:4},{target:'5'},{seed:0},{seed:2.5},{seed:10000},{world:'alien'},{feel:'zip'},
    {engine:'collect'},{pattern:'maze'},{difficulty:true}])assert.throws(()=>createScene({...sample,...bad}),TypeError)
})
test('4 场景 × 3 玩法 × 3 手感 × 3 难度 × 3 目标数 × 3 种子通过',()=>{
  for(const row of Object.values(matrix().rows)){
    assert.equal(row.plays,324)
    assert.equal(row.won,row.plays)
    assert.ok(row.longest5<60)
  }
})
for(const pattern of patterns){
  const cfg=example(pattern)
  test(pattern+' · 改变第一步也能赢，绕路会输，胜负冻结，重开完全一致',()=>{
    const standard=run(cfg),other=run(cfg,'alternate'),loss=run(cfg,'detour')
    assert.notEqual(standard.events[0].key,other.events[0].key)
    assert.notEqual(other.events[1].to,other.events[0].from)
    for(const event of [standard,other,loss]){
      const g=replay(cfg,event),s=g.snapshot(),ok=event!==loss
      assert.equal(s.status,ok?'won':'lost')
      assert.equal(s.score,ok?cfg.target:0)
      assert.equal(s.remaining,s.budget-s.turn)
      assert.equal(s.lit.length,s.score)
      assert.equal(new Set(s.lit).size,s.score)
      assert.equal(event.events.filter(m=>m.activated!=null).length,s.score)
      if(!ok)assert.equal(s.remaining,0)
      assert.deepEqual(frames(g,{left:true,action:true},65),s)
      g.reset()
      assert.deepEqual(g.snapshot(),createScene(cfg).snapshot())
    }
  })
  test(pattern+' · 静置、只按撤销均无收益，撤回点灯恢复箱子、踏板、桥和步数，长按还原棋盘',()=>{
    for(const mode of ['hold','idle']){
      const r=run(cfg,mode)
      assert.equal(r.tick,3600);assert.equal(r.turn,0);assert.equal(r.score,0)
    }
    const g=createScene(cfg),first=g.snapshot(),path=route(first)
    let before=first,hit=null,key
    for(key of path){
      before=g.snapshot()
      hit=press(g,key)
      if(hit.score)break
    }
    assert.equal(hit.score,1)
    assert.equal(hit.last.type,'light')
    if(pattern==='sweep')assert.equal(hit.boxes.length,first.boxes.length-1)
    if(pattern==='switch')assert.notEqual(hit.closed,first.closed)
    const restored=press(g,'action')
    assert.deepEqual(position(restored),position(before))
    assert.equal(restored.rewinds,1)
    assert.deepEqual(position(press(g,key)),position(hit))
    const held=frames(g,{action:true},48)
    assert.equal(held.last.type,'reset')
    assert.deepEqual(position(held),position(first))
    assert.deepEqual(position(frames(g,{action:true},30)),position(first))
  })
  test(pattern+' · 难度实际改变障碍和额外步数，手感实际改变重发与位移动画',()=>{
    const plans=['easy','normal','hard'].map(difficulty=>createScene({...cfg,difficulty}).snapshot())
    const counts=plans.map(s=>s.walls.length)
    assert.ok(counts[0]<counts[1]&&counts[1]<counts[2])
    const extra=plans.map(s=>s.budget-route(s).length)
    assert.ok(extra[0]>extra[1]&&extra[1]>extra[2])
    const key=route(createScene(cfg).snapshot())[0],timing=[]
    for(const feel of ['snap','flow','weight']){
      const g=createScene({...cfg,feel}),one=frames(g,{[key]:true})
      assert.equal(one.presses,1)
      const old=frames(g,{[key]:true},one.repeatDelay-1)
      assert.equal(old.presses,1)
      const next=frames(g,{[key]:true})
      assert.equal(next.presses,2)
      timing.push([next.tick,one.motionFrames])
    }
    for(const i of [0,1])assert.ok(timing[0][i]<timing[1][i]&&timing[1][i]<timing[2][i])
  })
}
test('推箱 · 推一步后空间发生变化，不到灯座不计分，会造成无解配对的推法直接拦下',()=>{
  const g=createScene(example('sweep'))
  const before=press(g,'right'),next=press(g,'up')
  assert.equal(next.last.type,'push');assert.equal(next.score,0)
  assert.ok(before.boxes.includes(next.player))
  assert.ok(!next.boxes.includes(next.player)&&next.boxes.includes(next.last.pushed))
  assert.deepEqual(position(press(g,'action')),position(before))
  g.reset()
  const stand=press(g,'up'),blocked=press(g,'left')
  assert.equal(blocked.last.type,'corner');assert.equal(blocked.turn,stand.turn)
  assert.equal(blocked.player,stand.player)
  assert.deepEqual(stand.boxes,blocked.boxes);assert.match(blocked.hint,/卡死/)
})
test('踏板 · 错序和关闭的桥拒绝进入，每次成功后换桥，序号和格号一致',()=>{
  const g=createScene(example('switch')),start=g.snapshot()
  const locked=press(g,'left','down','down')
  assert.equal(locked.turn,2);assert.equal(locked.last.type,'order')
  g.reset()
  const shut=press(g,'down','down','right')
  assert.equal(shut.turn,2);assert.equal(shut.last.type,'gate')
  g.reset()
  let n=0
  for(const k of route(start)){
    const s=press(g,k)
    if(s.last.type==='light'){
      assert.equal(s.player,start.goals[n]);n++
      assert.equal(s.closed,start.gates[n%2])
    }
  }
  assert.equal(n,5)
})
test('滑道 · 预告停格与实际一致，横跨目标不触发，绕路后会提示回退',()=>{
  let crossed=false
  for(let seed=1;seed<=128&&!crossed;seed++){
    const g=createScene({...example('pulse'),seed}),s=g.snapshot()
    for(const m of s.previews){
      const a=m.from,b=m.to,v=s.current
      if(m.block||v<=Math.min(a,b)||v>=Math.max(a,b))continue
      if(a%s.cols===b%s.cols?v%s.cols!==a%s.cols:Math.floor(v/s.cols)!==Math.floor(a/s.cols))continue
      const end=press(g,m.key)
      assert.equal(end.player,m.to);assert.equal(end.turn,1)
      assert.ok(end.last.tiles>=2);assert.equal(end.score,0);crossed=true
      break
    }
  }
  assert.ok(crossed)
  const g=createScene(example('pulse'))
  const s=press(g,'left','right','left','right','left','right','left','right')
  assert.ok(s.minimumRemaining>s.remaining||s.minimumRemaining===-1)
  assert.match(s.hint,/撤销/)
})
test('方向输入回放器可复用，重开后不沿用旧路线',()=>{
  for(const pattern of patterns){
    const cfg=example(pattern),g=createScene(cfg),driver=makeDriver(cfg)
    for(let i=0;i<2;i++){
      g.reset()
      for(let t=0;t<2000&&g.snapshot().status==='playing';t++)frames(g,driver(g.snapshot(),t))
      assert.equal(g.snapshot().status,'won')
    }
  }
})

test('相邻余箱 · 单箱与灯座可配对，但后续无可行站位时提前阻止',()=>{
  const g=createScene({...example('sweep'),seed:11,difficulty:'hard'})
  const directions={l:'left',r:'right',u:'up',d:'down'}
  const before=press(g,...[...'ldllluuullrrrrddr'].map(k=>directions[k]))
  assert.deepEqual(before.boxes,[16,24])
  assert.equal(before.remaining,12)
  const move=before.previews.find(m=>m.key==='up')
  assert.equal(move.pushTo,15);assert.equal(move.block,'trapped')
  const after=press(g,'up')
  assert.equal(after.last.type,'trapped')
  assert.equal(after.player,before.player)
  assert.equal(after.remaining,before.remaining)
  assert.deepEqual(after.boxes,before.boxes)
  assert.equal(press(g,'action').turn,before.turn-1)
})

