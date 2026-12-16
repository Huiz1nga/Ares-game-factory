import test from 'node:test'
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {readFileSync} from 'node:fs'
import {wrapAftermath,aftermathFor} from './index.mjs'
import {keys,play,replay} from './play.mjs'
import {configFor,factory,branches,samples} from './examples.mjs'
const dt=1/60
const fire=(s,m,n=1)=>{for(let i=0;i<n;i++)s.step(dt,keys(m))}
const fixtures=JSON.parse(readFileSync(new URL('replays.json',import.meta.url),'utf8'))
function bookkeeping({aftermath:a}){
 assert.ok(Number.isInteger(a.balance)&&a.balance>=0&&a.balance<=2)
 assert.equal(1+a.earned-a.spent,a.balance)
}
test('默认、其它 challenge、空配置原样透传，不能暗开不支持的分支',()=>{
 const stub={token:1}
 let seen
 const build=wrapAftermath(c=>{seen=c;return stub})
 for(const challenge of [undefined,'','guest','decision','budget',true,null]){
  const raw=Object.freeze({...configFor('deck.sweep'),challenge})
  assert.equal(build(raw),stub)
  assert.equal(seen,raw)
 }
 assert.equal(build(null),stub)
 for(const k of ['settle.sweep','workshop.pulse','story.sweep','workshop.sweep','tactics.switch','expedition.pulse','deck.bad']){
   assert.equal(aftermathFor(configFor(k)),null)
   assert.throws(()=>build(configFor(k)),RangeError)
 }
 assert.equal(aftermathFor({engine:'deck',pattern:'pulse',target:4}),null)
})
test('各分支两条路线可达，跨种子、手感、难度、目标',async t=>{
 let n=0
 const modes=['ink','neon','dusk','alpine']
 for(const key of branches){
  const create=await factory(key.split('.')[0]),build=wrapAftermath(create)
  for(const seed of [1,42,813,3507,9999])for(const difficulty of ['easy','normal','hard'])
  for(const feel of ['weight','snap','flow'])for(const target of [3,5,7]){
   const cfg=Object.freeze({...configFor(key,seed),world:modes[(n/2)%4],difficulty,feel,target})
   const a=play(build,cfg,'save'),b=play(build,cfg,'spend')
   assert.ok(!isDeepStrictEqual(a.tape,b.tape))
   for(const r of [a,b]){
    assert.equal(r.state.status,'won',JSON.stringify(cfg))
    assert.equal(r.state.score,target)
    assert.equal(r.state.aftermath.blocked,0)
    assert.equal(r.state.goal.complete,true)
    bookkeeping(r.state)
    n++
   }
  }
 }
 t.diagnostic(n+' solved via step only')
})
test('双局同尾段按键分叉、普通局两侧都通过、超支会保留操作机会',async t=>{
 assert.deepEqual(JSON.parse(JSON.stringify(await samples())),fixtures)
 for(const {key,config,traces,example} of fixtures){
  const create=await factory(config.engine),build=wrapAftermath(create),g=build(config)
  const initial=g.snapshot()
  const counter=traces.at(-1)
  for(const [m,n] of counter.tape)fire(g,m,n)
  const s=g.snapshot()
  assert.equal(s.status,'playing')
  assert.equal(s.aftermath.blocked,1)
  const guard=g.snapshot().aftermath
  assert.ok(guard.last.denied)
  guard.locked.length=0;guard.last.denied=false
  assert.deepEqual(g.snapshot(),s)
  assert.equal(example.paths[1].after.blocked,1)
  assert.equal(example.paths[0].after.blocked,0)
  assert.equal(example.paths[1].before.blocked,0)
  g.reset()
  assert.deepEqual(g.snapshot(),initial)
  const r=traces[0]
  for(const [m,n] of r.tape)fire(g,m,n)
  const won=g.snapshot()
  fire(g,31,8)
  assert.deepEqual(g.snapshot(),won,key)
  assert.deepEqual(won,replay(build,config,r.tape))
  t.diagnostic(key+' blocked '+s.aftermath.last.name+' at frame '+s.aftermath.last.frame)
 }
})
test('工位滑行中预约，末帧换价或取消。长按不重扣，没钱添炉不收费',async()=>{
 const build=wrapAftermath(await factory('workshop'))
 const c=configFor('workshop.switch',24)
 const make=()=>{
  const g=build(c)
  fire(g,1|16);fire(g,0,12)
  assert.equal(g.snapshot().aftermath.spent,0)
  assert.equal(g.snapshot().event,'blocked')
  g.reset()
  for(const [m,n] of fixtures.find(r=>r.key==='workshop.switch').example.paths[1].prior)fire(g,m,n)
  assert.equal(g.snapshot().aftermath.balance,0)
  return g
 }
 const g=make()
 fire(g,18)
 assert.equal(g.snapshot().pending,true)
 fire(g,16,19)
 assert.equal(g.snapshot().pending,false)
 assert.equal(g.snapshot().aftermath.blocked,1)
 assert.equal(g.snapshot().level,0)
 const h=make()
 fire(h,18);fire(h,1);fire(h,0,15)
 assert.equal(h.snapshot().aftermath.blocked,0)
 assert.equal(h.snapshot().selected,2)
 for(const [m,denied] of [[8,0],[4,1]]){
  const w=make()
  fire(w,1);fire(w,0,12)
  fire(w,16);fire(w,0)
  fire(w,18|4);fire(w,0,9);fire(w,m)
  const result=w.snapshot()
  assert.equal(result.aftermath.blocked,denied)
  assert.equal(result.goods,denied)
  assert.equal(result.rejected,0)
  assert.equal(result.aftermath.balance,1-denied)
 }
})
test('超预算报价被顾客拒绝仍占一格，低价交易恢复，超上限不累积',async()=>{
 const create=await factory('workshop')
 let seed=1
 while(create(configFor('workshop.switch',seed)).snapshot().order.budget!==4)seed++
 const g=wrapAftermath(create)(configFor('workshop.switch',seed))
 for(const m of [16,2,16,2,20]){fire(g,m);fire(g,0,12)}
 const s=g.snapshot()
 assert.equal(s.rejected,1)
 assert.equal(s.aftermath.balance,0)
 assert.equal(s.goods,1)
 fire(g,20);fire(g,0)
 assert.equal(g.snapshot().aftermath.blocked,1)
 fire(g,24);fire(g,0)
 assert.equal(g.snapshot().aftermath.balance,1)
 assert.equal(g.snapshot().score,1)
 const board=wrapAftermath(await factory('tactics'))(configFor('tactics.sweep',24))
 fire(board,18);fire(board,0);fire(board,16)
 assert.equal(board.snapshot().aftermath.waste,1)
})
test('当帧采深贝后缺氧，回船时原地掉货，已付储备不退',async()=>{
 const config=configFor('expedition.sweep',24)
 const g=wrapAftermath(await factory('expedition'))(config)
 const prior=fixtures.find(r=>r.key==='expedition.sweep').example.paths[1].prior
 for(const [m,n] of prior){
   if(m&16)break
   fire(g,m,n)
 }
 for(let n=0;n<600&&g.snapshot().air>.48;n++)fire(g,0)
 assert.ok(g.snapshot().sites[g.snapshot().near].deep)
 fire(g,16)
 const s=g.snapshot()
 assert.equal(s.rescues,1)
 assert.equal(s.dropped,1)
 assert.equal(s.aftermath.spent,1)
 assert.equal(s.aftermath.balance,0)
 assert.equal(s.load,0)
})
test('模拟快速连按和方向同帧。首次拦截前逐帧比对原始快照，之后继续查账',async t=>{
 let compared=0,blocks=0,total=0
 for(const key of branches){
  const build=await factory(key.split('.')[0])
  for(let j=0;j<40;j++){
   let r=j+1,rand=()=>r=(Math.imul(r,1664525)+1013904223)>>>0
   const cfg={...configFor(key,1+j*99),feel:['flow','weight','snap'][j%3],difficulty:['easy','normal','hard'][Math.floor(j/3)%3]}
   const {challenge,...bare}=cfg
   const a=wrapAftermath(build)(cfg),b=build(bare)
   let m=0
   for(let i=0;i<900;i++){
     if(rand()%3===0)m=rand()>>>27
     const x=Object.freeze(keys(m))
     a.step(dt,x);b.step(dt,x)
     const state=a.snapshot(),{aftermath,goal,...s}=state
     bookkeeping(state)
     if(!aftermath.blocked){
       assert.deepEqual(s,b.snapshot(),key+' sequence '+j+' frame '+i)
       compared++
     }
     total++
     if(s.status!=='playing')break
   }
   blocks+=a.snapshot().aftermath.blocked
  }
 }
 t.diagnostic(total+' frames, '+compared+' equivalent before restrictions, '+blocks+' denied')
})
test('被拦后用原按键补回一格，棋盘静置不跳回合，潜水绕去气泉',async t=>{
 for(const {key,example:e} of fixtures){
  const g=wrapAftermath(await factory(e.config.engine))(e.config)
  for(const [m,n] of [...e.paths[1].prior,...e.common])fire(g,m,n)
  const a=g.snapshot()
  assert.equal(a.aftermath.balance,0)
  assert.equal(a.aftermath.blocked,1)
  if(e.config.engine==='deck'){
    fire(g,24)
    assert.equal(g.snapshot().event,'recycle')
  }else if(e.config.engine==='workshop'){
    for(const m of [1,1,16,2,24]){fire(g,m);fire(g,0,15)}
    assert.equal(g.snapshot().score,a.score+1)
  }else if(e.config.engine==='tactics'){
    fire(g,0,120)
    assert.equal(g.snapshot().turn,a.turn)
    const dx=a.home%a.cols-a.cursor%a.cols
    const dy=Math.floor(a.home/a.cols)-Math.floor(a.cursor/a.cols)
    for(let i=0;i<Math.abs(dx);i++){fire(g,dx>0?2:1);fire(g,0)}
    for(let i=0;i<Math.abs(dy);i++){fire(g,dy>0?8:4);fire(g,0)}
    fire(g,16)
    assert.equal(g.snapshot().last.kind,'wait')
    assert.equal(g.snapshot().turn,a.turn+1)
  }else{
    // 从深贝下方横游，绕开礁石后向上游至右侧气泉。
    for(let i=0;i<160&&g.snapshot().x<871;i++)fire(g,2)
    for(let i=0;i<60&&!g.snapshot().bubbles;i++)fire(g,4)
    assert.equal(g.snapshot().bubbles,1)
  }
  assert.equal(g.snapshot().aftermath.balance,1)
  t.diagnostic(key+' · '+g.snapshot().aftermath.last.name)
 }
})
test('不补储备继续按住添炉直至收市，重置后可通关',async()=>{
 const r=fixtures.find(x=>x.key==='workshop.switch')
 const create=await factory('workshop'),s=wrapAftermath(create)(r.config)
 const {challenge,...cfg}=r.config
 const tape=r.traces.find(x=>x.style==='overdraw').tape
 const run=(game,t)=>{for(const [m,n] of t)fire(game,m,n)}
 run(s,tape)
 assert.equal(s.snapshot().level,0)
 assert.equal(s.snapshot().coins,9)
 // 卡在添炉位置不回去卖货只会等到收市。不是拦键即失败。
 fire(s,16,60*s.snapshot().seconds+1)
 assert.equal(s.snapshot().status,'lost')
 assert.equal(s.snapshot().score,1)
 s.reset()
 run(s,r.traces[0].tape)
 assert.equal(s.snapshot().status,'won')
 const original=create(cfg)
 run(original,tape)
 assert.equal(original.snapshot().level,1)
})
