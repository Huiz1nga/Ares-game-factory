// 只调用共用引擎的 input、tick 和 snapshot，不写 state，不调用内置解法。
import assert from 'node:assert/strict'
import {createGame} from '../rules.mjs'
import {digest,demand} from './input.mjs'
import {checkRuntime} from './decision.mjs'

const directions=[['up',0,-1],['right',1,0],['down',0,1],['left',-1,0]]

function walkPath(start) {
  // 状态为当前位置与未拾取集合。裂石不可通行，第一条完整路径即最短胜路。
  const bits=(1<<start.crystals.length)-1
  const queue=[[start.cell,bits,[]]],visited=new Set([bits*25+start.cell])
  for(const [cell,left,route] of queue) {
    if(left===0) return route
    if(route.length>=start.steps) continue
    for(const [name,dx,dy] of directions) {
      const x=cell%5+dx,y=Math.floor(cell/5)+dy
      const next=y*5+x
      if(x<0 || x>=5 || y<0 || y>=5 || start.cracks.includes(next)) continue
      const item=start.crystals.indexOf(next)
      const remaining=item<0?left:left&~(1<<item)
      const key=remaining*25+next
      if(visited.has(key)) continue
      visited.add(key)
      queue.push([next,remaining,[...route,name]])
    }
  }
  throw new Error('当前方格在步数内没有完整收集路径')
}

function run(config) {
  checkRuntime(config)
  const game=createGame(config)
  const read=()=>game.snapshot()
  const initial=read()
  assert.equal(initial.status,'playing')
  assert.equal(initial.engine,config.engine)
  assert.deepEqual(initial.params,config.params)
  assert.equal(initial.target,config.params.target)
  assert.equal(initial.retries,config.params.forgiving?2:0)
  assert.equal(Boolean(initial.chain),Boolean(config.chain))
  const actions=[],events=[],frames=[initial]
  function doAction(action) {
    const prev=frames.at(-1)
    assert.equal(prev.status,'playing')
    demand(actions.length<160,'轨迹超过动作上限')
    const elapsed=typeof action==='number'
    const event=elapsed?game.tick(action):game.input(action)
    const s=read()
    if(!elapsed) assert.ok(event,'引擎未接受轨迹中的动作')
    assert.ok(s.score===prev.score || s.score===prev.score+1)
    assert.equal(s.status==='won',s.score===s.target)
    actions.push(action)
    if(['won','lost','score','retry'].includes(event)) {
      events.push({step:actions.length,event,score:s.score,retries:s.retries,...(s.chain?{shield:s.shield}:{})})
    }
    frames.push(s)
    return s
  }
  function result(status) {
    const s=read()
    assert.equal(s.status,status)
    assert.equal(events.at(-1)?.event,status==='playing'?'retry':status)
    if(status!=='playing') {
      assert.equal(game.input(actions.find(a=>typeof a==='string')),null)
      assert.equal(game.tick(40000),null)
      assert.deepEqual(read(),s)
    }
    const final={status:s.status,score:s.score,mistakes:s.mistakes,retries:s.retries,reason:s.reason}
    if(s.engine==='garden') final.coins=s.coins
    if(s.engine==='grid') final.steps=s.steps
    if(s.chain) final.shield=s.shield
    return {actions,events,final,framesSha256:digest(frames)}
  }
  return {read,doAction,result}
}

function solve(config,guard=false) {
  const {read,doAction:act,result}=run(config)
  const goal=guard?2:config.params.target
  const planned=config.engine==='grid'?walkPath(read()):[]
  const fruit=['berry','pear','grape']
  let revenue=0
  for(let count=0;count<goal;count++) {
    const s=read()
    if(s.engine==='route') {
      act(s.gate.lane)
      act(s.gate.speed)
      const duration=s.gate.speed==='slow'?s.slowMs:s.fastMs
      assert.equal(act(duration/2).distance,0.5)
      act(duration/2)
    } else if(s.engine==='garden') {
      for(const [i,n] of s.order.entries()) {
        for(let j=0;j<n;j++) act(fruit[i])
        revenue+=n*(i+3)
      }
      assert.deepEqual(read().basket,s.order)
      assert.equal(act(150).remainingMs,s.limitMs-150)
      assert.equal(act('ship').coins,revenue)
    } else {
      while(read().score===count) {
        demand(planned.length>0,'方格路径已结束，晶石仍未收齐')
        act(planned.shift())
      }
    }
    assert.equal(read().score,count+1)
    assert.equal(read().mistakes,0)
    if(config.chain) assert.equal(read().shield,count>=1?1:0)
  }
  if(!guard) return result('won')

  const s=read()
  assert.equal(s.shield,1)
  if(s.engine==='route') {
    act(s.gate.lane==='left'?'right':'left')
    act(s.slowMs)
  } else if(s.engine==='garden') act('ship')
  else {
    act(s.cell%5===4?'left':'right')
    act(s.cell<20?'down':'up')
  }
  assert.equal(read().shield,0)
  assert.equal(read().mistakes,1)
  assert.equal(read().retries,s.retries)
  return result('playing')
}

function fail(config,alternate=false) {
  const {read,doAction:act,result}=run(config)
  const initial=read()
  // 失败用例来自正常操作，按真实重试次数走完，不切换严格档。
  for(let strike=0;strike<=initial.retries;strike++) {
    const s=read()
    if(s.engine==='route') {
      if(alternate) {
        act(s.gate.lane)
        act(s.gate.speed==='fast'?'slow':'fast')
      } else act(s.gate.lane==='left'?'right':'left')
      act(s.slowMs)
    } else if(s.engine==='garden') {
      if(alternate) {
        act('berry')
        act(s.limitMs)
      } else act('ship')
    } else if(alternate) {
      for(let i=0;i<s.steps;i++) act(read().cell===20?'right':'left')
    } else {
      if(!strike) act('right')
      act('up')
    }
    assert.equal(read().mistakes,strike+1)
    assert.equal(read().retries,Math.max(0,initial.retries-strike-1))
    assert.equal(read().score,0)
    assert.equal(read().status,strike===initial.retries?'lost':'playing')
  }
  const reasons={route:['错过航道','速度不符'],garden:['配货不符','订单超时'],grid:['踩到裂石','步数用完']}
  assert.equal(read().reason,reasons[config.engine][Number(alternate)])
  return result('lost')
}

export function prove(config) {
  return {
    win:solve(config),
    losses:[fail(config),fail(config,true)],
    ...(config.chain?{shield:solve(config,true)}:{})
  }
}

// 复核时按封存顺序执行，不用新解法替换历史动作。数字为毫秒，字符串为引擎动作名。
export function replay(config,trace) {
  const observed=run(config)
  for(const a of trace.actions) {
    demand(typeof a==='string' || Number.isSafeInteger(a) && a>0,'无效轨迹动作')
    observed.doAction(a)
  }
  assert.deepEqual(observed.result(trace.final.status),trace)
  return true
}
