import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createScene} from '../index.mjs'
import {createScene as archivedScene} from '../replay-v1.mjs'
import {makeDriver} from './replay.mjs'
import {sample,patterns,run,recovery,fixed,programs} from './matrix.mjs'

const dt=1/60
function desk(pattern,opts={}){
  const game=createScene({...sample,pattern,...opts})
  const state=()=>game.snapshot()
  const step=(n=1,key={})=>{
    for(let i=0;i<n;i++)game.step(dt,key)
    return state()
  }
  const tap=k=>{step(1,{[k]:true});return step(1)}
  const pick=id=>{
    const {selected,travel}=state()
    if(selected!==id){
      tap((id+3-selected)%3===1?'right':'left')
      step(travel)
    }
    assert.equal(state().selected,id)
  }
  const until=t=>{assert.ok(t>=state().tick);return step(t-state().tick)}
  return {game,state,step,tap,pick,until}
}

test('首帧可读，单一导出可离线内联，错误配置拒绝',async()=>{
  const src=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(src,/\b(?:import|document|window\.document|eval|fetch|XMLHttpRequest|WebSocket)\b|<\/script/i)
  const plain=src.replace(/^export /m,'')+'\nexport {createScene}'
  const mod=await import('data:text/javascript;base64,'+Buffer.from(plain).toString('base64'))
  assert.deepEqual(Object.keys(mod),['createScene'])
  const scene=mod.createScene(sample),start=scene.snapshot()
  assert.equal(start.status,'playing');assert.equal(start.score,0);assert.ok(start.hint)
  assert.equal(start.available,2);assert.deepEqual(start,createScene(sample).snapshot())
  for(const dt of [0,-.1,Infinity,NaN])scene.step(dt,{action:true})
  assert.deepEqual(scene.snapshot(),start)
  for(const [k,v] of Object.entries({engine:'quest',world:'?',pattern:'?',difficulty:'?',feel:'?',seed:.5,target:4}))
    assert.throws(()=>createScene({...sample,[k]:v}),TypeError)
  for(const seed of [0,1.5,10000])assert.throws(()=>createScene({...sample,seed}),TypeError)
})

test('连续切换与指令缓存随手感而异，按住确认不重复派艇',()=>{
  const rows=[]
  for(const feel of ['snap','flow','weight']){
    const {state,step,game}=desk('switch',{feel})
    const {travel,flight,repeatDelay,repeatGap,returnFlight,transferFlight}=state()
    rows.push([travel,flight,repeatDelay,repeatGap,returnFlight,transferFlight])
    const cmd={right:true,action:true}
    const next=step(1,cmd)
    assert.equal(next.selected,2);assert.equal(next.pending,'send')
    assert.equal(step(travel-1,{action:true}).dispatches,0)
    assert.equal(step(1,{action:true}).dispatches,1)
    assert.equal(step(flight-2,{action:true}).lanes[2].workers,0)
    assert.equal(step(1,{action:true}).lanes[2].workers,1)
    assert.equal(step(60,{action:true}).dispatches,1)
    game.reset()
    assert.equal(step(repeatDelay,{right:true}).selected,2)
    assert.equal(step(1,{right:true}).selected,0)
    assert.equal(step(repeatGap,{right:true}).selected,1)
  }
  for(const [i,v] of rows[1].entries())assert.ok(rows[0][i]<v&&v<rows[2][i])
})

test('改派保持原工位半成品，在途可召回，返航后可再派',()=>{
  const {state,tap,step,pick}=desk('switch')
  tap('action');step(state().flight+5)
  pick(0)
  const partial=state().lanes[1].work
  assert.ok(partial>0);assert.equal(state().transferFrom,1)
  let s=tap('down')
  assert.equal(s.lanes[1].workers,0);assert.equal(s.lanes[0].incoming,1)
  assert.equal(s.lanes[1].work,partial)
  s=step(s.transferFlight-2)
  assert.equal(s.lanes[0].workers,1);assert.ok(s.lanes[0].work>0)
  pick(1);tap('down')
  s=tap('up')
  assert.equal(s.crew[0].mode,'return')
  assert.equal(s.available,1);assert.equal(s.lanes[1].work,partial)
  s=step(s.returnFlight-2)
  assert.equal(s.available,2);assert.equal(s.transfers,2)
  tap('action');s=step(s.flight)
  assert.ok(s.lanes[1].work>partial)
  assert.equal(s.score,0)
})

test('限时配送须合抬重件，两个轻件可分头推进',()=>{
  const {state,pick,tap,step}=desk('sweep')
  const heavy=state().lanes.find(l=>l.need===2).id
  pick(heavy);tap('action')
  const alone=step(state().flight+20)
  assert.equal(alone.lanes[heavy].workers,1);assert.equal(alone.lanes[heavy].work,0)
  tap('action');let s=step(alone.flight+5)
  assert.ok(s.lanes[heavy].work>0)
  s=step(135)
  assert.equal(s.score,1);assert.equal(s.history[0].total,2)
  assert.equal(s.lanes[heavy].ready,false)
  assert.equal(tap('action').event,'closed')
  step(s.returnFlight)
  const light=s.lanes.filter(l=>l.id!==heavy)
  for(const l of light){pick(l.id);tap('action')}
  s=step(s.flight+25)
  assert.ok(s.parallelTicks>0)
  for(const l of light)assert.ok(s.lanes[l.id].work>0)
})

test('单艇泊位拥堵暂停工序，可通过召回或直接改派解围',()=>{
  for(const redirect of [true,false]){
    const {tap,pick,state,step}=desk('sweep')
    const [a,b]=state().lanes.filter(l=>l.need===1)
    pick(a.id);tap('action');step(17);tap('action')
    const jam=step(state().flight+5)
    assert.equal(jam.lanes[a.id].stage,'crowded')
    assert.match(jam.hint,/调走/)
    assert.equal(step(40).lanes[a.id].work,jam.lanes[a.id].work)
    if(redirect){pick(b.id);tap('down')}else tap('up')
    const clear=step(jam.transferFlight+10)
    assert.ok(clear.lanes[a.id].work>jam.lanes[a.id].work)
    if(redirect)assert.ok(clear.lanes[b.id].work>0)
    else assert.equal(clear.available,1)
  }
})

test('装箱只在完成时扣本单所需原料，满仓停产，缺料停装',()=>{
  const {tap,pick,state,step,game}=desk('switch')
  pick(2);tap('action')
  const stall=step(260)
  assert.equal(stall.lanes[2].stage,'needs');assert.equal(stall.lanes[2].work,0)
  game.reset()
  pick(0);tap('action');tap('action')
  const full=step(390)
  assert.deepEqual(full.stock,[3,0]);assert.equal(full.lanes[0].stage,'full')
  assert.deepEqual(step(200).harvest,[3,0])
  assert.equal(state().score,0)
  const c={...sample,pattern:'switch',target:7}
  const g=createScene(c),drive=makeDriver(c)
  let s=g.snapshot()
  const bills=new Set()
  while(s.status==='playing'&&s.tick<6000){
    const before=s
    g.step(dt,drive(s,s.tick+1));s=g.snapshot()
    if(before.score!==s.score)bills.add(before.order.join(','))
    for(const i of [0,1]){
      assert.equal(s.harvest[i]-s.used[i],s.stock[i])
      assert.ok(s.stock[i]>=0&&s.stock[i]<=3)
      assert.equal(s.used[i]-before.used[i],before.score===s.score?0:before.order[i])
    }
  }
  assert.equal(s.status,'won');assert.equal(s.score,7)
  assert.deepEqual(bills,new Set(['1,1','1,2','2,1']))
  assert.ok(s.transfers>0&&s.parallelTicks>0)
})

test('开窗只认到站数，早一帧可登船，迟一帧、少艇和超员均失分机会',()=>{
  for(const offset of [-1,0,1]){
    const {pick,state,step,until}=desk('pulse')
    const {window:w,flight}=state()
    assert.equal(w.need,1)
    pick(w.id)
    until(w.due-flight+offset)
    step(1,{action:true})
    const s=until(w.due)
    assert.equal(s.score,offset<=0?1:0)
    assert.equal(s.closed[0].count,offset<=0?1:0)
    assert.equal(s.history[0].kind,offset<=0?'wind':'short')
    if(offset>0)assert.equal(s.lanes[w.id].incoming,1)
  }
  for(const seed of [1,42]){
    const {pick,state,until,tap}=desk('pulse',{seed})
    const {window:w,upcoming}=state()
    pick(w.id);tap('action')
    if(w.need===1)tap('action')
    const s=until(w.due)
    assert.equal(s.score,0);assert.equal(s.lives,s.maxLives-1)
    assert.equal(s.history[0].kind,w.need===1?'over':'short')
    assert.equal(s.window.id,upcoming.id);assert.equal(s.window.due,upcoming.due)
  }
})

test('目标、种子和难度生效，快照无外泄，结束后不再计分',()=>{
  for(const pattern of patterns){
    const easy=desk(pattern,{difficulty:'easy'}).state()
    const hard=desk(pattern,{difficulty:'hard'}).state()
    const d=desk(pattern)
    const a=d.state(),b=desk(pattern,{seed:1}).state()
    const varied=s=>pattern==='switch'?s.lanes.map(l=>l.cost):s.lanes.map(l=>[l.need,l.due])
    assert.notDeepEqual(varied(a),varied(b))
    if(pattern==='switch')assert.ok(easy.remaining>hard.remaining)
    else assert.ok(Math.min(...easy.lanes.map(l=>l.due??Infinity))>Math.min(...hard.lanes.map(l=>l.due??Infinity)))
    a.crew[0].line=0;a.lanes[0].work=300;a.stock[0]=3;a.history.push({});a.score=10
    if(a.window)a.window.due=0
    if(a.order)a.order[0]=0
    assert.deepEqual(d.state(),desk(pattern).state())
    const lost=d.step(6500)
    assert.equal(lost.status,'lost');assert.equal(lost.score,0)
    assert.deepEqual(d.step(100,{action:true}),lost)
    d.game.reset();assert.deepEqual(d.state(),desk(pattern).state())
    const drive=makeDriver({...sample,pattern})
    let s=d.state()
    while(s.status==='playing'&&s.tick<6000)s=d.step(1,drive(s,s.tick+1))
    assert.equal(s.status,'won')
    assert.equal(s.score,s.target)
    assert.deepEqual(d.step(100,{down:true}),s)
  }
})

test('三线标准局与失误后救回均可达标，静置或仅派艇失败',()=>{
  for(const pattern of patterns){
    const c={...sample,pattern},normal=run(c).f,r=run(c,recovery(c)).f
    assert.equal(normal.status,'won');assert.equal(r.status,'won')
    assert.notDeepEqual(normal.history,r.history)
    if(pattern==='switch')assert.ok(r.assistTicks>0&&r.transfers>0)
    else assert.equal(r.misses,1)
    for(const name of ['idle','hold','tap'])assert.equal(fixed(c,programs[name]).status,'lost')
  }
})

for(const [dir,source,count,create] of [
  ['../evidence/','../replay-v1.mjs',14,archivedScene],
  ['../evidence/v2/','../index.mjs',20,createScene]
])test('记录的离线画面、输入轨迹和源文件可复核 '+source,async()=>{
  const {createHash}=await import('node:crypto')
  const digest=async path=>createHash('sha256').update(await readFile(new URL(path,import.meta.url))).digest('hex')
  const proof=JSON.parse(await readFile(new URL(dir+'visual.json',import.meta.url),'utf8'))
  assert.equal(proof.source,await digest(source))
  assert.equal(proof.errors.length,0);assert.equal(proof.shots.length,count)
  for(const shot of proof.shots)assert.equal(shot.sha256,await digest(dir+shot.name))
  if(create===createScene){
    assert.equal(proof.rapid.length,4)
    assert.equal(proof.direct.length,4)
    for(const width of [960,352]){
      const [fast,twice]=proof.rapid.filter(row=>row.width===width)
      assert.deepEqual(fast.assigned,[1,0,0])
      assert.deepEqual(twice.assigned,[2,0,0])
      const [express,stay]=proof.direct.filter(row=>row.width===width)
      assert.equal(express.available,2);assert.equal(stay.available,1)
      assert.ok(express.delivery<stay.delivery)
      assert.ok(express.coldRecovered>express.delivery)
      assert.deepEqual(express.stock,stay.stock)
    }
  }
  assert.equal(proof.games.length,6)
  for(const {pattern,tick,score,keys} of proof.games){
    const g=create({...proof.sample,pattern})
    const events=new Map(keys)
    for(let t=0;t<tick;t++)g.step(dt,events.has(t)?{[events.get(t)]:true}:{})
    assert.equal(g.snapshot().status,'won')
    assert.equal(g.snapshot().score,score)
  }
})
