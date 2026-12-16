// 只运行原创、无依赖的合成对照。所有参数均从研究卡读取。
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {choiceEdge, dockStep, gradeBeat, offerLot, planBudget, queuePressure, turnStep, walkable} from './mechanics.mjs'

const db = JSON.parse(readFileSync(new URL('records.json', import.meta.url)))
const params = Object.fromEntries(db.recipes.map(r => [r.id, r.webParams]))
const seen = new Set()
const eq = assert.deepEqual
const near = (a,b) => assert.ok(Math.abs(a-b) < 1e-8, a+' ≠ '+b)
const series = n => Array.from({length:n}, (_,i)=>i)
const clamp = (n,lo,hi) => Math.max(lo, Math.min(n,hi))
function probe(id, run) {
  assert.ok(Object.hasOwn(params, id) && !seen.has(id), id)
  seen.add(id)
  test(id, () => run(params[id]))
}

probe('step-pulse', p => {
  let links = 2, held = 0, log = []
  for (let t=1; t<=20; t++) {
    if (links) {
      if (t % p.chainTicks === 0) { links--; log.push(['机关',t]) }
    } else if (++held % p.repeatTicks === 0) log.push(['走',t])
  }
  eq(log,[['机关',5],['机关',10],['走',20]])
})
probe('speculative-save', p => {
  let save = {pos:1, seed:2}, writes=0
  function land(commit) {
    const next = {pos:save.pos+1, seed:save.seed+1}
    if (commit && writes < p.commitCount) { save=next; writes++ }
    return next
  }
  eq(land(false),land(false))
  eq(save,{pos:1,seed:2})
  land(true); land(true)
  eq([save,writes],[{pos:2,seed:3},1])
})
probe('solution-budget', p => {
  const replay = seq => seq.reduce((x,v)=>x+v,0) === 9
  eq(['easy','normal','hard'].map(d=>planBudget(p,d,Array(9).fill(1),replay)),[13,11,9])
  eq(planBudget(p,'normal',[1,-1],replay),null)
  for (let n=0; n<80; n++) {
    const moves = [...Array(9).fill(1), ...Array(n).fill([-1,1]).flat()]
    assert.ok(planBudget(p,'hard',moves,replay) >= moves.length)
  }
})
probe('reverse-footing', p => {
  const valid = row => series(p.supportCells).every(i=>row[i+1]==='.')
  eq(['G..','G.#','G#.','G.'].map(valid),[true,false,false,false])
})
probe('search-cap', p => {
  function run(total, win) {
    let tried=0, frames=0
    while (tried < Math.min(total,p.totalNodes)) {
      const end=Math.min(total,p.totalNodes,tried+p.perTick)
      frames++
      while (tried < end) if (++tried===win) return ['解',frames]
    }
    return [tried < total ? '未知':'无解',frames]
  }
  eq(run(3201,3201),['未知',20])
  eq(run(3201,3200),['解',20])
  eq(run(0,1),['无解',0])
})
probe('merge-lock', p => {
  function settle(line) {
    const out=[]
    for (const rank of line) {
      const last=out.at(-1)
      if (last?.rank===rank && last.used<p.mergeLimit) { last.rank++; last.used++ }
      else out.push({rank,used:0})
    }
    return out.map(x=>x.rank)
  }
  eq(settle([1,1,2]),[2,2])
  eq(settle(settle([1,1,2])),[3])
  eq(settle([1,1,1,1]),[2,2])
})
probe('supply-on-move', p => {
  const run = actions => actions.reduce((seed,moved)=>seed+(moved?p.drawsPerMove:0),12)
  eq(run([...Array(10).fill(false),true]),run([true]))
  eq(run([true]),13)
})
probe('history-fork', p => {
  const history=[]
  let cursor=0
  function append(value) {
    history.splice(cursor)
    history.push(value)
    if (history.length>p.historyCap) history.shift()
    cursor=history.length
  }
  append(1); append(2); cursor--; append(3)
  eq(history,[1,3]); eq(cursor,history.length)
  series(32).forEach(append)
  eq([history[0],cursor],[8,24])
})
probe('one-visit', p => {
  const seen = new Map()
  function claim(key) {
    const n=seen.get(key) ?? 0
    if(n>=p.visitCap) return 0
    seen.set(key,n+1)
    return 1
  }
  eq(['a','a','b'].map(claim),[1,0,1])
  seen.clear(); eq(claim('a'),1)
})
probe('fallback-edge', p => {
  function route(nodes) {
    let current=0
    for (let n=0; n<=p.hopCap; n++) {
      const [visible,...next]=nodes[current]
      if (visible) return current
      if (next.length!==p.fallbackEdges) return '返回'
      current=next[0]
    }
    return '返回'
  }
  eq(route([[0,1],[1]]),1)
  eq(route([[1,1],[1]]),0)
  eq(route([[0,0]]),'返回')
  eq(route([[0]]),'返回')
})
probe('choice-token', p => {
  let revision=0, coins=5
  function choose(ver, index) {
    if (ver!==revision || !Number.isInteger(index) || index<0 || index>=2) return
    revision+=p.commitsPerRevision
    coins--
  }
  choose(0,2); choose(0,-1); eq(coins,5)
  choose(0,1); choose(0,1); eq([revision,coins],[1,4])
})
probe('branch-memory', p => {
  const state={page:0, balance:5, flags:[]}
  const history=[]
  for (const i of series(5)) {
    state.page++; state.balance--; state.flags.push(i)
    history.push(structuredClone(state))
    if(history.length>p.states) history.shift()
  }
  eq(history[0],{page:2,balance:3,flags:[0,1]})
})
probe('release-to-select', p => {
  let state=null, count=0
  for(const pressed of [...Array(31).fill(true),false,true,true]) {
    state=choiceEdge(p,state,pressed)
    count+=Number(state.accepted)
    if(state.age<=31) eq(count,0)
  }
  eq(count,1)
  eq(choiceEdge(p,{age:7,armed:true},true).accepted,false)
  eq(choiceEdge(p,{age:8,armed:true},true).accepted,true)
})
probe('shared-return', p => {
  const pay=(a,b)=>[b*p.benefit-a*p.cost,a*p.benefit-b*p.cost]
  eq([pay(1,1),pay(1,0),pay(0,1),pay(0,0)],[[1,1],[-2,3],[3,-2],[0,0]])
})

probe('stall-cost', p => {
  let n=0, coins=15
  const quote=()=>p.baseCoins+p.stepCoins*n
  eq(quote(),quote())
  while(coins>=quote()) { coins-=quote(); n++ }
  eq([n,coins,quote()],[2,0,12])
})
probe('weight-haul', p => {
  const pay=t=>['heavy','light'].map(tag=>p[tag+'PxS']*t>=180?p[tag+'Points']:0)
  eq(pay(1.5),[0,2]); eq(pay(2),[5,2])
})
probe('fresh-batch', p => {
  const price=t=>Math.round(10*(1-(1-p.floorRatio)*clamp((t-p.freeSeconds)/p.decaySeconds,0,1)))
  eq([3,6,9,12].map(price),[10,7,4,4])
  for (const hz of [30,60,120]) eq(price(6*hz/hz),7)
})
function queue(p, ticks, count, state=0) {
  for (let t=0; t<ticks; ++t) state=queuePressure(p,state,count)
  return state
}
probe('queue-grace', p => {
  let state=queue(p,240,5)
  state=queue(p,60,4,state); eq(state,120)
  eq(queue(p,239,5,state),359)
  eq(queue(p,240,5,state),360)
  eq(queue(p,100,0,360),360)
  eq(queue(p,100,0,state),0)
})
probe('queue-upgrade', p => {
  const q=params['queue-grace']
  const capacity={...q,capacity:q.capacity+p.capacityGain}
  const grace={...q,failTicks:q.failTicks+p.graceGainTicks}
  const survives=(count,secs)=>[capacity,grace].map(a=>queue(a,secs*60,count)<a.failTicks)
  eq(survives(5,10),[true,false])
  eq(survives(7,8),[false,true])
})
probe('market-lot', p => {
  const start=Object.freeze({stock:4,demand:5,coins:0,reach:0})
  assert.equal(offerLot(p,start,'select'),start)
  eq(offerLot(p,start,'bulk'),{stock:0,demand:3,coins:8,reach:1})
  for (let stock=0; stock<8; ++stock) for (let demand=0; demand<10; ++demand) {
    const next=offerLot(p,{...start,stock,demand},'select')
    eq(next.coins,stock>=2&&demand>=6?10:0)
    assert.ok(next.stock>=0&&next.demand>=0)
  }
})
probe('market-reach', p => {
  const regen=(rank,t)=>Math.min(p.maxDemand,t*(p.basePerSec+rank*p.perRankSec))
  eq([regen(0,6),regen(2,6),regen(2,12)],[3,6,8])
})
probe('route-quote', p => {
  const total=(length,water)=>length*p.landCoins+water*p.waterExtra
  const offer=(length,water,cash=17)=>cash<total(length,water)?cash:cash-total(length,water)
  eq([total(8,0),total(6,1),offer(8,0),offer(6,1)],[16,18,1,17])
})
probe('dock-once', p => {
  function unload(dist,speed,n) {
    let state=null, paid=0
    for(let i=0;i<n;i++){
      state=dockStep(p,state,dist,speed)
      if(state.deliver) paid++
    }
    return paid
  }
  let state=null
  for(let i=0;i<24;++i) state=dockStep(p,state,0,0)
  eq(dockStep(p,state,0,20).paid,true)
  eq(dockStep(p,state,15,0).paid,false)
  eq([unload(-12,7,24),unload(12,0,48),unload(0,8,60),unload(13,0,48),unload(0,0,23)],[1,1,0,0,0])
})
probe('dock-score', p => {
  const score=(x,late)=>p.base+Math.max(0,p.accuracy-Math.abs(x))+Math.max(0,p.onTime-Math.max(0,late)*p.latePerSec)
  eq([score(3,2),score(-3,2),score(0,-8),score(20,20)],[35,35,42,20])
})

probe('turn-quota', p => {
  const turn=actions=>{
    let n=0
    for (const a of actions) {
      if (a==='end' && n>=p.minMoves) return [n,'stop']
      if (['move','wait'].includes(a)) n++
      if (n>=p.maxMoves) return [n,'auto']
    }
    return [n,'open']
  }
  eq(turn(['end','invalid']),[0,'open'])
  eq(turn(['wait','end']),[1,'stop'])
  eq(turn(['move','move','move','move']),[3,'auto'])
})
probe('corner-pass', p => {
  const check=(a,b,dst)=>Boolean(dst && a+b>=p.clearSides)
  for(const a of [0,1]) for(const b of [0,1]) for(const dst of [0,1])
    eq(check(a,b,dst),Boolean(a*b*dst))
})
probe('terrain-price', p => {
  const total=path=>path.reduce((n,cell)=>n+(cell==='d'?p.diagonal:p.straight)*(cell==='m'?p.mudFactor:1),0)
  eq([total(['m','m','.']),total(Array(5).fill('.')),total(['d','.'])],[70,50,24])
})
probe('reachable-budget', p => {
  const board=['.#.','...']
  eq(walkable(p,board,0).has(2),false)
  eq(walkable({moveSteps:4},board,0).get(2),4)
  // 穷举 3×3 小盘的所有障碍，用逐步扩张集合独立核对可达性。
  for(let mask=0;mask<512;mask++) {
    const rows=series(3).map(y=>series(3).map(x=>mask&(1<<(3*y+x))?'#':'.').join(''))
    const allowed=i=>rows[Math.floor(i/3)][i%3]!== '#'
    const near=(a,b)=>Math.abs(a%3-b%3)+Math.abs(Math.floor(a/3)-Math.floor(b/3))<=1
    let reached=allowed(0)?[0]:[]
    for(let n=0;n<4;n++){
      eq([...walkable({moveSteps:n},rows,0).keys()].sort(),reached)
      reached=series(9).filter(i=>allowed(i)&&reached.some(j=>near(i,j)))
    }
  }
})
probe('cell-center', p => {
  const w=p.cellPx, dx=(960-p.columns*w)/2, dy=(540-p.rows*w)/2
  const at=(x,y,k)=>{
    const u=Math.floor((x/k-dx)/w), v=Math.floor((y/k-dy)/w)
    return (u>=0&&u<p.columns&&v>=0&&v<p.rows)?[u,v]:null
  }
  eq([dx,dy],[48,54])
  for(const k of [0.5,1,1.5]) for(let x=0;x<p.columns;x++) for(let y=0;y<p.rows;y++)
    eq(at(k*(dx+(x+0.5)*w),k*(dy+(y+0.5)*w),k),[x,y])
  eq(at(0,0,1),null); eq(at(912,486,1),null)
})
probe('flock-bands', p => {
  const mode=(d,id)=>d<p.nearPx?(id%2?1:-1):d<p.farPx?'follow':'own'
  eq([0,12,36,60].map(d=>mode(d,1)),[1,1,'follow','own'])
  eq(mode(0,2),-mode(0,1))
})
probe('shortcut', p => {
  // 水平巷道，比较中心线离门框的距离与身体半径。
  const route=gap=>{
    const points=[0,1,2,3,4], keep=[0]
    while(keep.at(-1)!==4){
      const from=keep.at(-1)
      const next=points.filter(x=>x>from && (gap>=p.clearancePx || from>=2 || x<=2)).at(-1)
      assert.ok(next>from)
      keep.push(next)
    }
    return keep
  }
  eq(route(10),[0,4]); eq(route(7),[0,2,4])
})
probe('safe-bend', p => {
  const movement=(delta,before,after)=>before&&after ? Math.min(delta*p.fraction,p.maxCellRatio):0
  eq([movement(1,true,true),movement(1,false,true),movement(1,true,false)],[0.2,0,0])
  near(movement(0.2,true,true),0.07)
})
probe('beat-grade', p => {
  const judge=x=>gradeBeat(p,[200],new Set(),200+x)?.grade ?? 'miss'
  for(const sign of [-1,1]) eq([45,46,100,101].map(x=>judge(sign*x)),['tight','ok','ok','miss'])
  const hits=new Set()
  const result=gradeBeat(p,[100,200],hits,150)
  eq(result,{index:0,grade:'ok',deltaMs:50})
  hits.add(result.index); eq(hits.size,1)
  eq(gradeBeat(p,[100,200],hits,200).index,1)
  eq(gradeBeat(p,[100],hits,101),null)
})
probe('weighted-rate', p => {
  const rate=(tight,ok,total)=>total?(tight*p.perfectWeight+ok*p.okWeight)/total:null
  eq(rate(2,1,4),0.65); eq(rate(0,0,0),null)
})
probe('audio-horizon', p => {
  let cursor=0, generation=1
  const target=[50,125], events=[]
  for(const t of [0,p.pollMs,2*p.pollMs,4*p.pollMs]) {
    while(cursor<target.length && target[cursor]<=t+p.aheadMs)
      events.push({generation,time:target[cursor++],scheduled:t})
  }
  eq(events.map(e=>[e.scheduled,e.time]),[[0,50],[40,125]])
  generation++
  eq(events.filter(e=>e.generation===generation),[])
})
probe('beat-subdivide', p => {
  const ms=(steps,bpm)=>60000*steps/(bpm*p.subdivisions)
  eq(ms(8,p.bpm),2400); eq(ms(11,110),3000)
})
probe('weak-swing', p => {
  const time=i=>(i+(i%2)*p.delayRatio)*250
  eq([0,1,2,16].map(time),[0,280,500,4000])
})
probe('tempo-tail', p => {
  const beats=(from,to)=>((Math.min(0,to)-Math.min(0,from))*p.oldBpm+
                         (Math.max(0,to)-Math.max(0,from))*p.newBpm)/60000
  near(beats(0,100),0.15); near(beats(-100,100),0.35)
  for(let split=-100; split<=100; split++) near(beats(-100,split)+beats(split,100),beats(-100,100))
})
probe('tempo-ramp', p => {
  const width=(n,visible=500)=>Math.min(visible,p.startMs+(p.endMs-p.startMs)*clamp(n/p.rampSteps,0,1))
  eq([0,4,8,12].map(n=>width(n)),[360,280,200,200]); eq(width(0,150),150)
})
probe('phrase-grid', p => {
  const slots=Array(p.steps).fill(null)
  const edit=lane=>{ if (lane>=0 && lane<p.lanes) slots[2]=lane }
  edit(0); const before=[...slots]
  edit(2); edit(3)
  eq(slots.filter((s,i)=>s!==before[i]),[2])
  eq(slots.filter(s=>s!==null).length,1); eq(slots.length,8)
})

probe('repeat-turn', p => {
  const log=change=>{
    let state=null
    return series(27).filter(i=>{
      state=turnStep(p,state,i>=change?-1:1)
      return state.step!==0
    })
  }
  eq(log(99),[0,18,26]); eq(log(17),[0,17])
})
probe('press-hysteresis', p => {
  let active=false, edges=[]
  for(const x of [0,0.6,0.57,0.6,0.36]){
    const next=active?x>p.up:x>=p.down
    if (active!==next) edges.push(next)
    active=next
  }
  eq(edges,[true,false])
})
probe('tap-or-hold', p => {
  const run=n=>{
    const out=[]
    for (let i=1;i<=n;i++) if (i===p.holdTicks) out.push('hold')
    if (n>0&&n<p.holdTicks) out.push('tap')
    return out
  }
  eq([0,20,21,60].map(run),[[],['tap'],['hold'],['hold']])
})
probe('stick-deadzone', p => {
  const norm=d=>clamp((d/p.radiusPx-p.deadRatio)/(1-p.deadRatio),0,1)
  near(norm(8),0); near(norm(29),0.5); near(norm(65),1); eq(norm(0),0)
})
probe('speed-bounds', p => {
  const change=(speed,steps)=>clamp(speed*p.ratio**steps,p.lowPxS,p.highPxS)
  near(change(change(150,1),-1),150)
  eq([change(150,100),change(150,-100)],[270,90])
})
probe('camera-frame', p => {
  const step=(offset,predicted)=>{
    const quiet=480*p.quietWidth, bound=480*p.hardWidth
    const follow=Math.abs(offset)<=quiet?0:0.08*predicted
    return clamp(follow,offset-bound,offset+bound)
  }
  eq(step(70,500),0)
  for (const sign of [-1,1]) near(Math.abs(sign*400-step(sign*400,-sign*120)),364.8)
})
probe('world-heading', p => {
  const project=yaw=>[Math.sin(yaw*p.yawGain),-Math.cos(yaw*p.yawGain)]
  eq(project(Math.PI/2),project(0))
  eq(project(0),[0,-1])
})
probe('camera-halftime', p => {
  const remain=(half,hz)=>series(Math.round(0.3*hz)).reduce(x=>x*2**(-1000/hz/half),1)
  for(const hz of [30,60,120]) {
    near(remain(p.positionMs,hz),1/8)
    near(remain(p.headingMs,hz),1/4)
  }
})

test('每条研究卡都绑定一项独立试验',()=>eq([...seen].sort(), db.recipes.map(r=>r.id).sort()))

// 组合复验只覆盖数据接口与交互条件，不代表六份创意已做成场景。
test('组合索引可解析，六个方向均有原创函数', async () => {
  const models=await import('./mechanics.mjs')
  eq(db.bundles.map(b=>b.track).sort(),Object.keys(db.tracks).sort())
  for (const bundle of db.bundles) {
    assert.ok(bundle.rules.every(id=>seen.has(id)) && bundle.state==='proposal')
    assert.ok(bundle.rules.some(id=>Object.hasOwn(db.testedModels,id)))
  }
  for (const [id,name] of Object.entries(db.testedModels)) {
    assert.ok(seen.has(id) && typeof models[name]==='function')
  }
})
test('连续输入切到选择面板后，首个有效确认才允许交易', () => {
  const run=frames=>{
    let state=null
    let market={stock:8,demand:5,coins:0,reach:0}
    for(const pressed of frames) {
      state=choiceEdge(params['release-to-select'],state,pressed)
      if(state.accepted) market=offerLot(params['market-lot'],market,'bulk')
    }
    return market.coins
  }
  const inherited=Array(120).fill(true)
  eq(run(inherited),0)
  eq(run([...inherited,false,true,...inherited]),8)
})
test('巡航下限高于卸货阈值，独立制动才允许停靠', () => {
  const cruise=params['speed-bounds'].lowPxS, dock=params['dock-once']
  assert.ok(cruise>=dock.speedPxS)
  const unload=brake=>{
    let speed=cruise, state=null
    for(let i=0; i<60; i++) {
      speed=brake?Math.max(0,speed-3):cruise
      state=dockStep(dock,state,0,speed)
      if(state.deliver) return true
    }
    return false
  }
  eq([unload(false),unload(true)],[false,true])
})
test('低帧率也逐事件消费，重放同一拍点序列', () => {
  const p=params['beat-grade']
  const {bpm,subdivisions}=params['beat-subdivide']
  const notes=series(8).map(i=>(i+1)*60000/bpm/subdivisions)
  const events=notes.map((t,i)=>t+[-100,-45,0,46,101,1,-50,12][i])
  function run(hz) {
    const consumed=new Set(), log=[]
    let cursor=0
    for(let frame=0; frame<=3*hz; ++frame)
      while(cursor<events.length && events[cursor]*hz<=frame*1000){
        const hit=gradeBeat(p,notes,consumed,events[cursor++])
        if(!hit) continue
        consumed.add(hit.index)
        log.push(hit)
      }
    return log
  }
  eq(run(30),run(120))
  eq(run(60).map(x=>x.index),[0,1,2,3,5,6,7])
})
