import assert from 'node:assert/strict'
import {specs,play,pack,expand,digest} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
import {signature} from '../model.mjs'
import {posts} from './catalog.mjs'
import {goals} from './goals.mjs'
const fields=('status score target hint time event distance kmh speed offset roadLimit slip offRoad offTime nextGate boost reason '+
  'x y z vx vy bank pitch aligned dx dy gate gateIndex misses retries platform lastPlatform grounded jumps jumpKind landings nextX nextY').split(' ')
function facts(s,tick){
  return {tick,...Object.fromEntries(fields.filter(k=>k in s).map(k=>[k,s[k]]))}
}
// 两条路线只有一段连续的按键不同。两路都不得提前结束，下游只读正式规则产生的状态。
function prove(i,main,other,h,first){
  const s=main.states[h],a=main.states.at(-1),b=other.states.at(-1)
  const {from,through,primary,secondary}=main.change
  const goal=goals[i]
  const met=v=>goal.test(v,s),miss=v=>goal.miss(v,s)
  assert.ok(!met(s)&&!miss(s))
  assert.ok(met(main.states.slice(h).find(v=>met(v)||miss(v))))
  assert.ok(other.states.slice(h).some(miss)&&!other.states.slice(h).some(met))
  assert.ok(a.score>s.score&&b.score===s.score)
  assert.equal(through-from+1,primary[0][1])
  assert.equal(primary.length,1)
  assert.equal(secondary.length,1)
  assert.ok(main.inputs.slice(first,h).some(Boolean))
  assert.ok(main.inputs.slice(h).findIndex(Boolean)>=20)
  assert.equal(digest(main.states.slice(0,from)),digest(other.states.slice(0,from)))
  assert.deepEqual(main.inputs.slice(through),other.inputs.slice(through))
  assert.notDeepEqual(primary,secondary)
  if(main.config.engine==='drive'){
    assert.deepEqual([s.score,s.offRoad,a.score,a.offRoad,b.score,b.offRoad],[0,false,1,false,0,true])
    assert.ok(s.curvature>0&&a.kmh>b.kmh&&Math.abs(a.offset)<.5&&b.offset<0)
    assert.equal(Math.round(b.nextGate),4)
    assert.ok(!main.states.some(v=>v.offRoad))
  }else if(main.config.engine==='fly'){
    assert.deepEqual([s.score,s.gateIndex,s.misses,s.aligned],[1,1,0,false])
    assert.ok(s.dy < -s.gate.radius)
    assert.deepEqual([a.gateIndex,a.misses,a.event,a.retries],[2,0,'pass',1])
    assert.deepEqual([b.gateIndex,b.misses,b.event,b.retries],[2,1,'miss',0])
    const t=other.states.findIndex(v=>v.misses===1)
    assert.ok(other.states[t].y>s.gate.y+s.gate.radius&&other.states[t-1].y>s.gate.y+s.gate.radius)
  }else{
    assert.equal(main.config.engine,'jump')
    assert.deepEqual([s.platform,s.score,s.grounded,s.jumps],[1,0,true,1])
    assert.ok(s.x>s.nextX)
    assert.deepEqual([a.platform,a.jumps,a.score,b.platform,b.jumps,b.score],[2,2,2,2,3,0])
    assert.ok(a.grounded&&b.grounded&&a.platforms[1].collected&&!b.platforms[1].collected)
  }
}
export async function record(i){
  const spec=specs[i],{id}=spec,info=slate[i]
  const [firstTick,h,still,lastTick]=tapes[i].cut
  const main=await play(i),other=await play(i,true)
  for(const runs of [tapes[i].lead,tapes[i].main,tapes[i].other])assert.deepEqual(pack(expand(runs)),runs)
  assert.ok(lastTick-h>=60&&lastTick-h<=240)
  const frames=(lastTick-firstTick)/2+1
  assert.ok([h,firstTick,lastTick,still].every(v=>v%2===0))
  assert.ok(frames>=90&&frames<=240&&firstTick<h&&h<lastTick&&still>=firstTick&&still<=lastTick)
  assert.ok(main.inputs.length>=lastTick&&lastTick<3600)
  assert.deepEqual(main.inputs.slice(0,h),other.inputs.slice(0,h))
  assert.deepEqual(main.states[h],other.states[h])
  assert.ok(main.states.slice(firstTick,lastTick+1).every(s=>s.status==='playing'))
  const before=main.states[h],after=main.states[lastTick],alt=other.states.at(-1)
  prove(i,main,other,h,firstTick)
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
