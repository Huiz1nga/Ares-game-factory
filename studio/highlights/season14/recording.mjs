import assert from 'node:assert/strict'
import {specs,play,pack,digest} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
import {signature} from '../model.mjs'
import {posts} from './catalog.mjs'
const fields=('status score target event hint tick cursor selection board wantedName moves cleared waves chain earned lastPick animating refills '+
  'x y lives steps canPost mail current exposed lamps '+
  'hp lane phase charge requiredCharge jumps goal prompt reason quality misses perfects beatOffset').split(' ')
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
  assert.ok(through-from<=3)
  if(main.config.engine==='merge'){
    const i=s.selection[0]
    assert.deepEqual([s.score,s.board[i],s.board[i-1],s.board[i+1],s.wantedName],[1,3,1,1,'桃子'])
    assert.deepEqual([a.moves,a.lastPick,a.chain,a.earned,a.cleared-s.cleared,a.refills,a.animating],[2,[i,i+1],7,2,23,0,false])
    assert.deepEqual([b.moves,b.lastPick,b.chain,b.earned,b.cleared-s.cleared,b.refills,b.animating],[2,[i,i-1],1,1,3,0,false])
    assert.deepEqual(a.waves.map(w=>w.length),[5,3,3,3,3,3,3])
    assert.ok(a.waves[0].concat(b.waves[0]).every(t=>t.fruit===1))
  }else if(main.config.engine==='stealth'){
    assert.deepEqual([s.lives,s.current,s.x,s.y,s.lamps[1].state],[1,'safe',4,2,'lit'])
    assert.deepEqual([a.lives,a.score,a.event,a.steps],[1,1,'mail',10])
    assert.deepEqual([b.status,b.lives,b.current,b.x,b.lamps[1].remaining],['lost',0,'lit',5,1])
    assert.equal(main.states[b.tick+1].lamps[1].state,'dark')
    assert.equal(main.states[s.tick+1].x,4)
  }else{
    assert.equal(main.config.engine,'duel')
    assert.deepEqual([s.hp,s.goal,s.lane,s.charge,s.requiredCharge],[1,0,1,2,3])
    assert.deepEqual([a.hp,a.score,a.quality,a.beatOffset,a.perfects],[1,1,'perfect',0,1])
    assert.deepEqual([b.hp,b.score,b.lane,b.reason,b.status],[0,0,2,'lane','lost'])
    assert.deepEqual(main.states.filter((x,i)=>x.event==='land'&&main.states[i-1].event!=='land').map(x=>x.lane),[0,1,0])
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
