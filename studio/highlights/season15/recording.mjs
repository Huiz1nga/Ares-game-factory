import assert from 'node:assert/strict'
import {specs,play,pack,digest} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
import {signature} from '../model.mjs'
import {posts} from './catalog.mjs'
const fields=('status score target hint tick time event selected phase proof prompt notes options feedback errors lives lastDelivery '+
  'station power ore crystals coins cargo mineRate forgeRate available buildCrystals buildCash builtCost consumed amount error '+
  'gateIndex gate x y z dx dy vx vy bank pitch aligned retries misses').split(' ')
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
  if(main.config.engine==='deduce'){
    const wrong=main.states.slice(0,h).find(x=>x.feedback)
    assert.deepEqual([wrong.selected,wrong.feedback],[0,'扣子吻合，不能划掉'])
    assert.deepEqual([s.lives,s.phase,s.selected,s.proof,s.clue.stripeRule],[1,1,1,[1,-1],'odd'])
    assert.deepEqual(s.options.map(o=>[o.town,o.mark,o.stripes]),[['花桥','月',2],['月湾','叶',1],['鹤汀','花',3]])
    assert.deepEqual([a.lives,a.errors,a.proof,a.lastDelivery.town,a.lastDelivery.why],[1,1,[1,0],'鹤汀','花扣和3道纹都吻合'])
    assert.deepEqual([b.lives,b.errors,b.selected,b.status],[0,2,2,'lost'])
  }else if(main.config.engine==='idle'){
    assert.ok(main.states.slice(0,h).some(x=>x.power===1&&x.event==='blocked'&&x.error.includes('还差2晶')))
    assert.deepEqual([s.ore,s.crystals,s.power,s.station,s.buildCrystals,s.buildCash],[5,0,0,'建楼',2,4])
    assert.deepEqual([a.power,a.event,a.consumed,a.builtCost,a.score],[-1,'build',2,4,1])
    assert.deepEqual([b.power,b.event,b.crystals,b.error,b.score,b.status],[1,'blocked',1,'还差1晶，等货送到',0,'playing'])
    assert.ok(a.ore<b.ore&&a.forgeRate>b.forgeRate)
    const when=xs=>xs.findIndex((v,k)=>k>h&&v.serial>xs[k-1].serial&&v.station==='建楼'&&['build','blocked'].includes(v.event))
    assert.equal(when(main.states),when(other.states))
  }else{
    assert.equal(main.config.engine,'fly')
    assert.deepEqual([s.misses,s.retries,s.gateIndex,s.aligned],[1,0,1,false])
    const early=main.states[from-1],late=other.states[through]
    assert.ok(early.vx<0&&early.dx<0&&!early.aligned&&late.aligned&&Math.hypot(late.dx,late.dy)<.6)
    assert.deepEqual([through-from+1,primary[0][0],secondary[0][0]],[21,0,1])
    assert.deepEqual([a.misses,a.score,a.event,b.misses,b.status],[1,1,'pass',2,'lost'])
    assert.ok(b.x<s.gate.x-s.gate.radius)
    const t=main.states.findIndex(x=>x.score===1)
    assert.equal(t,other.states.length-1)
    assert.ok(Math.abs(main.states[t].x-s.gate.x)<.2)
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
