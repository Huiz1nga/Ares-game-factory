import assert from 'node:assert/strict'
import {specs,play,pack,digest} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
import {signature} from '../model.mjs'
import {posts} from './catalog.mjs'
const fields=('status score target hint time event selected phase options context prompt stock committed memory history ending revisions '+ 
  'cursor turn hp stride home last foes legal path lamps preview lit '+ 
  'x y points subject ready remaining misses clicks captured streak').split(' ')
function facts(s,tick){
  return {tick,...Object.fromEntries(fields.filter(k=>k in s).map(k=>[k,s[k]]))}
}
// 两条路线只有一段连续的按键不同。提前结束即停，下游只读正式规则产生的状态。
function prove(main,other,h,first){
  const s=main.states[h],a=main.states.at(-1),b=other.states.at(-1)
  const {from,through,primary,secondary}=main.change
  assert.deepEqual([s.status,a.status],['playing','playing'])
  assert.ok(a.score>s.score)
  assert.ok(main.inputs.slice(first,h).some(Boolean))
  assert.equal(digest(main.states.slice(0,from)),digest(other.states.slice(0,from)))
  assert.deepEqual(main.inputs.slice(through,other.inputs.length),other.inputs.slice(through))
  assert.equal(primary.length,1)
  assert.equal(secondary.length,1)
  assert.ok(main.inputs.slice(h).findIndex(Boolean)>=40)
  assert.ok(through-from<60)
  assert.ok(main.inputs.slice(0,h).some(Boolean),'接手之前必须已有真实操作')
  assert.equal(s.status,'playing')
  if(main.config.engine==='story'){
    assert.deepEqual([s.prompt,s.stock.oil,s.score,s.phase],['只剩一个暖手炉，给谁？',1,3,'choice'])
    assert.deepEqual(s.options.map(o=>o.label),['暖阿柚的手','暖小砚的翅'])
    assert.deepEqual([a.score,b.score,a.phase,b.phase],[4,4,'reply','reply'])
    assert.deepEqual([a.ending.id,b.ending.id,a.stock.oil,b.stock.oil],['together','dry',1,-1])
    assert.deepEqual([a.history.at(-1).label,b.history.at(-1).label],['暖小砚的翅','暖阿柚的手'])
    assert.ok(a.actor===1&&b.actor===1)
    for(const x of [main,other]){
      const dawn=x.states.find(v=>v.score===4&&v.phase==='choice')
      assert.equal(dawn.options[1].label,'小砚引航')
    }
  }else if(main.config.engine==='tactics'){
    assert.deepEqual([s.hp,s.stride,s.score,s.cursor,s.lamps[0].ttl],[1,2,1,9,1])
    const [near,far]=[main,other].map(x=>x.states[from])
    assert.deepEqual([near.cursor,far.cursor,near.preview,far.preview],[8,10,1,1])
    for(const v of [near,far])assert.ok(s.legal.includes(v.cursor))
    assert.deepEqual([a.last.earned,a.last.lit,a.hp,a.score],[2,[8,s.lamps[0].cell],1,3])
    assert.deepEqual([b.status,b.hp,b.score,b.last.damage,b.last.cell],['lost',0,1,1,10])
  }else{
    assert.equal(main.config.engine,'aim')
    assert.deepEqual([s.score,s.event,s.remaining,s.points[2].state],[2,'order',5,'next'])
    const click=x=>x.states.find(v=>v.clicks===4).tick-1
    const check=(x,k,i)=>{
      const v=x.states[k],pt=v.points[i-1]
      assert.ok(Math.hypot(v.x-pt.x,v.y-pt.y)<=v.radius)
    }
    check(main,s.eventTick,4)
    check(main,click(main),3)
    check(other,click(other),4)
    assert.deepEqual([a.event,a.score,a.remaining,a.points[3].state],['hit',3,5,'next'])
    assert.deepEqual([b.event,b.score,b.remaining,b.points[2].state],['order',2,4,'next'])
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
  prove(main,other,h,firstTick)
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
