import assert from 'node:assert/strict'
import {specs,play,pack,digest,decode,expand} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
import {signature} from '../model.mjs'
import {posts} from './catalog.mjs'
const fields=('status score target hint tick time selected event hp maxHp station raw goods level coins error order amount upgrade '+ 
  'x y z next speed charging fuel dashes visited capture dash wind gold hits dodges inv cooldown cores').split(' ')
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
  assert.equal(through-from,2)
  assert.equal(primary[0][0]^secondary[0][0],16)
  if(main.config.engine==='workshop'){
    assert.ok(main.states.slice(0,h).some(x=>x.event==='blocked'&&x.error.includes('缺2份果汁')))
    assert.deepEqual([s.raw,s.goods,s.station,s.order.premium,s.upgrade.available],[6,0,'精酿',true,true])
    assert.deepEqual([a.level,a.coins,a.amount,a.score,a.shipped],[1,17,14,2,3])
    assert.deepEqual([b.level,b.goods,b.event,b.score,b.status],[0,1,'blocked',1,'playing'])
    assert.match(b.error,/还缺1份果汁/)
  }else if(main.config.engine==='traverse'){
    assert.ok(s.z>s.next.goal.z+s.capture&&s.speed===0)
    assert.ok(main.states.slice(h).some(x=>x.charging>0))
    assert.deepEqual([a.dashes,b.dashes,a.score,b.score,b.status],[0,1,1,0,'playing'])
    assert.ok(b.z<b.next.goal.z-b.capture)
    assert.ok(a.speed===0&&b.speed===0)
  }else{
    assert.equal(main.config.engine,'survive')
    assert.deepEqual([s.hp,s.hits,s.score,s.shield],[1,1,1,0])
    assert.deepEqual([a.hp,a.dodges,a.wind,a.gold,a.score],[1,2,2,0,2])
    assert.deepEqual([b.hp,b.dashes,b.score,b.status],[0,0,1,'lost'])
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
