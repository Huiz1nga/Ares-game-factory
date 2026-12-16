import assert from 'node:assert/strict'
import {specs,play,pack,expand,digest} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
import {signature} from '../model.mjs'
import {posts} from './catalog.mjs'
const fields=('status score target hint time event selected phase options prompt '+ 
  'proof lives errors clue notes feedback lastDelivery settling active team skills stars fruits stamina maxStamina cursor jumps nodes mission '+
  'last energy light need resting hand generated spent refunds recovered').split(' ')
function facts(s,tick){
  return {tick,...Object.fromEntries(fields.filter(k=>k in s).map(k=>[k,s[k]]))}
}
// 两条路线只有一段连续的按键不同。两路都不得提前结束，下游只读正式规则产生的状态。
function prove(main,other,h,first){
  const s=main.states[h],a=main.states.at(-1),b=other.states.at(-1)
  const {from,through,primary,secondary}=main.change
  assert.deepEqual([s.status,a.status],['playing','playing'])
  assert.equal(b.status,'playing')
  assert.ok(a.score>main.states[first].score)
  assert.equal(through-from+1,4)
  assert.deepEqual([primary[0][0],secondary[0][0]].sort(),[1,2])
  assert.ok(main.inputs.slice(first,h).some(Boolean))
  assert.equal(digest(main.states.slice(0,from)),digest(other.states.slice(0,from)))
  assert.deepEqual(main.inputs.slice(through,other.inputs.length),other.inputs.slice(through))
  assert.equal(primary.length,1)
  assert.equal(secondary.length,1)
  assert.ok(main.inputs.slice(h).findIndex(Boolean)>=40)
  assert.ok(through-from<60)
  assert.ok(main.inputs.slice(0,h).some(Boolean),'接手之前必须已有真实操作')
  assert.equal(s.status,'playing')
  if(main.config.engine==='deduce'){
    assert.deepEqual([s.phase,s.selected,s.lives,s.proof,s.clue.reverse],[2,1,2,[0,1],true])
    assert.deepEqual([s.prompt,s.options[1].town],['哪站乘海线到金谷？','金谷'])
    assert.equal(s.options[0].to[1],s.selected)
    assert.equal(s.options[2].to[1],0)
    assert.deepEqual([a.score,a.lives,a.lastDelivery.town,a.errors],[1,2,'陶街',0])
    assert.deepEqual([b.score,b.lives,b.options[b.selected].town,b.errors,b.feedback],[0,1,'沙塔',1,'再看海线的箭头'])
  }else if(main.config.engine==='quest'){
    assert.deepEqual([s.phase,s.selected,s.options.length],['pair',4,6])
    assert.deepEqual([s.options[5].label,s.options[3].label],['青豆 + 泡芙','绒绒 + 青豆'])
    assert.deepEqual([a.active.map(k=>k.name),a.stars,a.fruits,a.stamina,a.maxStamina],[['青豆','泡芙'],2,0,3,5])
    assert.deepEqual([b.active.map(k=>k.name),b.stars,b.fruits,b.stamina,b.maxStamina],[['绒绒','青豆'],0,2,7,7])
    assert.deepEqual([a.score,b.score,a.jumps,b.jumps,a.cursor,b.cursor],[2,2,2,2,2,2])
    assert.deepEqual([a.phase,b.phase],['run','run'])
    assert.ok(a.skills.jump>b.skills.jump)
    assert.notDeepEqual(a.nodes.map(n=>n.x),b.nodes.map(n=>n.x))
  }else{
    assert.equal(main.config.engine,'deck')
    assert.deepEqual([s.score,s.hand[0].name,s.hand[2].name,s.resting,s.light,s.need,s.energy],[1,'日隼','潮鲸',1,3,6,2])
    assert.deepEqual([a.last.name,a.last.cost,a.last.refund,a.energy,a.score,a.phase],['日隼',2,2,2,2,'draft'])
    assert.deepEqual([b.last.name,b.last.cost,b.energy,b.light,b.score,b.phase],['潮鲸',1,1,5,1,'play'])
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
