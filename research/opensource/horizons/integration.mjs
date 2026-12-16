// 在本地直接调用平台两个目标组件的公开接口。上游资料完全不参与执行。
import assert from 'node:assert/strict'
import {createScene as dispatch} from '../../../production/forge/dispatch/index.mjs'
import {createScene as deduce} from '../../../production/forge/deduce/index.mjs'
import {makeDriver as crew} from '../../../production/forge/dispatch/tests/replay.mjs'
import {makeDriver as clerk} from '../../../production/forge/deduce/tests/replay.mjs'
import {checksFor,transferFor} from './index.mjs'
const report={won:0,ticks:0,exactWindows:0,lateWindows:0,deliveryBalances:0,clockGroups:0,skipBlocked:0,dependencyUndo:0,crowded:0,paired:0,full:0,shortage:0,swapped:0}
const step=(g,k)=>g.step(1/60,k?{[k]:true}:{})
function tap(g,k){step(g,k);step(g)}
function point(g,i) {
  const s=g.snapshot()
  if(s.selected!==i)tap(g,(i-s.selected+3)%3===1?'right':'left')
  for(let j=0;j<80 && g.snapshot().move;j++)step(g)
  assert.equal(g.snapshot().selected,i)
}
function opening(c,late) {
  const game=dispatch(c)
  const {window:w,flight}=game.snapshot()
  point(game,w.id)
  if(w.need===2)tap(game,'action')
  const start=w.due-flight+Number(late)
  assert.ok(game.snapshot().tick<start)
  while(game.snapshot().tick<start)step(game)
  step(game,'action')
  while(game.snapshot().tick<w.due)step(game)
  const s=game.snapshot()
  assert.equal(s.closed.length,1)
  assert.equal(s.closed[0].count,w.need-Number(late))
  assert.equal(s.score,Number(!late))
  assert.equal(s.misses,Number(late))
  if(late)report.lateWindows++
  else report.exactWindows++
}
function cargoChecks(c){
  const game=dispatch(c)
  const s=game.snapshot()
  if(c.pattern==='sweep'){
    const port=s.lanes.find(l=>l.need===1)
    point(game,port.id)
    tap(game,'action')
    for(let i=0;i<s.flight+2;i++)step(game)
    tap(game,'action')
    for(let i=0;i<s.flight;i++)step(game)
    const a=game.snapshot().lanes[port.id]
    assert.equal(a.stage,'crowded')
    assert.ok(a.work>0)
    for(let i=0;i<4;i++)step(game)
    assert.equal(game.snapshot().lanes[port.id].work,a.work)
    tap(game,'up')
    assert.ok(game.snapshot().lanes[port.id].work>a.work)
    report.crowded++
    const other=dispatch(c),pair=s.lanes.find(l=>l.need===2)
    point(other,pair.id)
    tap(other,'action')
    for(let i=0;i<s.flight;i++)step(other)
    assert.equal(other.snapshot().lanes[pair.id].work,0)
    tap(other,'action')
    for(let i=0;i<s.flight;i++)step(other)
    assert.ok(other.snapshot().lanes[pair.id].work>0)
    report.paired++
  }else if(c.pattern==='switch'){
    point(game,0)
    tap(game,'action')
    for(let i=0;i<1600 && game.snapshot().stock[0]!==3;i++)step(game)
    assert.equal(game.snapshot().stock[0],3)
    for(let i=0;i<20;i++)step(game)
    assert.equal(game.snapshot().harvest[0],3)
    report.full++
    point(game,2)
    tap(game,'action')
    for(let i=0;i<s.flight+20;i++)step(game)
    const t=game.snapshot()
    assert.equal(t.lanes[2].work,0)
    assert.deepEqual(t.used,[0,0])
    report.shortage++
  }
}
function delivery(c){
  const g=deduce(c),d=clerk(c)
  for(let i=0;i<40;i++){
    const s=g.snapshot()
    if(s.score) return s
    g.step(1/60,d(s,i))
  }
  throw Error('未能交付')
}
function trial(c){
  const s=delivery(c)
  const g=deduce(c)
  tap(g,'up')
  point(g,s.selected);tap(g,'action')
  assert.equal(g.snapshot().score,0)
  assert.equal(g.snapshot().errors,0)
  assert.deepEqual(g.snapshot().proof,[-1,-1])
  report.skipBlocked++
  for(const i of s.proof){point(g,i);tap(g,'action')}
  tap(g,'down')
  point(g,s.proof[0]);tap(g,'action')
  assert.deepEqual(g.snapshot().proof,[-1,c.pattern==='pulse'?-1:s.proof[1]])
  report.dependencyUndo++
  if(c.pattern!=='pulse'){
    const alt=deduce(c)
    tap(alt,'down')
    for(const i of [s.proof[1],s.proof[0],s.selected]){point(alt,i);tap(alt,'action')}
    assert.equal(alt.snapshot().score,1)
    assert.equal(alt.snapshot().errors,0)
    report.swapped++
  }
  if(c.pattern==='sweep'){
    const a=c.seed-(c.seed-1)%3
    const group=[a,a+1,a+2].map(seed=>delivery({...c,seed}))
    assert.equal(new Set(group.map(v=>v.lastDelivery.town)).size,3)
    assert.deepEqual(group[0].options,group[1].options)
    assert.deepEqual(group[0].options,group[2].options)
    report.clockGroups++
  }
}
for(const world of ['dusk','ink','neon','alpine'])for(const feel of ['snap','flow','weight'])
for(const difficulty of ['easy','normal','hard'])for(const pattern of ['sweep','switch','pulse'])
for(const target of [3,5,7])for(const engine of ['dispatch','deduce']) {
  const c={engine,world,feel,difficulty,pattern,target,seed:1+report.won*1789%9999}
  assert.equal(checksFor(c).length,3)
  assert.equal(transferFor(c).length,3)
  if(engine==='dispatch'&&pattern==='pulse'){opening(c,0);opening(c,1)}
  if(engine==='dispatch' && pattern!=='pulse')cargoChecks(c)
  if(engine==='deduce')trial(c)
  const g=(engine==='dispatch'?dispatch:deduce)(c)
  const driver=(engine==='dispatch'?crew:clerk)(c)
  for(let i=0;i<9000;i++){
    const s=g.snapshot()
    if(s.status!=='playing')break
    g.step(1/60,driver(s,i))
    report.ticks++
    if(engine==='dispatch'&&pattern==='switch'){
      const t=g.snapshot()
      for(let j=0;j<2;j++) {
        assert.equal(t.harvest[j]-t.used[j],t.stock[j])
        assert.ok(t.stock[j]>=0&&t.stock[j]<=3)
      }
      if(t.score!==s.score){
        for(let j=0;j<2;j++)assert.equal(t.used[j]-s.used[j],s.order[j])
        report.deliveryBalances++
      }
    }
  }
  assert.equal(g.snapshot().status,'won',JSON.stringify(c))
  report.won++
}
console.log(JSON.stringify(report,null,2))
