import assert from 'node:assert/strict'
import {tap,stage,towards,play,outcome} from './stage.mjs'

const positions=[0,1,2]
const only = (items,desc)=>{
  assert.equal(items.length,1,desc+' 应唯一，实际 '+items.length)
  return items[0]
}
const minutes = time=>{
  const [h,m]=time.match(/\d\d:\d\d/)[0].split(':').map(Number)
  assert.ok(h>=0 && h<24 && m<60)
  return 60*h+m
}
const number = text=>Number(text.match(/\d+/)[0])
const without = (predicate,what)=>only(positions.filter(i=>!predicate(i)),what)
const ticket = (a,b)=>{
  const excludedA=without(a,'记录一可排除项')
  const excludedB=without(b,'记录二可排除项')
  const dest=only(positions.filter(i=>a(i)&&b(i)),'交叉满足')
  return [excludedA,excludedB,dest]
}
function checkTime(a,b,cards){
  const offset=a.match(/(快|慢)(\d+)分/)
  assert.ok(offset||a.includes('准确'))
  const dial=minutes(a)
  const actual=dial+(offset?(offset[1]==='快'?-1:1)*Number(offset[2]):0)
  const departures=cards.map(c=>minutes(c[1]))
  const arrivals=cards.map((c,i)=>c[2].includes('到 ')?minutes(c[2]):departures[i]+number(c[2]))
  const board=(t,i)=>t<=departures[i] && departures[i]<=t+5
  const arrive=i=>b.includes('最晚')?arrivals[i]<=minutes(b):arrivals[i]>=minutes(b)
  const answer=ticket(i=>board(actual,i),arrive)
  return {answer,signal:positions.some(i=>board(dial,i)!==board(actual,i)),detail:{actual,departures,arrivals}}
}
function checkMark(a,b,cards){
  const shape=i=>a.includes(cards[i][1][0])!==a.includes('非')
  const stripe=i=>{
    const n=number(cards[i][2])
    if(b.includes('奇数'))return n%2===1
    if(b.includes('偶数'))return n%2===0
    if(b.includes('至少'))return n>=number(b)
    if(b.includes('至多'))return n<=number(b)
    return b.includes(String(n))!==b.includes('非')
  }
  const answer=ticket(shape,stripe)
  return {answer,signal:positions.filter(shape).length===2 && positions.filter(stripe).length===2,
    detail:{shape:positions.filter(shape),stripe:positions.filter(stripe)}}
}
function checkRoute(a,b,cards){
  const backward=a.startsWith('终点')
  assert.equal(backward,b.startsWith('倒查'))
  const begin=only(positions.filter(i=>a.endsWith(cards[i][0])),'起止站')
  const legs=b.match(/山|海/g)
  assert.equal(legs.length,3)
  const walk=reverse=>{
    let at=begin
    return legs.map(line=>{
      const col=line==='山'?2:4
      const dest=only(positions.filter(i=>reverse?cards[i][col]===cards[at][0]:cards[at][col]===cards[i][0]),'有向换乘')
      at=dest
      return dest
    })
  }
  const answer=walk(backward)
  // In forward easy/normal cases no reverse permutation is assumed.
  return {answer,signal:backward && walk(false)[0]!==answer[0],detail:{backward,legs}}
}

// Parse only the on-screen ticket panel. No clue/options object, RNG, expected station or error oracle.
export function decode(view,pattern) {
  const labels=view.labels.filter(x=>!/^\d+$/.test(x))
  const [a,b]=labels
  const width=pattern==='pulse'?5:3
  assert.equal(labels.length,3+3*width,'笔记、任务、三张票')
  const cards=positions.map(i=>labels.slice(3+i*width,3+(i+1)*width))
  assert.equal(new Set(cards.map(c=>c[0])).size,3)
  const solve={sweep:checkTime,switch:checkMark,pulse:checkRoute}[pattern]
  return {...solve(a,b,cards),notes:[a,b],cards}
}
function select(g,i,tape){
  const key=towards(g.view().selected,i)
  if(key)tap(g,key,tape)
}
function submit(g,i,tape){
  select(g,i,tape)
  tap(g,'action',tape)
}
function proofPair(g,item,tape){
  for(const k of [0,1]){
    assert.equal(g.view().phase,k)
    submit(g,item.answer[k],tape)
    const s=g.snapshot()
    assert.equal(s.proof[k],item.answer[k],'证明未记录')
    assert.equal(s.phase,k+1)
  }
}
export function solveCases(config,recover=false) {
  const g=stage(config),tape=[],items=[],health=[]
  const start=g.snapshot()
  for(let n=0;n<config.target;n++){
    const panel=g.view()
    const item=decode(panel,config.pattern)
    items.push(item)
    assert.equal(panel.score,n)
    assert.ok(panel.labels.includes(g.snapshot().prompt))
    if(!n&&recover){
      submit(g,(item.answer[0]+1)%3,tape)
      const after=g.snapshot()
      assert.equal(after.lives,start.lives-1)
      assert.deepEqual(after.proof,[-1,-1])
      assert.ok(after.feedback && g.view().labels.includes(after.feedback))
    }
    proofPair(g,item,tape)
    submit(g,item.answer[2],tape)
    const s=g.snapshot()
    assert.equal(s.score,n+1)
    assert.equal(s.lastDelivery.town,item.cards[item.answer[2]][0])
    health.push(s.lives)
    if(s.status==='won')break
    g.wait(72)
  }
  const end=g.snapshot()
  assert.equal(end.errors,Number(recover))
  if(recover)assert.deepEqual(health.slice(0,3),[start.lives-1,start.lives-1,start.lives])
  return {g,start,end,tape,items,health}
}
export function branch(config) {
  // Pressing up skips directly to the delivery page. A guessed destination still needs both proofs.
  const g=stage(config), item=decode(g.view(),config.pattern)
  tap(g,'up')
  submit(g,item.answer[2])
  const guard=g.snapshot()
  assert.ok(guard.phase===0 && guard.score===0 && guard.errors===0 && guard.feedback,'跳过取证')
  // Undo first proof after recording both. The second proof depends on the first only for transfers.
  g.reset()
  proofPair(g,item)
  tap(g,'down')
  submit(g,item.answer[0])
  const undo=g.snapshot()
  assert.deepEqual(undo.proof,[-1,config.pattern==='pulse'?-1:item.answer[1]])
  // Use the same valid input prefix to reach one remaining heart, then skip exactly one direction.
  g.reset()
  const tape=[]
  proofPair(g,item,tape)
  for(let n=g.snapshot().lives-1;n>0;n--)submit(g,(item.answer[2]+1)%3,tape)
  const brink=g.snapshot()
  assert.equal(brink.lives,1)
  const change=tape.length
  submit(g,item.answer[2],tape)
  assert.ok(['left','right'].includes(tape[change][1]))
  const saved=g.snapshot()
  assert.equal(saved.score,1)
  for(let n=1;n<config.target;n++){
    g.wait(72)
    const next=decode(g.view(),config.pattern)
    proofPair(g,next,tape)
    submit(g,next.answer[2],tape)
  }
  const control=play(stage(config),tape)
  const other=play(stage(config),tape.filter((_,i)=>i!==change))
  return {different:control.status==='won'&&other.status==='lost',removed:tape[change],
    original:outcome(control),omitted:outcome(other),firstCorrection:outcome(saved),
    guard:guard.feedback,undo:undo.proof}
}

