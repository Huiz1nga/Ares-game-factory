import assert from 'node:assert/strict'
import {specs,play,pack,digest} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
import {signature} from '../model.mjs'
import {posts} from './catalog.mjs'
const fields=('status score target hint tick time event selected phase options team active skills reason stamina stars fruits jumps nodes link detail history '+
  'x y vx vy atCamp dock unloadFrames cargo air maxAir load capacity returns saved upgraded rescues '+
  'energy light need generated hand last resting recycle spent recovered').split(' ')
function facts(s,tick){
  return {tick,...Object.fromEntries(fields.filter(k=>k in s).map(k=>[k,s[k]]))}
}
// 两条路线只有一段连续的按键不同。提前结束即停，下游只读正式规则产生的状态。
function prove(main,other,h){
  const s=main.states[h],a=main.states.at(-1),b=other.states.at(-1)
  const {from,through,primary,secondary}=main.change
  assert.deepEqual([s.status,a.status],['playing','playing'])
  assert.ok(a.score>s.score&&a.score>b.score)
  assert.equal(digest(main.states.slice(0,from)),digest(other.states.slice(0,from)))
  assert.deepEqual(main.inputs.slice(through,other.inputs.length),other.inputs.slice(through))
  assert.equal(primary.length,1)
  assert.equal(secondary.length,1)
  assert.ok(main.inputs.slice(h).findIndex(Boolean)>=40)
  assert.ok(through-from<60)
  assert.ok(main.inputs.slice(0,h).some(Boolean),'接手之前必须已有真实操作')
  assert.equal(s.status,'playing')
  if(main.config.engine==='quest'){
    assert.deepEqual([s.score,s.phase,s.selected,s.team.map(u=>u.name)],[1,'pair',1,['栗宝','青豆','泡芙']])
    assert.deepEqual([a.active.map(u=>u.name),a.stars,a.fruits,a.jumps,a.score],[['青豆','泡芙'],2,2,2,2])
    assert.deepEqual([b.active.map(u=>u.name),b.stars,b.fruits,b.jumps,b.status,b.reason],[['栗宝','青豆'],0,4,2,'lost','stars'])
    assert.ok(a.skills.jump>b.skills.jump&&a.nodes[0].x<b.nodes[0].x)
    assert.equal(a.phase,'report')
  }else if(main.config.engine==='expedition'){
    assert.deepEqual([s.cargo.map(c=>c.kind),s.capacity,s.atCamp], [['pearl','pearl'],2,false])
    assert.equal(through-from+1,30)
    assert.deepEqual([a.score,a.saved,a.capacity,a.upgraded,a.returns,a.cargo.length],[2,2,3,true,1,0])
    assert.deepEqual([b.score,b.saved,b.capacity,b.returns,b.cargo.length,b.status],[0,0,2,0,2,'playing'])
    assert.equal(Math.max(...other.states.map(x=>x.dock)),32)
    assert.equal(s.unloadFrames,48)
    assert.ok(other.states.slice(h).some(x=>x.atCamp&&x.air===x.maxAir))
    assert.deepEqual([a.rescues,b.rescues],[0,0])
  }else{
    assert.equal(main.config.engine,'deck')
    assert.deepEqual([s.hand[s.selected].name,s.hand[0].name,s.energy,s.light,s.need],['潮鲸','星焰',2,3,6])
    const played=xs=>xs.slice(h).find(x=>x.last.name==='潮鲸')
    assert.deepEqual([played(main.states).event,played(main.states).energy],['recycle',3])
    assert.deepEqual([played(other.states).event,played(other.states).energy],['play',1])
    assert.deepEqual([a.last.name,a.last.lit,a.light,a.score,a.phase],['星焰',true,2,1,'draft'])
    assert.deepEqual([b.last.name,b.last.recycle,b.light,b.score,b.status],['星焰',true,5,0,'playing'])
  }
}
export async function record(i){
  const spec=specs[i],{id}=spec,info=slate[i]
  const [firstTick,h,still,lastTick]=tapes[i].cut
  const main=await play(i),other=await play(i,true)
  const frames=(lastTick-firstTick)/2+1
  assert.ok([h,firstTick,lastTick,still].every(v=>v%2===0))
  assert.ok(frames>=90&&frames<=240&&firstTick<h&&h<lastTick&&still>=firstTick&&still<=lastTick)
  assert.ok(main.inputs.length>=lastTick&&lastTick<3600)
  assert.deepEqual(main.inputs.slice(0,h),other.inputs.slice(0,h))
  assert.deepEqual(main.states[h],other.states[h])
  assert.ok(main.states.slice(firstTick,lastTick+1).every(s=>s.status==='playing'))
  const before=main.states[h],after=main.states[lastTick],alt=other.states.at(-1)
  prove(main,other,h)
  const copy=info
  const config=main.config
  const sig=signature({version:1,ids:spec.ids,options:posts[i].options})
  const timeline={firstTick,lastTick,frames,stride:2,ids:spec.ids,sig,runs:pack(main.inputs.slice(0,lastTick))}
  const clip={id,...copy,engine:config.engine,pattern:config.pattern,config,sourceKeys:spec.keys,
    video:'./reels/'+id+'.mp4',poster:'./reels/'+id+'.jpg',firstTick,lastTick,frames,duration:frames/30,
    hero:{...label(still,firstTick),image:'./stills/'+id+'.png'},
    handoff:{...label(h,firstTick),image:'./stills/'+id+'-play.png',prompt:info.prompt}}
  const tail=other.inputs.slice(h)
  const clean=v=>JSON.parse(JSON.stringify(v))
  return clean({clip,timeline,component:{path:main.modulePath,sha256:main.moduleHash},
    evidence:{id,proposal:main.proposal,decision:main.change,opening:facts(main.states[firstTick],firstTick),before:facts(before,h),after:facts(after,lastTick),alternate:facts(alt,other.inputs.length),
      differencesAtStep:1+h+tail.findIndex((m,k)=>m!==main.inputs[h+k]),
      startHash:digest(before),endHash:digest(after),altHash:digest(alt),
      beforeRuns:pack(main.inputs.slice(0,h)),afterRuns:pack(main.inputs.slice(h,lastTick)),alternateRuns:pack(tail),
      maskEvents:main.events.filter(([t])=>t<=lastTick),alternateEvents:other.events.filter(([t])=>t>h),
      traceHash:digest(main.states.slice(0,lastTick+1).map(digest)),alternateTraceHash:digest(other.states.slice(h).map(digest))}})
}
export async function all(){
  const items=[]
  for(let i=0;i<specs.length;i++)items.push(await record(i))
  assert.equal(new Set(items.map(t=>t.clip.engine+'.'+t.clip.pattern)).size,3)
  return items
}
