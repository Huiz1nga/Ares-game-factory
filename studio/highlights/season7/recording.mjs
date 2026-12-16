import assert from 'node:assert/strict'
import {specs,configOf,play,pack,digest} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
function facts(s){
  const {tick,status,score,event,hint,selected,lives,stock,pickup,origins,ready,water,quota,openSea,last,
    load,capacity,cargo,air,dock,near,pried,bubbles,history}=s
  return {tick,status,score,event,hint,selected,lives,stock,pickup,origins,ready,water:water?.length,quota,openSea,last,
    load,capacity,cargo,air,dock,near,pried,bubbles,history}
}
function prove(start,end,alt,track){
  assert.ok(end.score>start.score)
  assert.equal(start.status,'playing')
  assert.equal(end.status,'playing')
  assert.equal(alt.status,'playing')
  const {engine,pattern}=start
  if(engine==='construct'){
    if(pattern==='sweep'){
      assert.ok(start.docks.includes(start.selected))
      assert.deepEqual(start.origins,[start.selected])
      assert.equal(end.last.route[0],start.selected)
      assert.equal(end.last.id,start.pickup)
      assert.deepEqual([end.score,alt.score,alt.event],[2,1,'fixed'])
    }else if(pattern==='switch'){
      assert.ok(start.armed===start.pin&&start.connected.length===start.shape.length+1)
      assert.deepEqual([end.score,end.lives,alt.lives,alt.event],[1,3,2,'miss'])
    }else{
      assert.deepEqual([start.water.length,start.openSea,start.stock],[4,false,0])
      assert.deepEqual([end.last.area,end.last.quota,alt.event,alt.water.length],[3,3,'empty',4])
    }
  }else{
    assert.equal(end.rescues,0)
    assert.equal(alt.rescues,0)
    if(pattern==='sweep'){
      assert.deepEqual([start.capacity-start.load,start.sites[start.near].mass,alt.event,alt.load],[1,2,'full',1])
      assert.ok(track.some(s=>s.dock>0&&s.dock<s.unloadFrames))
      assert.deepEqual([alt.returns,end.capacity,end.score],[0,3,3])
    }else if(pattern==='switch'){
      assert.deepEqual([start.score,start.stock.sun,end.score,alt.score,alt.stock.sun],[0,2,2,1,1])
      assert.deepEqual(end.history.at(-1).items,['moon','moon'])
    }else{
      assert.ok(start.sites[start.near].shut)
      assert.deepEqual([end.openPicks,end.pried,end.score,end.bubbles,alt.pried,alt.score],[1,0,2,1,1,1])
      assert.equal(track.find(s=>s.cargo.length)?.cargo[0].cost,2)
    }
  }
}
export async function record(i){
  const spec=specs[i],{id}=spec,info=slate[i]
  const [firstTick,lastTick,still]=info.cut
  const main=await play(spec),other=await play(spec,true)
  const h=main.marks.handoff,frames=(lastTick-firstTick)/2+1
  assert.equal(h,other.marks.handoff)
  assert.ok([h,firstTick,lastTick,still].every(v=>v%2===0))
  assert.ok(frames>=90&&frames<=240&&firstTick<h&&h<lastTick&&still>=firstTick&&still<=lastTick)
  assert.ok(main.inputs.length>=lastTick&&lastTick<3600)
  assert.deepEqual(main.inputs.slice(0,h),other.inputs.slice(0,h))
  assert.deepEqual(main.states[h],other.states[h])
  assert.ok(main.states.slice(firstTick,lastTick+1).every(s=>s.status==='playing'))
  const before=main.states[h],after=main.states[lastTick],alt=other.states.at(-1)
  prove(before,after,alt,other.states.slice(h))
  const {cut,...copy}=info
  const config=configOf(spec)
  const sig=[config.engine,config.world,config.feel,config.pattern,config.difficulty,config.seed,config.target].join('/')
  const timeline={firstTick,lastTick,frames,stride:2,ids:spec.ids,sig,runs:pack(main.inputs.slice(0,lastTick))}
  const clip={id,...copy,engine:config.engine,pattern:config.pattern,config,sourceKeys:spec.keys,
    video:'./reels/'+id+'.mp4',poster:'./reels/'+id+'.jpg',firstTick,lastTick,frames,duration:frames/30,
    hero:{...label(still,firstTick),image:'./stills/'+id+'.png'},
    handoff:{...label(h,firstTick),image:'./stills/'+id+'-play.png',prompt:info.prompt}}
  const tail=other.inputs.slice(h)
  const clean=v=>JSON.parse(JSON.stringify(v))
  return clean({clip,timeline,component:{path:main.modulePath,sha256:main.moduleHash},
    evidence:{id,opening:facts(main.states[firstTick]),before:facts(before),after:facts(after),alternate:facts(alt),
      differencesAtStep:1+h+tail.findIndex((m,k)=>m!==main.inputs[h+k]),
      startHash:digest(before),endHash:digest(after),altHash:digest(alt),
      beforeRuns:pack(main.inputs.slice(0,h)),afterRuns:pack(main.inputs.slice(h,lastTick)),alternateRuns:pack(tail),
      maskEvents:main.events.filter(([t])=>t<=lastTick),alternateEvents:other.events.filter(([t])=>t>h),
      traceHash:digest(main.states.slice(0,lastTick+1).map(digest)),alternateTraceHash:digest(other.states.slice(h).map(digest))}})
}
export async function all(){
  const items=[]
  for(let i=0;i<specs.length;i++)items.push(await record(i))
  assert.equal(new Set(items.map(t=>t.clip.engine+'.'+t.clip.pattern)).size,6)
  return items
}
