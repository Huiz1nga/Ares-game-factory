import test from 'node:test'
import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import {createScene} from '../index.mjs'
import {makeDriver,createGestures,firstStep,controlScheme,decisionFor,explainFeel,makeDemo} from '../adapter.mjs'
import {advanceClock,clockRate} from '../../../../studio/forge/runtime.mjs'
const cfg=(pattern,changes)=>({engine:'expedition',pattern,world:'ink',feel:'flow',difficulty:'normal',target:5,seed:42,...changes})
function rig(c){
  const game=createScene(c),tap=createGestures(c)
  const now=()=>game.snapshot()
  const step=(k={})=>{game.step(1/60,k);return now()}
  function until(fn,key={},n=600){
    let s=now()
    for(let i=0;i<n&&!fn(s);i++)s=step(key)
    assert.ok(fn(s),'超时 '+s.event+' '+s.tick)
    return s
  }
  function go(p){
    assert.ok(tap.tap(p.x,p.y,now()))
    for(let i=0;tap.pending()&&i<550;i++)step(tap.step(now())||{})
    assert.equal(tap.pending(),false)
    return now()
  }
  function bank(){go(now().home);return until(s=>s.load===0)}
  return {game,tap,go,now,step,until,bank}
}

test('可去掉导出单独加载，首帧、配置校验和公开快照相互独立',async()=>{
  const source=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(source,/\b(import|fetch|eval|window|document|WebSocket)\s*[(.]/)
  const from=async text=>import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'))
  const module=await from(source)
  assert.deepEqual(Object.keys(module),['createScene'])
  const factory=(await from(source.replace('export ','')+';export default createScene')).default
  const gestures=(await from('export '+createGestures.toString())).createGestures
  for(const p of ['sweep','switch','pulse']){
    const c=Object.freeze(cfg(p)),g=factory(c),start=g.snapshot()
    assert.equal(start.status,'playing');assert.equal(start.score,0);assert.equal(start.tick,0)
    const changed=g.snapshot()
    changed.sites[0].state='spent';changed.vents[0].used=true;changed.home.x=800;changed.reefs[0].r=999
    assert.deepEqual(g.snapshot(),start)
    assert.deepEqual(gestures(c).pending(),false)
    assert.ok(firstStep(c));assert.deepEqual(controlScheme(c).slice(-1),[true])
    assert.deepEqual(Object.keys(decisionFor(c)),['prompt','move','cost','alternative'])
    assert.ok(explainFeel(c).how);assert.ok(makeDemo(c).guide)
  }
  for(const v of [{seed:0},{seed:10000},{seed:4.1},{world:''},{engine:'other'},{difficulty:'max'},{pattern:''},{feel:0},{target:9}])
    assert.throws(()=>factory(cfg('sweep',v)),TypeError)
  for(const fn of [createGestures,firstStep,controlScheme,decisionFor,makeDemo,explainFeel])assert.equal(fn({engine:'other'}),null)
})

test('同一组按键，三个手感在默认及六种节奏下末位置有别，世界不改变物理',()=>{
  for(const pattern of ['sweep','switch','pulse'])for(const tempo of ['standard','steady','quick','relaxed','watch','think','strike']){
    const positions=new Set()
    for(const feel of ['snap','flow','weight']){
      const readings=[]
      for(const world of ['alpine','ink','dusk','neon']){
        const c=cfg(pattern,{feel,world,tempo}),g=createScene(c),demo=makeDemo(c)
        let debt=0
        for(let t=0;t<demo.frames;t++){
          const k=demo.keys(t),rate=clockRate(c,Object.values(k).some(Boolean),0)
          debt=advanceClock(debt,rate/60,h=>g.step(h,k))
        }
        readings.push(demo.metric(g.snapshot()))
      }
      assert.equal(new Set(readings).size,1);positions.add(readings[0])
    }
    assert.equal(positions.size,3,pattern+' '+tempo+' '+[...positions])
  }
})

test('回船只蹭过圈能补氧，货未交。再次停留 48 帧后确实扩包增氧',()=>{
  const a=rig(cfg('sweep')),first=a.now()
  let s=a.go(first.sites[0])
  assert.equal(s.score,0);assert.equal(s.load,1)
  s=a.go(s.home);assert.equal(s.dock,2);assert.equal(s.air,s.maxAir) // 抵达帧和手势松键帧
  s=a.until(s=>!s.atCamp,{down:true})
  assert.equal(s.score,0);assert.equal(s.dock,0);assert.equal(s.load,1)
  a.go(s.home)
  s=a.until(s=>s.dock===47)
  assert.equal(s.saved,0)
  const end=a.step()
  assert.equal(end.score,1);assert.equal(end.capacity,first.capacity+1)
  assert.ok(end.maxAir>first.maxAir);assert.equal(end.sites[0].state,'spent')
})

test('重贝占两格。超载拒绝，海底耗氧更快，入库取舍可观察',()=>{
  const c=cfg('sweep'),a=rig(c),b=rig(c)
  const one=a.go(a.now().sites[0]),two=b.go(b.now().sites[3])
  assert.equal(one.load,1);assert.equal(two.load,2)
  assert.ok(two.airRate>one.airRate);assert.ok(two.air<one.air)
  assert.equal(a.bank().score,1);assert.equal(b.bank().score,2)
  const t=rig(c)
  t.go(t.now().sites[3])
  const refused=t.go(t.now().sites[7]);assert.equal(refused.event,'full')
  assert.equal(refused.load,2);assert.equal(refused.sites[7].state,'ready')
})

test('日月可以分趟寄存，先交一色零分。两色同趟少一次往返',()=>{
  const c=cfg('switch'),a=rig(c),b=rig(c)
  for(const g of [a,b])g.go(g.now().sites[0])
  const stored=a.bank()
  assert.equal(stored.score,0);assert.equal(stored.stock.sun+stored.stock.moon,1)
  assert.ok(stored.upgraded)
  for(const g of [a,b])g.go(g.now().sites[3])
  const x=a.bank(),y=b.bank()
  assert.equal(x.score,1);assert.equal(y.score,1)
  assert.equal(x.returns,2);assert.equal(y.returns,1)
  assert.ok(x.tick>y.tick);assert.deepEqual(x.stock,{sun:0,moon:0})
})

test('同一侧闭贝立即撬开较快但多耗氧，等潮后再出发可多得一珠',()=>{
  const c=cfg('pulse'),a=rig(c),b=rig(c)
  const p=a.now().sites.find(v=>v.shut&&!v.deep&&Math.abs(v.x-480)<250)
  const forced=a.go(p)
  b.until(s=>!s.sites[p.id].shut)
  const lit=b.go(p)
  assert.equal(forced.pried,1);assert.equal(lit.openPicks,1)
  assert.ok(forced.air<lit.air-1.5)
  assert.ok(forced.tick<lit.tick);assert.equal(a.bank().score,1);assert.equal(b.bank().score,2)
  const q=rig(c)
  const f=q.until(s=>s.y>340,{down:true}),later=q.step()
  assert.equal(Math.sign(f.current),f.openSide);assert.notEqual(f.x,later.x)
})

test('气泉单趟一次，满氧有上限。缺氧救回保留旧货，新货落回原位',()=>{
  const a=rig(cfg('sweep'))
  a.go(a.now().sites[0]);const bank=a.bank()
  const before=a.go(a.now().sites[1])
  const bubble=a.go(before.vents[0])
  assert.equal(bubble.bubbles,1);assert.ok(bubble.vents[0].used)
  assert.ok(bubble.air>before.air&&bubble.air<=bubble.maxAir)
  const back=a.until(s=>s.rescues===1,{down:true},800)
  assert.equal(back.bubbles,1);assert.equal(back.dropped,1);assert.equal(back.penalty,4)
  assert.ok(back.atCamp);assert.equal(back.sites[1].state,'ready')
  assert.equal(back.score,bank.score);assert.ok(back.vents.every(v=>!v.used))
})

test('礁柱不能穿过，触点能绕开。点空、抢占、跳帧和结算均不遗留采集',()=>{
  const a=rig(cfg('sweep'))
  a.go(a.now().sites[0])
  const hit=a.until(s=>s.collisions>0,{down:true})
  assert.ok(Math.hypot(hit.x-hit.reefs[0].x,hit.y-hit.reefs[0].y)>=hit.reefs[0].r-.001)
  for(const p of [hit.reefs[0],{x:0,y:90-80},{x:0,y:513},{x:NaN,y:99}])assert.equal(a.tap.tap(p.x,p.y,hit),false)
  assert.ok(a.tap.tap(480,146,hit));a.tap.clear();assert.equal(a.tap.pending(),false)
  assert.ok(a.tap.tap(480,146,hit));a.step();assert.equal(a.tap.step(a.now()),null);assert.ok(!a.tap.pending())
  const s=a.go(hit.home);assert.ok(s.dock>0)
  const end=a.until(s=>s.status==='lost',{},5000)
  assert.ok(!a.tap.tap(490,142,end));assert.ok(!a.tap.pending())
})

test('32 种全程按住的键位组合，包括静置，三玩法均无法记分',()=>{
  for(const pattern of ['sweep','switch','pulse'])for(let mask=0;mask<32;mask++){
    const c=cfg(pattern,{difficulty:'easy',target:3})
    const g=createScene(c),n=g.snapshot().seconds*60
    const key=Object.fromEntries(['left','right','up','down','action'].map((k,i)=>[k,Boolean(mask&1<<i)]))
    for(let t=0;t<n;t++)g.step(1/60,key)
    const s=g.snapshot();assert.equal(s.score,0);assert.equal(s.status,'lost')
  }
})

test('不采集、不移动均不能完成；正常行进只使用公开按键',()=>{
  for(const pattern of ['sweep','switch','pulse'])for(const mode of ['normal','noAction','noMove']){
    const c=cfg(pattern),g=createScene(c),drive=makeDriver(c)
    let s=g.snapshot()
    while(s.status==='playing'){
      const k=drive(s,s.tick)
      assert.ok(Object.keys(k).every(x=>['left','right','up','down','action'].includes(x)))
      g.step(1/60,mode==='noAction'?{...k,action:false}:mode==='noMove'?{action:k.action}:k)
      s=g.snapshot()
    }
    assert.equal(s.status,mode==='normal'?'won':'lost')
    if(mode!=='normal')assert.equal(s.score,0)
  }
})
