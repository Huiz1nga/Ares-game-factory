import assert from 'node:assert/strict'
import {gap,limit,stage,tap,towards,play,outcome} from './stage.mjs'

function signs(view){
  const labels=view.labels
  const idle=labels.find(x=>x.startsWith('闲艇 '))
  assert.ok(idle,'未画闲艇数量')
  return {free:Number(idle.match(/\d/)[0]),lines:[0,1,2].map(i=>({id:i,name:labels[2*i],text:labels[2*i+1]}))}
}
function send(view,id,cmd,g,tape){
  const key=towards(view.selected,id)
  tap(g,key||cmd,tape)
  return !key
}

// Read counts and deadlines on three signs. Keep a personal ledger of issued commands.
function priority(config,g,tape,recover) {
  const booked=[0,0,0]
  const start=g.view().lives
  while(g.time<limit) {
    const v=g.view()
    if(v.status!=='playing')break
    const {lines,free}=signs(v)
    const active=[]
    for(const line of lines) {
      if(line.text==='待下轮'){booked[line.id]=0; continue}
      const need=line.name.includes('双艇')?2:1
      const due=parseFloat(line.text)
      assert.ok(line.name.includes('艇')&&Number.isFinite(due),'单量或时限不可辨')
      if(booked[line.id]<need && !(recover && need===2 && v.lives===start))
        active.push({...line,due,need})
    }
    const next=active.sort((a,b)=>a.due-b.due)[0]
    const have=booked.filter(Boolean).length
    if(!free||!next||v.score+have>=config.target){g.wait(gap);continue}
    if(send(v,next.id,'action',g,tape))booked[next.id]++
  }
}
function assembly(config,g,tape,recover) {
  if(recover){
    // Two workers at an empty packing station cannot make raw material. Recall both, then reopen.
    for(const key of ['right','action','action'])tap(g,key,tape)
    g.wait(180)
    assert.ok(g.view().labels.includes('等料') && !g.view().score)
    assert.equal(g.snapshot().lanes[2].workers,2)
    assert.equal(g.snapshot().lanes[2].work,0)
    for(const key of ['up','up'])tap(g,key,tape)
    g.wait(72)
  }
  let initial=0,station=1,destination=-1
  while(g.time<limit) {
    const v=g.view()
    if(v.status!=='playing')break
    const {lines,free}=signs(v)
    const loads=lines.slice(0,2).map(x=>{
      assert.match(x.text,/^\d \/ \d$/)
      const [stock,need]=x.text.split(' / ').map(Number)
      return {stock,need}
    })
    if(initial<2){
      if(free && send(v,initial,'action',g,tape))initial++
      else if(!free)g.wait(gap)
    }else if(destination>=0){
      if(!free)g.wait(gap)
      else if(send(v,destination,'action',g,tape)){
        if(destination<2)station=destination
        destination=-1
        initial=3
      }
    }else if(initial===2 && loads.every(x=>x.stock===3)){
      // Start with full bins, leave one worker at the packing station and shuttle the second.
      if(send(v,0,'up',g,tape))destination=2
    }else if(initial===3 && loads[station].stock>=loads[station].need &&
      loads[1-station].stock<loads[1-station].need) {
      if(send(v,station,'up',g,tape))destination=1-station
    }else g.wait(gap)
  }
}
function sail(config,g,tape,{recover,preview=true,delay=0}){
  let current=-1,arrivals=0,didPrepare=false,prepared=-1,react=0,advances=0
  const start=g.view().lives
  while(g.time<limit){
    const v=g.view()
    if(v.status!=='playing')break
    const {lines,free}=signs(v)
    const now=lines.find(l=>/^\d艇 /.test(l.text))
    assert.ok(now && now.text.endsWith('秒'),'开窗要求缺失')
    if(current!==now.id){
      react=g.time+delay
      current=now.id
      arrivals=prepared===current?1:0
      didPrepare=false
    }
    if(g.time<react || (recover && v.lives===start)){g.wait(gap); continue}
    const need=Number(now.text[0])
    if(arrivals<need){
      if(send(v,current,free?'action':'down',g,tape))arrivals++
    }else if(preview && !didPrepare && need===1 && v.score+1<config.target){
      const next=lines.find(l=>l.text.startsWith('下轮 '))
      assert.ok(next && next.id!==current)
      if(send(v,next.id,free?'action':'down',g,tape)){
        prepared=next.id
        didPrepare=true
        advances++
      }
    }else g.wait(gap)
  }
  return advances
}

export function dispatchCase(config,mode={}) {
  const g=stage(config),start=g.snapshot(),tape=[]
  let advances=0
  if(config.pattern==='sweep')priority(config,g,tape,mode.recover)
  if(config.pattern==='switch')assembly(config,g,tape,mode.recover)
  if(config.pattern==='pulse')advances=sail(config,g,tape,mode)
  const end=g.snapshot()
  return {g,start,end,tape,advances}
}
export function checkOrders(config,result) {
  const {end:s}=result
  const delivered=s.history.filter(e=>['wind','gift','mail'].includes(e.kind))
  assert.equal(s.score,delivered.length)
  assert.deepEqual(delivered.map(x=>x.score),delivered.map((_,i)=>i+1))
  if(config.pattern==='sweep'){
    assert.ok(s.assistTicks>0 && s.parallelTicks>0,'缺并行或合抬')
    assert.ok(delivered.every(x=>x.kind==='mail'))
    assert.ok(delivered.some(x=>x.total===1)&&delivered.some(x=>x.total===2))
    return {paired:delivered.filter(x=>x.total===2).length,parallelTicks:s.parallelTicks}
  }
  if(config.pattern==='switch'){
    assert.ok(delivered.every(x=>x.kind==='gift'&&x.line===2))
    assert.deepEqual(s.harvest.map((x,i)=>x-s.stock[i]),s.used)
    assert.ok(s.used.every(n=>n>=s.score))
    return {spent:s.used,remaining:s.remaining}
  }
  assert.equal(s.closed.length,s.score+s.misses)
  assert.equal(s.closed.filter(x=>x.count===x.need).length,s.score)
  assert.deepEqual(s.closed.filter(x=>x.count===x.need).map(x=>x.tick),delivered.map(x=>x.tick))
  return {windows:s.closed.length,early:result.advances}
}
export function branch(config,{tape,end}) {
  // Same complete input tape except for the last launch/transfer, then no further help.
  const index=tape.findLastIndex(([,key])=>key==='action'||key==='down')
  assert.ok(index>=0)
  const other=play(stage(config),tape.filter((_,i)=>i!==index))
  return {different:end.status==='won'&&other.status==='lost',removed:tape[index],
    original:outcome(end),omitted:outcome(other)}
}

