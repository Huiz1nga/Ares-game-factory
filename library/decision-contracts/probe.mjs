import assert from 'node:assert/strict'
import {islandRunners,islandComparisons} from './phase6/branches.mjs'
const kinds=['sweep','switch','pulse'], base={world:'ink',seed:37,feel:'snap',target:5,difficulty:'normal'}
const ctl={l:'left',r:'right',u:'up',d:'down',a:'action'}
const scene=async(engine,pattern,extra={})=>{
 const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
 const s=createScene({engine,pattern,...base,...extra})
 let t=0, log=[]
 const get=()=>s.snapshot()
 const run=(keys='',frames=1)=>{
  const pad={left:false,right:false,up:false,down:false,action:false}
  for(const k of keys){assert.ok(ctl[k]);pad[ctl[k]]=true}
  if(frames>0){
   if(log.at(-1)?.[0]===keys)log.at(-1)[1]+=frames
   else log.push([keys,frames])
  }
  for(let j=0;j<frames;j++){s.step(1/60,pad);t++}
  return get()
 }
 const taps=(keys,wait=10)=>{for(const k of keys){run(k);run('',wait)}return get()}
 const until=(fn,control=()=>'',limit=600)=>{
  for(let j=0;j<limit;j++){const b=get();if(fn(b)||b.status!=='playing')return b;run(control(b,j))}
  return get()
 }
 return {get,run,taps,until,log,time:()=>t}
}
const dir=x=>x>0?'r':'l'
const toward=(x,y,d=3)=> (Math.abs(x)>d?dir(x):'')+(Math.abs(y)>d?(y>0?'d':'u'):'')
const pick=(s,list)=>Object.fromEntries(list.split(' ').map(k=>[k,s[k]]))

const motion={
 drive(p,{until},a){
  const gates=[]
  const b=until(b=>{
   if(b.score>gates.length)gates.push([b.score,Math.round(b.distance)])
   return b.score===2
  },b=>{
   const err=b.offset+b.slip*12-b.curvature*44
   if(!a&&p==='switch'&&b.score)return 'ra'
   const boost=a||p==='switch'
   return (Math.abs(err)<.12?'':dir(-err))+(boost?'a':'')
  },1100)
  return {gates,...pick(b,'score reason'),time:b.time,offset:b.offset}
 },
 jump(p,{get,run,until},a){
  const frames=[]
  for(let j=0;j<2;j++){
   const z=get(),m=!a&&p==='switch'?'r':dir(z.nextX-z.x)
   run(m,!a&&p==='sweep'?0:16)
   const high=a||p!=='pulse'||!j
   run(m+'a',high?15:1)
   if(!high)run(m,14)
   const y=get().y
   const land=until(b=>b.grounded,b=>Math.abs(b.x-z.nextX)>8?m:'',65)
   frames.push([y,land.platform,land.x,land.score])
   if(j===0&&p!=='sweep')until(b=>Math.abs(b.x-z.nextX)<3,b=>dir(z.nextX-b.x),24)
   run('',10)
   if(p==='sweep')break
  }
  return {frames,...pick(get(),'score status platform')}
 },
 fly(p,{until},a){
  const gates=[]
  const b=until(q=>{
   if(!gates.length||q.gateIndex!==gates.at(-1)[0])gates.push([q.gateIndex,q.gate.x,q.gate.y,q.gate.z])
   return q.score>=2||q.misses>0
  },q=>{
   const steer=toward(q.dx,-q.dy,.6)
   if(p==='switch'&&!a&&q.score)return q.gate.x>0?'l':'r'
   return steer+(a&&p!=='switch'?'a':'')
  },550)
  return {gates,...pick(b,'score time misses')}
 },
 traverse(p,{get,run,until},a){
  const first=get().next
  for(const way of [a?first.spring:first.near,first.goal]){
   until(b=>Math.hypot(way.x-b.x,way.z-b.z)<1,b=>toward(way.x-b.x,b.z-way.z,.55),280)
   run('',24)
  }
  const b=get()
  return {branch:b.branches[0],...pick(b,'score fuel travel'),goal:first.goal,next:b.next.goal}
 },
 survive(p,{get,until},a){
  const first=get().foes.length,kind=a?'gold':'wind'
  const take=(n)=>until(b=>b.score===n,b=>{
   const c=b.cores.find(x=>x.kind===kind)
   return toward(c.x-b.x,c.y-b.y,4)
  })
  const b=take(1),after=b.foes.length,locations=b.cores.map(x=>Math.round(x.x))
  const next=take(2)
  return {foes:[first,after,next.foes.length],locations,...pick(b,'gold wind shield speed recharge')}
 },
 aim(p,{run,until},a){
  const chase=b=>toward(b.subject.x-b.x,b.subject.y-b.y,2)
  const before=until(b=>a||p==='pulse'?b.ready:p==='switch'?b.aligned&&!b.visible:b.aligned&&!b.ready,chase)
  let y=run('a')
  if(p==='pulse'){
   run('',a?2:240)
   until(b=>b.ready,chase)
   y=run('a')
  }
  return {at:pick(before,'ready aligned visible focus'),...pick(y,'score misses streak')}
 },
 duel(p,{run,until},a){
  const b=until(b=>b.ticksToBeat===0,(b,t)=>{
   if(b.phase==='cue')return !b.airborne&&b.lane!==b.goal&&t%2===0?dir(b.goal-b.lane):''
   return b.requiredAim?dir((a?1:-1)*b.requiredAim):''
  })
  if(a||p==='switch')run('a')
  const end=run('',70)
  return {at:pick(b,'charge dodges aimReady'),...pick(end,'score hp misses perfects reason')}
 },
 pulse(p,{run,get},a){
  const note=get().next
  run('',note.start-1)
  if(p==='pulse'&&!a)run('',18)
  else run(p==='switch'?(a?note.key[0]:'lr'):'a',a&&p==='sweep'?note.end-note.start:1)
  return pick(run('',5),'hits misses perfect lives last')
 },
 stealth(p,{run,taps},a){
  if(p==='switch'){
   taps('uurrd',11)
   if(!a)taps('u',11)
  }else{
   if(a)run('',p==='sweep'?70:38)
   taps(p==='sweep'?'uurrrr':'rrrr',11)
  }
  const b=run('',32)
  return {marked:b.pads[0]?.marked??null,...pick(b,'lives x y event')}
 },
 sport(p,{run,until},a){
  if(p==='switch'){
   const b=until(q=>q.receive.canSwing&&q.receive.inReach,q=>q.aligned?'':dir(q.aimTarget-q.player),220)
   run('a'+dir((a?1:-1)*b.receive.open))
  }else{
   until(q=>q.aligned,q=>dir(q.aimTarget-q.aim),50)
   run('',8)
   until(q=>q.power>(a?(q.green[0]+q.green[1])/2:.15),()=> 'a',130)
   run('')
  }
  const b=until(q=>q.last)
  return {...pick(b,'score hp'),...pick(b.last,'power reason reply')}
 }
}

const puzzle={
 story(p,{taps},a){
  return pick(taps(a?'a':'ra'),'stock verdict clues phase')
 },
 workshop(p,{taps,run,get},a){
  if(p==='pulse'){
   taps('a');const first=get();taps('a');assert.ok(get().regrow>0&&get().raw===first.raw);run('',100);taps('rala');run('',100);taps('rar')
  }else taps('aaraar')
  const b=taps(p==='switch'?(a?'da':'ua'):(a?'ua':'da'))
  return pick(b,'score goods level revenue shipped penalty rejected')
 },
 quest(p,{taps},a){
  const b=taps(a?'a':'ra')
  return {job:b.mission.decision,requiredFruit:b.mission.fruit,requiredStars:b.mission.stars,partner:b.active[1].trait,...pick(b,'stamina maxStamina experience charges')}
 },
 tactics(p,{taps},a){
  const key={sweep:['a','la'],switch:['lla','a'],pulse:['a','rra']}[p][a?0:1]
  return pick(taps(key),'turn score unit land lamps lit')
 },
 idle(p,{taps,run},a){
  run('',600)
  const key={sweep:['rra','a'],switch:['rra','rrra'],pulse:['aaaaara','aara']}[p][a?0:1]
  return pick(taps(key),'score coins crystals sold quarry double burst')
 },
 logic(p,{taps},a){
  const key={sweep:['ll','lu'],switch:['lldd','lldr'],pulse:['lu','ld']}[p][a?0:1]
  return pick(taps(key),'score player boxes closed turn')
 },
 circuit(p,{get,taps},a){
  const start=get()
  const b=taps(a?'a':p==='sweep'?'aaaa':p==='switch'?'da':'aaa')
  const changed=b.tiles.flatMap((tile,i)=>tile.ports!==start.tiles[i].ports?[i]:[])
  return {changed,ports:changed.map(i=>b.tiles[i].ports),...pick(b,'score moves remaining')}
 },
 deck(p,{get,taps},a){
  if(p==='sweep')taps(a?'aldala':'alla')
  else{
   const order=p==='switch'?[0,2,4,3,1]:a?[0,2,4]:[0,4,2]
   for(const k of order){
    const b=get(),idx=b.hand.findIndex(c=>c.kind===k)
    assert.ok(idx!==-1)
    const d=idx-b.selected
    taps(dir(d).repeat(Math.abs(d))+'a')
   }
   if(p==='switch')taps(a?'da':'ua')
  }
  return pick(get(),'bonus generated swaps additions deckSize plays energy')
 },
 collect(p,{taps},a){
  const key={sweep:['rra','a'],switch:['ararrradlllla','arra'],pulse:['ala','alla']}[p][a?0:1]
  return pick(taps(key),'score hp event done')
 },
 merge(p,{taps,run},a){
  const key={sweep:['ara','ada'],switch:['ala','lara'],pulse:['arra','ara']}[p][a?0:1]
  taps(key)
  return pick(run('',65),'score moves cleared event destination')
 },
 settle(p,{taps},a){
  const key={sweep:['aarada','aaurada'],switch:['aarada','aaraua'],pulse:['aarada','aauada']}[p][a?0:1]
  return pick(taps(key),'money ore population score placed')
 },
 dispatch(p,{taps,run},a){
  taps((p==='sweep')===a?'laa':'lara')
  const b=run('',425)
  return {history:b.history.map(h=>[h.line,h.kind,h.total]),...pick(b,'stock score lives')}
 },
 deduce(p,{taps},a){
  const key=p==='pulse'?(a?'larraua':'larrauulla'):(a?'ra':'la')
  return pick(taps(key),'proof phase errors lives')
 }
}

// One positive and one counterfactual per branch. Both can be valid plans.
// A semantic check is independent of incidental counters such as ticks and animation.
const comparisons={
 ...islandComparisons,
 drive:[
  ['加速过两门 / 正常速度过两门',(a,b)=>a.score===2&&b.score===2&&a.time<b.time],
  ['第二弯换向 / 继续向右',(a,b)=>a.score===2&&b.score===1&&b.reason==='offroad'],
  ['短长两段加速 / 不加速',(a,b)=>a.score===2&&b.score===2&&a.time<b.time&&a.gates[1][1]>2*a.gates[0][1]]],
 jump:[
  ['助跑后起跳 / 原地开始跳',(a,b)=>a.score===1&&!b.score],
  ['回头跳 / 继续向右跳',(a,b)=>a.score===2&&b.score===1],
  ['宽缺口长按 / 短按',(a,b)=>a.score>b.score&&a.frames[1][0]<b.frames[1][0]&&a.platform===b.platform]],
 fly:[
  ['对准同时加速 / 只对准',(a,b)=>a.score===2&&b.score===2&&a.time<b.time],
  ['追下一环 / 不换边',(a,b)=>a.score===2&&b.misses===1&&a.gates[0][1]*a.gates[1][1]<0],
  ['加速穿近环 / 不加速',(a,b)=>a.time<b.time&&b.score===2&&a.score===2&&a.gates[2][3]-a.gates[1][3]>a.gates[1][3]-a.gates[0][3]]],
 traverse:['平缓弯道','左右折返','长短路段'].map((name,i)=>[name+'绕泉 / 抄近路',(a,b)=>a.branch==='spring'&&b.branch==='near'&&a.score===1&&b.score===1&&a.fuel>b.fuel&&a.travel>b.travel&&[a.goal.x*a.next.x>0,a.goal.x*a.next.x<0,a.next.z>2*a.goal.z][i]]),
 survive:['分散','换边','增援'].map((name,i)=>[name+'时先拿金光 / 青光',(a,b)=>a.shield>b.shield&&a.speed<b.speed&&a.recharge>b.recharge&&[a.locations[0]>480&&a.locations[1]<480,a.locations[0]<480&&b.locations[0]>480,a.foes[2]-a.foes[1]===2][i]]),
 aim:[
  ['跟稳后拍 / 刚对准就拍',(a,b)=>a.score===1&&b.at.aligned&&!b.at.ready&&b.misses===1],
  ['等露面 / 隔着叶片拍',(a,b)=>a.score===1&&b.at.aligned&&!b.at.visible&&b.misses===1],
  ['紧接着连拍 / 停四秒再拍',(a,b)=>a.streak>b.streak&&a.score===2&&b.score===2]],
 duel:[
  ['连跳两次回应 / 蓄满后错过时机',(a,b)=>a.at.charge===2&&a.score===1&&b.hp<a.hp],
  ['朝提示方向 / 反向回应',(a,b)=>a.at.aimReady&&a.score===1&&b.reason==='aim'],
  ['正中回应 / 等过头',(a,b)=>a.perfects===1&&b.reason==='late'&&a.hp>b.hp]],
 pulse:['长按至尾 / 点一下','只按对应轨 / 两边同按','踩准拍点 / 漏掉'].map((s,i)=>[s,(a,b)=>a.hits===1&&a.perfect===1&&b.lives<a.lives&&b.last===['short','wrong','miss'][i]]),
 stealth:[
  ['先等扫灯 / 同一路线立即出发',(a,b)=>a.x===4&&b.lives<a.lives],
  ['停在爪印 / 提前离开',(a,b)=>a.marked&&!b.marked],
  ['等灯灭 / 立即出发',(a,b)=>a.x===4&&b.lives<a.lives]],
 sport:['对准蓄力 / 提早松开','向空当回击 / 向对手回击','对准旗杆再蓄力 / 提早松开'].map((s,i)=>[s,(a,b)=>a.score===1&&a.hp>b.hp&&a.reason===['goal','winner','cup'][i]&&b.reason===['short','caught','short'][i]]),
 story:[
  ['先照图 / 先照信',(a,b)=>a.stock.owl>b.stock.owl&&a.stock.fox<b.stock.fox],
  ['符合印记 / 走错路',(a,b)=>a.verdict&&!b.verdict&&a.stock.oil>b.stock.oil],
  ['换油 / 换绳',(a,b)=>a.stock.oil>b.stock.oil&&a.stock.rope<b.stock.rope]],
 workshop:[
  ['两块一起交 / 单块交',(a,b)=>a.shipped===2&&b.shipped===1&&a.score===1&&b.score===1&&a.revenue>b.revenue],
  ['预算内报价 / 报价过高',(a,b)=>a.score===1&&b.penalty===4&&b.rejected===1],
  ['两杯一起交 / 单杯交，均未升级',(a,b)=>!a.level&&a.shipped===2&&b.shipped===1&&a.revenue>b.revenue&&a.score===b.score]],
 quest:[
  ['采果委托 / 追星委托',(a,b)=>a.requiredFruit>0&&b.requiredFruit===0&&a.requiredStars<b.requiredStars],
  ['增体力上限 / 吃果多回复',(a,b)=>a.partner!==b.partner&&a.maxStamina>b.maxStamina],
  ['野炊 / 学双收',(a,b)=>a.experience>b.experience&&a.charges<b.charges]],
 tactics:['铺青地摘花 / 等待','预判拦截 / 等待','布灯 / 等待'].map((s,i)=>[s,(a,b)=>a.turn===b.turn&&a.score>b.score&&[a.land.length>b.land.length,a.unit!==b.unit,a.lit.length>b.lit.length][i]]),
 idle:[
  ['开双产 / 升矿，均已满仓',(a,b)=>a.double&&!b.double&&a.quarry<b.quarry&&a.crystals===b.crystals],
  ['出售 / 建楼',(a,b)=>a.sold===1&&a.coins>b.coins&&a.score<b.score],
  ['蓄五格 / 蓄两格再爆发',(a,b)=>a.burst>b.burst&&b.burst>0]],
 logic:[
  ['推入金圈 / 绕开箱子',(a,b)=>a.score===1&&a.boxes.length<b.boxes.length],
  ['踩踏板 / 到旁边格',(a,b)=>a.score>b.score&&a.closed!==b.closed],
  ['滑到目标 / 滑向被挡的方向',(a,b)=>a.score===1&&!b.score&&a.player!==b.player]],
 circuit:[
  ['转一次 / 转一整圈',(a,b)=>a.changed.length===1&&!b.changed.length&&b.moves===4],
  ['转一枚 / 转咬合的另一枚',(a,b)=>a.changed.length===2&&b.changed.length===2&&a.ports[0]!==b.ports[0]],
  ['下移一次 / 循环三次',(a,b)=>a.changed.length===3&&!b.changed.length&&b.moves===3]],
 deck:[
  ['先回收至满能 / 直接出牌',(a,b)=>a.bonus>b.bonus&&a.generated>b.generated],
  ['加入 / 替换',(a,b)=>a.additions===1&&b.swaps===1&&a.deckSize>b.deckSize],
  ['绿蓝红 / 绿红蓝',(a,b)=>a.bonus===4&&b.bonus===0&&a.energy===b.energy]],
 collect:['放在旁边 / 放远','按底牌交换 / 错列','同款配对 / 不同款配对'].map(s=>[s,(a,b)=>a.hp>b.hp&&a.score===1&&!b.score]),
 merge:[
  ['凑成三枚 / 交换无效',(a,b)=>a.cleared>=3&&a.moves===1&&!b.moves],
  ['从右向左 / 从左向右合并',(a,b)=>a.event==='grown'&&b.event==='grown'&&a.destination!==b.destination],
  ['连三枚 / 连两枚确认',(a,b)=>a.cleared===3&&a.score===1&&!b.moves]],
 settle:[
  ['水塔旁建房 / 斜角建房',(a,b)=>a.money===b.money&&a.population>b.population],
  ['先接矿场 / 先接工坊',(a,b)=>a.ore>b.ore&&a.money===b.money],
  ['花树左右建房 / 上下建房',(a,b)=>a.money===b.money&&a.population>b.population]],
 dispatch:[
  ['合抬重件 / 分头送件',(a,b)=>a.score===b.score&&a.lives>b.lives&&a.history[0][2]===2],
  ['分头备料 / 只采果',(a,b)=>a.stock[1]>0&&!b.stock[1]&&b.stock[0]>0],
  ['按预告分派 / 两艇同岛',(a,b)=>a.score>b.score&&b.history[0][1]==='over']],
 deduce:[
  ['排除超时等待 / 错划能赶上的票',(a,b)=>a.phase===1&&a.proof[0]===0&&a.errors<b.errors],
  ['划掉不符形状 / 错划符合形状',(a,b)=>a.phase===1&&a.proof[0]===1&&a.errors<b.errors],
  ['撤第二步 / 撤第一步',(a,b)=>a.proof[0]!==-1&&a.proof[1]===-1&&b.proof.every(n=>n===-1)]]
}

import {describeMechanism} from './index.mjs'
const runners={...motion,...puzzle,...islandRunners}
export async function playKeys(engine,pattern,keys,extra={}){
 assert.ok(Object.hasOwn(runners,engine)&&kinds.includes(pattern),'未知分支')
 assert.ok(Array.isArray(keys)&&keys.length>0)
 let total=0
 for(const pair of keys){
  assert.ok(Array.isArray(pair)&&pair.length===2&&typeof pair[0]==='string'&&/^[lruda]*$/.test(pair[0])&&new Set(pair[0]).size===pair[0].length)
  assert.ok(Number.isSafeInteger(pair[1])&&pair[1]>0)
  total+=pair[1]
  assert.ok(total<=18000,'单段按键超过五分钟')
 }
 const replay=await scene(engine,pattern,extra)
 for(const [buttons,n] of keys)replay.run(buttons,n)
 return replay.get()
}
export async function prove(engine,pattern,record,extra={}) {
 assert.ok(Object.hasOwn(runners,engine)&&kinds.includes(pattern),'未知分支')
 const runner=runners[engine],i=kinds.indexOf(pattern)
 const [contrast,check]=comparisons[engine][i]
 const result={engine,pattern,contrast,contract:describeMechanism({engine,pattern})}
 assert.ok(result.contract)
 for(const side of ['A','B']){
  const session=await scene(engine,pattern,extra)
  assert.equal(session.get().status,'playing')
  const observed=runner(pattern,session,side==='A')
  const replay=await playKeys(engine,pattern,session.log,extra)
  assert.deepEqual(replay,session.get(),engine+'.'+pattern+' '+side+' replay')
  if(record)record(engine,pattern,side,session.log,replay)
  result[side]={observed,frames:session.time()}
 }
 assert.ok(check(result.A.observed,result.B.observed),engine+'.'+pattern+' '+contrast)
 return result
}
export async function measure(record){
 const cases=[]
 for(const engine of Object.keys(runners))for(const pattern of kinds)cases.push(await prove(engine,pattern,record))
 return {base,dt:1/60,cases}
}
// Matching outputs for a specific action are weaker evidence than equivalence of whole games.
export async function overlaps(cases) {
 const results=[]
 async function match(engine,patterns,command,fields,act) {
  const data=[]
  for(const p of patterns)data.push(pick(await act(await scene(engine,p)),fields))
  for(const b of data)assert.deepEqual(b,data[0],engine+' changed common behaviour')
  results.push({engine,patterns,command,same:data[0]})
 }
 const two=['sweep','pulse']
 await match('drive',kinds,'加速24帧','speed boost',s=>s.run('a',24))
 await match('jump',kinds,'向右并跳15帧','vx vy jumps',s=>s.run('ra',15))
 await match('fly',kinds,'向右加速24帧','x y z speed',s=>s.run('ra',24))
 await match('traverse',kinds,'向前25帧','z speed fuel spent',s=>s.run('u',25))
 await match('survive',kinds,'追第一枚金光','gold shield speed recharge',s=>s.until(b=>b.score===1,b=>{
   const c=b.cores.find(v=>v.kind==='gold')
   return toward(c.x-b.x,c.y-b.y,4)
 }))
 assert.equal(results.at(-1).same.shield,1)
 await match('sport',two,'原地按住12帧','phase power shots',s=>s.run('a',12))
 await match('settle',two,'首种建筑右侧建住宅','population score',s=>s.taps('aarada'))
 const vertical=[]
 for(const pattern of two)vertical.push((await scene('settle',pattern)).taps('aauada').population)
 assert.deepEqual(vertical,[1,0])
 const sales=two.map(p=>cases.find(c=>c.engine==='workshop'&&c.pattern===p).A.observed)
 assert.deepEqual(sales[0],sales[1])
 results.push({engine:'workshop',patterns:two,command:'分别备好两份货，再交第一笔大单',same:sales[0]})
 return {results,vertical}
}
