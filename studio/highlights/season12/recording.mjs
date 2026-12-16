import assert from 'node:assert/strict'
import {specs,play,pack,digest,decode,expand} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
import {signature} from '../model.mjs'
import {posts} from './catalog.mjs'
const fields=('status score target hint tick phase selected options active stars fruits next mission reason detail cursor stamina nodes jumps '+ 
  'energy actors plates open gates latched opens steps bumps event history').split(' ')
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
  assert.ok(main.inputs.slice(h).findIndex(Boolean)>=45)
  assert.equal(through-from,2)
  assert.equal(b.status,'lost')
  if(s.phase==='run'){
    assert.deepEqual([s.mission.kind,s.stars,s.fruits,s.cursor],['fruit',2,1,3])
    assert.deepEqual([primary,secondary],[[[2,3]],[[18,3]]])
    assert.deepEqual([a.stars,a.fruits,b.stars,b.fruits,b.reason],[2,2,3,1,'fruit'])
  }else if(s.phase==='recruit'){
    assert.deepEqual(s.options.map(o=>o.label),['邀请青豆','邀请泡芙'])
    assert.deepEqual([primary,secondary],[[[2,3]],[[1,3]]])
    assert.deepEqual([a.stars,b.stars,b.reason],[2,1,'stars'])
    assert.deepEqual([a.active[1].name,b.active[1].name],['泡芙','青豆'])
    const node=main.states.findIndex(x=>x.cursor===3)
    assert.equal(node,other.states.findIndex(x=>x.cursor===3))
    assert.equal(main.states[node].nodes[2].taken,'star')
    assert.equal(other.states[node].nodes[2].taken,'fruit')
    assert.ok(main.states[node].height>other.states[node].height)
    assert.deepEqual(main.events.filter(x=>x[1]==='jump'),other.events.filter(x=>x[1]==='jump'))
  }else {
    assert.equal(main.config.engine,'relay')
    assert.deepEqual([s.active,s.energy,s.actors.map(x=>x.col),s.plates],[1,4,[2,4],[2,4]])
    assert.deepEqual([primary,secondary],[[[0,3]],[[2,3]]])
    assert.deepEqual([a.actors.map(x=>x.col),a.energy,a.opens],[[5,5],0,2])
    assert.deepEqual([b.actors.map(x=>x.col),b.energy,b.reason],[[3,5],0,'steps'])
    assert.ok(b.bumps>s.bumps)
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
