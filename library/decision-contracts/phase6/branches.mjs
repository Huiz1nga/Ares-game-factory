// 两座岛的行为对照。只从首屏及后续公开信息取几何和物资，所有改变都来自五键。
import assert from 'node:assert/strict'

function board({get,taps,until}){
  const first=get(),{cols,rows,grid}=first
  const x=i=>i%cols,y=i=>Math.floor(i/cols)
  const cell=(a,b)=>a>=0&&a<cols&&b>=0&&b<rows?b*cols+a:-1
  const near=i=>[cell(x(i)+1,y(i)),cell(x(i)-1,y(i)),cell(x(i),y(i)+1),cell(x(i),y(i)-1)].filter(k=>k>=0)
  const rim=ids=>[...new Set(ids.flatMap(near))].filter(j=>!ids.includes(j))
  const sea=i=>grid[i]==='sea'
  function act(i){
    assert.ok(i>=0&&i<grid.length)
    const from=get().selected,dx=x(i)-x(from),dy=y(i)-y(from)
    const state=taps((dx<0?'l':'r').repeat(Math.abs(dx))+(dy<0?'u':'d').repeat(Math.abs(dy))+'a',5)
    assert.equal(state.selected,i)
    return state
  }
  function deliver(i){
    assert.ok(get().ready.includes(i))
    act(i)
    if(first.home>=0){
      assert.ok(get().origins.includes(first.home))
      act(first.home)
    }
    const end=until(s=>!s.remaining,()=>'',150)
    assert.equal(end.score,1)
    return {score:end.score,lives:end.lives,route:end.last.route,tiles:end.last.tiles,area:end.last.area}
  }
  return {first,x,y,cell,near,rim,sea,act,deliver}
}

function bridge(session,keep){
  const {first,near,sea,act,deliver}=board(session)
  const {home,capacity,houses}=first
  const queue=[[home]],seen=new Set([home])
  let path
  for(const seq of queue){
    const id=seq.at(-1)
    if(houses.includes(id)){path=seq;break}
    for(const j of near(id))if(!seen.has(j)&&(sea(j)||houses.includes(j))){
      seen.add(j);queue.push([...seq,j])
    }
  }
  assert.ok(path&&path.length>=3&&path.length-2<=capacity)
  const house=path.at(-1),boardId=path.at(-2)
  for(const i of path.slice(1,-1))act(i)
  const ready=act(house)
  assert.equal(ready.pickup,house)
  assert.deepEqual(ready.origins,[home])
  // 在同一间礼屋完成待发后，分别保留与拆除桥板。两边之后都去点同一码头。
  const before=ready.stock
  if(!keep)act(boardId)
  const altered=session.get()
  act(home)
  const now=session.until(s=>!s.remaining,()=>'',150)
  const delivered=now.score
  let recovered=null
  if(!keep){
    act(boardId)
    recovered=deliver(house)
  }
  return {path,before,pickup:altered.pickup,origins:altered.origins,ready:altered.ready.includes(house),
    stock:altered.stock,removed:altered.removed,delivered,docks:now.docks,route:now.last?.route??[],recovered}
}

function garden(session,isolated){
  const {first,x,y,cell,rim,sea,act,deliver}=board(session)
  const {pin}=first
  let shape=first.shape,cells,turns=0
  for(;turns<4;turns++){
    shape=shape.map(([u,v])=>[-v,u])
    cells=shape.map(([u,v])=>cell(x(pin)+u,y(pin)+v))
    if(cells.every(i=>i===pin||sea(i)))break
  }
  assert.ok(turns<4)
  for(const id of cells)if(id!==pin)act(id)
  assert.deepEqual(session.get().ready,[pin])
  const border=rim(cells).filter(sea)
  const extra=isolated?first.grid.findIndex((_,i)=>sea(i)&&!cells.includes(i)&&!border.includes(i)):border[0]
  assert.ok(extra>=0)
  const s=act(extra)
  const before={pin,turns:(turns+1)%4,cells,extra,stock:s.stock,connected:s.connected.length,ready:s.ready.includes(pin)}
  if(!isolated){
    assert.equal(act(pin).armed,pin)
    const penalty=act(pin)
    act(extra)
    return {...before,score:penalty.score,lives:penalty.lives,recovered:deliver(pin)}
  }
  const ok=deliver(pin)
  return {...before,score:ok.score,lives:ok.lives,recovered:null}
}

function pond(session,close){
  const {first,x,y,near,rim,sea,act,deliver}=board(session)
  const {pin,quota,cols,rows}=first
  const interior=i=>x(i)>0&&x(i)<cols-1&&y(i)>0&&y(i)<rows-1
  // 在可见格子中找足额且能围好的小池，优先借用礁石。
  const queue=[[pin]],zones=[]
  for(const water of queue){
    const border=rim(water),walls=border.filter(sea)
    if(water.length<quota){
      for(const i of walls.filter(interior))queue.push([...water,i])
      continue
    }
    if(walls.length<=first.capacity)zones.push({water,walls,rockCount:border.length-walls.length})
  }
  zones.sort((a,b)=>b.rockCount-a.rockCount||a.walls.length-b.walls.length)
  const basin=zones[0]
  assert.ok(basin)
  // 最后一块要真的能通到外海。只用公开网格判断连通性。
  const exit=basin.walls.find(id=>{
    const open=[id]
    for(const p of open){
      if(!interior(p))return true
      for(const q of near(p))if(sea(q)&&!basin.walls.includes(q)&&!open.includes(q))open.push(q)
    }
    return false
  })
  assert.ok(exit!==undefined)
  for(const i of basin.walls)if(i!==exit)act(i)
  const leak=session.get()
  assert.ok(leak.openSea)
  if(close)act(exit)
  const s=session.get()
  const before={...basin,pin,exit,quota,stock:s.stock,open:s.openSea,area:s.water.length,ready:s.ready.includes(pin)}
  if(close){
    const ok=deliver(pin)
    return {...before,score:ok.score,lives:ok.lives,recovered:null}
  }
  assert.equal(act(pin).armed,pin)
  const penalty=act(pin)
  act(exit)
  return {...before,score:penalty.score,lives:penalty.lives,recovered:deliver(pin)}
}

function seaTrip(pattern,{get,run,until},a){
  const start=get(),home=start.home
  const shallow=start.sites.filter(p=>!p.deep)
  const dist=(u,v)=>Math.hypot(u.x-v.x,u.y-v.y)
  const nearest=(sites,from)=>sites.slice().sort((u,v)=>dist(u,from)-dist(v,from))[0]
  function sail(point,r=19){
    const go=b=>{
      const dx=point.x-b.x,dy=point.y-b.y
      return (Math.abs(dx)>8?dx<0?'l':'r':'')+(Math.abs(dy)>8?dy<0?'u':'d':'')
    }
    const s=until(b=>dist(b,point)<r,go,250)
    assert.ok(dist(s,point)<r,'航行未抵达')
    return s
  }
  function take(p){
    assert.equal(get().near,p.id)
    const b=run('a')
    assert.equal(b.cargo.at(-1)?.id,p.id)
    run('')
    return {id:p.id,kind:p.kind,mass:b.cargo.at(-1).mass,value:b.cargo.at(-1).value,cost:b.cargo.at(-1).cost}
  }
  const pair=pattern==='switch',tide=pattern==='pulse'
  const site=nearest(pair?shallow:tide?shallow.filter(p=>p.shut):start.sites.filter(p=>p.deep!==a),home)
  const arrival=sail(site)
  const items=[]
  if(tide){
    assert.equal(arrival.openSide,-site.side)
    if(a)until(b=>b.openSide===site.side,()=>'',Math.ceil(arrival.period*60)+2)
  }
  const firstPick=get(),wait=firstPick.tick-arrival.tick
  items.push(take(site))
  if(pair&&a){
    // 走锚圈下沿，不蹭船补氧。第二枚选另一种浅贝。
    const second=nearest(shallow.filter(p=>p.kind!==site.kind),site)
    const y=home.y+home.r+14
    sail({x:site.x,y},11)
    sail({x:second.x,y},11)
    sail(second)
    items.push(take(second))
  }
  const loaded=get()
  assert.equal(loaded.score,0)
  assert.equal(loaded.dives,1)
  // 沿锚圈外的同一浅水带测带货耗氧，避免把深度误算成重量代价。
  let rate=null
  if(pattern==='sweep'){
    const shallowBand=sail({x:home.x+site.side*(home.r+34),y:home.y+40})
    assert.ok(!shallowBand.atCamp&&shallowBand.y<250)
    rate=shallowBand.airRate
  }
  sail(home,30)
  const dock=until(s=>s.dock===s.unloadFrames-1,()=>'',75)
  assert.equal(dock.dock,dock.unloadFrames-1)
  assert.equal(dock.score,0)
  assert.equal(dock.returns,0)
  const end=run('')
  assert.equal(end.returns,1)
  assert.equal(end.rescues,0)
  assert.equal(end.load,0)
  return {items,wait,rate,load:loaded.load,preScore:dock.score,preDock:dock.dock,points:end.score,
    stock:end.stock,saved:end.saved,returns:end.returns,capacity:[start.capacity,end.capacity],maxAir:[start.maxAir,end.maxAir],
    dives:end.dives,pried:end.pried,openPicks:end.openPicks,oxygen:end.airUsed,bankTick:end.history[0].tick}
}

export const islandRunners={
  construct(pattern,session,a){return ({sweep:bridge,switch:garden,pulse:pond})[pattern](session,a)},
  expedition:seaTrip
}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export const islandComparisons={
  construct:[
    ['礼屋待发时保留桥板 / 拆回一块后点同一码头',(a,b)=>
      eq(a.path,b.path)&&a.ready&&!b.ready&&a.pickup===a.path.at(-1)&&b.pickup===-1&&
      a.origins[0]===a.path[0]&&!b.origins.length&&a.before===b.before&&b.stock===a.stock+1&&
      a.removed===0&&b.removed===1&&a.delivered===1&&b.delivered===0&&eq(a.route,b.recovered.route)&&
      eq(a.docks,[a.pickup])&&!b.docks.length&&b.recovered.score===1],
    ['同样多铺一格，放在孤岛 / 接在图样边上',(a,b)=>
      eq(a.cells,b.cells)&&a.stock===b.stock&&a.extra!==b.extra&&a.connected===a.cells.length&&b.connected===a.connected+1&&
      a.ready&&!b.ready&&a.score===1&&b.score===0&&a.lives===b.lives+1&&b.recovered.score===1&&b.recovered.lives===b.lives],
    ['封住最后一个出水口 / 留一个缺口试送',(a,b)=>
      eq(a.walls,b.walls)&&a.exit===b.exit&&a.stock+1===b.stock&&!a.open&&b.open&&a.area===a.quota&&
      b.area>b.quota&&a.ready&&!b.ready&&a.score===1&&b.score===0&&a.lives===b.lives+1&&
      b.recovered.score===1&&b.recovered.area===a.quota&&b.recovered.lives===b.lives]
  ],
  expedition:[
    ['先带浅贝扩包 / 直接带深贝回船',(a,b)=>
      a.items[0].kind==='pearl'&&b.items[0].kind==='amber'&&a.load===1&&b.load===2&&a.rate<b.rate&&
      a.points===1&&b.points===2&&a.preScore===0&&b.preScore===0&&eq(a.capacity,[2,3])&&eq(a.capacity,b.capacity)&&
      a.maxAir[1]>a.maxAir[0]&&eq(a.maxAir,b.maxAir)],
    ['一趟带齐日月 / 同一首贝单独入库',(a,b)=>
      eq(a.items[0],b.items[0])&&a.items[1].kind!==a.items[0].kind&&a.load===2&&b.load===1&&
      a.points===1&&b.points===0&&!a.stock.sun&&!a.stock.moon&&b.stock[b.items[0].kind]===1&&a.saved===2&&b.saved===1],
    ['在同一闭贝旁等亮再采 / 立即撬开',(a,b)=>
      a.items[0].id===b.items[0].id&&a.wait>0&&b.wait===0&&a.items[0].cost===0&&b.items[0].cost>0&&
      a.openPicks===1&&!a.pried&&!b.openPicks&&b.pried===1&&a.points===2&&b.points===1&&a.bankTick>b.bankTick]
  ]
}
