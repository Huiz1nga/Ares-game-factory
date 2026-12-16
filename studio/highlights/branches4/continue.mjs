// 仅从片尾接着按键，证明坏选择也有机会挽回。所有目标从当前公开局面求出。
import assert from 'node:assert/strict'
import {pack,decode,hash} from './source.mjs'

function nextLayout(s){
  const {cols:w,rows:h,built,grid,quota,rocks,pin,shape,capacity}=s
  const x=i=>i%w,y=i=>Math.floor(i/w)
  const inside=i=>x(i)>0&&x(i)<w-1&&y(i)>0&&y(i)<h-1
  const near=i=>[i-w,i-1,i+1,i+w].filter(j=>j>=0&&j<grid.length&&Math.abs(x(i)-x(j))<=1&&!rocks.includes(j))
  const plans=[]
  if(s.pattern==='sweep'){
    // 从已开通的码头出发，找到一条只需少量新桥板的通路。
    const queue=[s.home,...s.docks].map(i=>[i]),seen=new Set(queue.flat())
    for(const path of queue){
      if(path.length>capacity+1)continue
      for(const i of near(path.at(-1)))if(!seen.has(i)){
        seen.add(i)
        if(grid[i]==='goal')plans.push({tiles:path.slice(1),goal:i})
        else queue.push([...path,i])
      }
    }
  }else if(shape.length){
    let motif=shape
    for(let r=0;r<4;r++){
      const points=motif.map(([a,b])=>[x(pin)+a,y(pin)+b])
      if(points.every(([a,b])=>a>=0&&a<w&&b>=0&&b<h&&!rocks.includes(b*w+a)))
        plans.push({tiles:points.map(([a,b])=>b*w+a).filter(i=>i!==pin),goal:pin})
      motif=motif.map(([a,b])=>[-b,a])
    }
  }else{
    function enclose(pond){
      const edge=[...new Set(pond.flatMap(near))].filter(i=>!pond.includes(i))
      if(pond.length===quota){
        if(edge.length<=capacity)plans.push({tiles:edge,goal:pin})
      }else for(const i of edge)if(inside(i))enclose([...pond,i])
    }
    enclose([pin])
  }
  const cost=({tiles})=>tiles.filter(i=>!built.includes(i)).length+built.filter(i=>!tiles.includes(i)).length
  assert.ok(plans.length)
  return plans.sort((a,b)=>cost(a)-cost(b))[0]
}
export function continuePlay(scene){
  const keys=[],first=scene.snapshot(),trace=[hash(first)],events=[]
  let s=first
  function hold(mask,count=1){
    for(let i=0;i<count&&s.status==='playing';i++){
      assert.ok(keys.length<3600,'续玩超时')
      keys.push(mask)
      const serial=s.serial
      scene.step(1/60,decode(mask))
      s=scene.snapshot()
      trace.push(hash(s))
      if(s.serial!==serial)events.push([s.tick,s.event,s.score])
    }
  }
  const tap=m=>{hold(m);hold(0,4)}
  function click(i){
    const {selected,cols}=s,dx=i%cols-selected%cols,dy=Math.floor(i/cols)-Math.floor(selected/cols)
    for(let j=0;j<Math.abs(dx);j++)tap(dx>0?2:1)
    for(let j=0;j<Math.abs(dy);j++)tap(dy>0?8:4)
    assert.equal(s.selected,i)
    tap(16)
  }
  function deliver(){
    const {tiles,goal}=nextLayout(s)
    for(const cell of s.built)if(!tiles.includes(cell))click(cell)
    for(const cell of tiles)if(!s.built.includes(cell))click(cell)
    assert.ok(s.ready.includes(goal))
    click(goal)
    if(s.origins.length)click(s.origins[0])
    assert.ok(s.remaining>0)
    hold(0,s.remaining)
  }
  function sail(x,y,r=19){
    for(let i=0;i<200;i++){
      const dx=x-s.x,dy=y-s.y
      if(Math.hypot(dx,dy)<r)return
      hold((Math.abs(dx)<6?0:dx>0?2:1)|(Math.abs(dy)<6?0:dy>0?8:4))
    }
    throw Error('未抵达航点 '+[x,y,s.x,s.y])
  }
  function dive(){
    const {home}=s
    if(!s.load){
      const weight=p=>Math.hypot(home.x-p.x,home.y-p.y)+Number(p.shut)*100
      const wanted=s.stock.sun?'moon':s.stock.moon?'sun':null
      const [p]=s.sites.filter(p=>p.state==='ready'&&(!wanted||wanted===p.kind)).sort((a,b)=>weight(a)-weight(b))
      assert.ok(p,'没有空余的采集点')
      const outer=p.deep&&Math.abs(p.x-home.x)>240
      if(outer)sail(p.x,home.y+45)
      sail(p.x,p.y,32)
      assert.equal(s.near,p.id)
      tap(16)
      assert.equal(s.event,'pick')
      if(outer)sail(p.x,home.y+45)
    }
    sail(home.x,home.y,24)
    hold(0,s.unloadFrames-s.dock+6)
  }
  while(s.status==='playing'){
    if(s.engine==='construct')deliver()
    else dive()
  }
  assert.equal(s.status,'won')
  assert.equal(s.score,first.target)
  assert.equal(s.rescues??0,first.rescues??0)
  assert.equal(s.lives,first.lives)
  return {status:s.status,score:s.score,after:keys.length,finalHash:hash(s),traceHash:hash(trace),
    runs:pack(keys),events,rescues:s.rescues,lives:s.lives}
}
