import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {configure,courseFor,stampKey,baseConfig,centre,terrain,TAKE,LAND,END,sections,clamp} from '../game/src/course.js'
import {enter,step,currentY,waiting,desired,progress,wheel,selectGear,runReplay} from '../game/src/rules.js'
import {direct} from '../game/src/reel.js'
const sports=['ski','board','bike']
const guide=(s,hard=true)=>clamp(((s.next?.two?(hard?s.next.high:s.next.low):desired(s))-s.x-s.v*.075)*.65,-1,1)
const run=(cfg={},opts={})=>{
 const s=enter(cfg),events=[],gears=new Set(),safe=[]
 while(!s.done&&s.tick<11500){
  opts.before?.(s)
  const ax=opts.aim?opts.aim(s):guide(s,opts.hard??true)
  const action=opts.action?opts.action(s):!s.wing&&waiting(s)<12
  step(s,ax,action)
  if(s.wing)safe.push(currentY(s)-terrain(centre(s.d)+s.x,s.d))
  gears.add(s.sport);events.push(...s.events)
  opts.check?.(s)
 }
 assert.ok(s.done,'finite course')
 return {s,gears:[...gears],events,safe}
}
test('the shipped configuration and independent simulation use the same defaults',()=>{
 const cfg=JSON.parse(readFileSync(new URL('../game/game_config.json',import.meta.url),'utf8'))
 assert.deepEqual(configure(cfg),cfg)
 assert.deepEqual(Object.keys(cfg).sort(),Object.keys(baseConfig).sort())
 assert.ok(sports.includes(cfg.sport))
 for(const data of [[],null,{speed:37},{gateWidth:5},{speed:21.3},{target:'12'},{scene:'test'},{course:'toString'},{sport:'wing'},{extra:2}])assert.throws(()=>configure(data))
 assert.equal(stampKey(cfg),stampKey({...cfg,scene:cfg.scene==='blue'?'sunset':'blue'}))
})
for(const sport of sports)test(sport+' — the five sectors, both forks, 8 jumps, 7 rings and the return to snow',()=>{
 const history=[]
 let before=0
 const {s,gears,events,safe}=run({sport},{check(s){
    assert.ok(s.d>before,'race always moves downhill');before=s.d
    if(history.at(-1)!==s.sport)history.push(s.sport)
 }})
 assert.deepEqual(gears,[sport,'wing'])
 assert.deepEqual(history,[sport,'wing',sport])
 assert.ok(s.win&&s.stars===3&&s.t>=65&&s.t<=75,'full route duration')
 assert.equal(s.passed,36);assert.equal(s.miss,0);assert.equal(s.penalty,0)
 assert.equal(s.rings,7);assert.equal(s.trickCount,8);assert.equal(s.cuts.length,5)
 assert.deepEqual(s.cuts.map(e=>e.zone),[0,1,2,3,4])
 assert.deepEqual(s.branches,[1,1]);assert.equal(s.high,6)
 assert.ok(events.find(e=>e.type==='jump')?.at<5)
 assert.ok(Math.min(...safe)>=-.0001&&Math.max(...safe)>60)
 assert.equal(s.d,END);assert.equal(progress(s),1);assert.equal(s.next,null)
 assert.ok(s.samples.every(row=>row.length===9&&row.every(Number.isSafeInteger)))
 const frozen=JSON.stringify([s.x,s.tick,s.passed,s.style,s.elapsed,s.log])
 step(s,1,true)
 assert.equal(JSON.stringify([s.x,s.tick,s.passed,s.style,s.elapsed,s.log]),frozen)
 const echo=runReplay(s.cfg,s.log)
 assert.equal(echo.elapsed,s.elapsed);assert.equal(echo.style,s.style);assert.deepEqual(echo.samples,s.samples)
})
test('lower and upper lines yield actual differences in trick height, boost and time',()=>{
 const go=hard=>{
   let rise=0
   const {s}=run({sport:'board'},{hard,check(r){if(r.air?.start===895)rise=r.air.rise}})
   return {s,rise}
 }
 const a=go(true),b=go(false)
 assert.deepEqual(b.s.branches,[0,0])
 assert.equal(b.s.high,0);assert.ok(b.s.win&&a.s.win)
 assert.ok(a.s.style>b.s.style&&a.rise>b.rise+1.5)
 assert.ok(a.s.elapsed<b.s.elapsed)
})
test('short assault keeps four misses as the hard stop and offers immediate restart',()=>{
 const a=run({course:'dash'},{aim:()=>0}).s
 assert.equal(a.miss,4);assert.ok(!a.win&&a.d<a.c.end)
 const b=enter(a.cfg);assert.deepEqual([b.x,b.t,b.miss,b.penalty,b.passed,b.done],[0,0,0,0,0,false])
 for(const target of [4,9,12,20,24]){
   const c=courseFor(configure({course:'dash',target}))
   assert.equal(c.gates.length,target)
   assert.ok(c.gates.at(-1).d<=c.end-10)
   assert.equal(c.jumps.some(d=>d>=c.end),false)
 }
})
test('a neutral start gets the first park gate but coasting cannot win the stock timed events',()=>{
 for(const course of ['summit','glide','skyline','dash']){
   const {s}=run({course},{aim:()=>0,action:()=>false})
   assert.equal(s.win,false,course)
   if(course==='skyline'){
     const b=enter({course})
     while(!b.index)step(b)
     assert.equal(b.passed,1);assert.equal(b.penalty,0);assert.ok(b.t>=1.3)
   }
 }
})
test('holding the throttle cannot dive through the start lip, direct air finish stays airborne',()=>{
 for(const course of ['summit','skyline','glide']){
   const {s,safe}=run({course,sport:'bike'},{action:s=>s.d<TAKE+60||s.d>LAND-75})
   assert.ok(Math.min(...safe)>=0,course)
   assert.equal(s.wing,course!=='summit')
   assert.equal(s.c.flyingEnd,course!=='summit')
   assert.ok(s.rings>=4)
 }
})
test('edge scrape, reset and recovery have distinct signals and a bounded duration',()=>{
 const s=enter(),e=[]
 for(let i=0;i<120&&!s.reset;i++){step(s,1);e.push(...s.events)}
 assert.equal(s.skids,1);assert.equal(s.falls,1);assert.equal(s.penalty,1.25)
 const at=s.t
 while(s.reset&&s.t<at+2)step(s,0)
 assert.ok(s.t-at<.77&&Math.abs(s.x)<.2)
 assert.ok(e.some(x=>x.type==='scrape')&&e.some(x=>x.type==='fall'))
})
test('free ride swaps are ground-only and the replay preserves the actual equipment',()=>{
 const swaps=new Set([45,420,787])
 const {s}=run({course:'free'},{before(r){
   if(swaps.has(r.tick))assert.equal(wheel(r,['board','bike','ski'][r.changes.length]),true)
   if(r.air||r.wing)assert.equal(wheel(r,r.gear==='board'?'ski':'board'),false)
 }})
 assert.equal(s.changes.length,3);assert.ok(s.win)
 assert.throws(()=>runReplay(s.cfg,s.log))
 assert.ok(direct(s).duration>5)
})
test('replay rejects incomplete inputs, never mutates results, and has chronological highlights',()=>{
 for(const course of ['summit','skyline','glide','dash']){
   const {s}=run({course})
   const before=JSON.stringify(s),reel=direct(s)
   assert.equal(JSON.stringify(s),before)
   assert.equal(reel.at(reel.duration).s.tick,s.tick)
   assert.ok(reel.duration>4&&reel.duration<=19)
   assert.equal(reel.segments.at(-1).view,'finish')
   assert.ok(reel.segments.every((v,i,a)=>i===0||v.first>a[i-1].end))
   assert.ok(reel.segments.every(v=>v.end>v.first))
   assert.throws(()=>direct({...s,style:s.style+1}))
   for(const log of [[],[[2,101,1]],[[1,0,0],[1,0,0]],[[1,0,3]],[[1,1.1,0]],s.log.concat([[s.tick+300,0,1]])])assert.throws(()=>runReplay(s.cfg,log))
 }
})

test('a requested switch waits for contact through both jumps and the ice gap',()=>{
 let jump=false,dive=false
 const {s}=run({course:'free'},{before(s){
   if(s.air&&!jump){
    assert.ok(selectGear(s,'board'));jump=true
    assert.equal(s.sport,'ski');assert.equal(s.swapTo,'board')
   }
   if(s.wing&&!dive){
    assert.equal(s.gear,'board');assert.ok(selectGear(s,'bike'));dive=true
    assert.equal(s.sport,'wing');assert.equal(s.swapTo,'bike')
   }
 }})
 assert.equal(s.sport,'bike');assert.equal(s.swapTo,null)
 assert.equal(s.changes.length,2);assert.ok(direct(s).duration>8)
 const r=enter({course:'free'})
 while(!r.air)step(r)
 for(const next of ['board','bike','ski'])assert.ok(selectGear(r,next))
 assert.equal(r.swapTo,null)
 assert.equal(selectGear(enter(),'bike'),false)
})

test('free-ride trailheads use the same five sections and award only actual skill stamps',()=>{
 for(const sport of sports)for(let from=0;from<5;from++){
  const s=enter({course:'free',sport},from),hits=[]
  assert.equal(s.stamps,0);assert.equal(s.d,sections[from])
  assert.equal(s.zone,from);assert.equal(s.wing,from===3)
  assert.ok(s.c.gates.every(g=>g.d>s.d))
  while(!s.done&&s.tick<9200){
    step(s,s.air&&s.zone===0?0:guide(s),!s.wing&&waiting(s)<12)
    for(const e of s.events)if(e.type==='stamp')hits.push(e.zone)
  }
  assert.equal(s.win,true)
  assert.deepEqual(hits,[0,1,2,3,4].slice(from))
  assert.equal(s.stamps,32-(1<<from))
  const edit=direct(s)
  assert.ok(edit.duration>2)
  assert.equal(edit.at(edit.duration).s.stamps,s.stamps)
  assert.equal(edit.segments.some(v=>v.view==='wing'),from<=3)
  assert.throws(()=>runReplay(s.cfg,s.log))
 }
})
test('ranked races can never enter at a later trailhead or earn free-ride stamps',()=>{
 for(const course of ['summit','dash','glide','skyline']){
  assert.throws(()=>enter({course},1))
  assert.equal(run({course}).s.stamps,0)
 }
 for(const n of [-1,5,1.5,'1',null])assert.throws(()=>enter({course:'free'},n))
 const r=enter({course:'free'},3)
 while(!r.done&&r.tick<3500)step(r)
 assert.equal(r.stamps&8,0,'the ring challenge needs three consecutive passes')
})


import {teamRun,cut,contest,comeback} from '../game/pass.js'
for(const lead of sports)test('连续四项与从高光接手 · '+lead,()=>{
 for(const scene of ['sunset','blue']){
   const r=teamRun({sport:lead,scene})
   assert.equal(r.sport,lead)
   assert.equal(r.team[0],lead)
   assert.deepEqual([...new Set(r.team)].sort(),['bike','board','ski','wing'])
   assert.equal(r.passed,36)
   assert(r.win&&r.t>=65&&r.t<=75&&r.marks===31)
   const replay=runReplay(r.cfg,r.log)
   assert.equal(replay.passed,36)
   assert.equal(replay.style,r.style)
   const idle=enter(r.cfg)
   while(!idle.done)step(idle)
   assert(!idle.win&&idle.passed===19)
   for(const tick of [80,2817,r.tick]){
      const c=cut(r,tick,'team'),a=comeback(c)
      assert.equal(a.index+3,c.end)
      assert.equal(a.tick,c.entry.at)
      assert.equal(c.opponent.score,3)
      assert.deepEqual(contest(c.entry),c)
      assert.throws(()=>contest({...c.entry,at:0}))
      assert.throws(()=>contest({...c.entry,log:[[1,124,0]]}))
   }
 }
})

test('用自定赛制看示范和接手后，速度、光照、门宽、出发装备都不退回默认值',()=>{
 for(const sport of sports)for(const scene of ['sunset','blue'])for(const [speed,gateWidth] of [[12,6],[18,13],[28,7],[36,16]]){
   const input=configure({course:'tour',sport,speed,gateWidth,scene,target:9})
   const run=teamRun(input)
   assert.deepEqual(run.cfg,input)
   assert(run.win&&run.tick<12000)
   for(const tick of [30,Math.floor(run.tick*.6),run.tick]){
     const v=cut(run,tick,'team')
     assert.deepEqual(v.entry.cfg,input)
     assert.deepEqual(comeback(v).cfg,input)
   }
 }
})
