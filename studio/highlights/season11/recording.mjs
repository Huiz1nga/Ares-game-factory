import assert from 'node:assert/strict'
import {specs,play,pack,digest,decode,expand} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
const fields=('status score target hint hp maxHp last tick event turn cursor held loose request board decor phase aligned aim aimTarget '+
  'green ball hole power shots moves remaining limit peak x y').split(' ')
function facts(s,tick){
  const result={tick,...Object.fromEntries(fields.filter(k=>k in s).map(k=>[k,s[k]]))}
  if(s.tiles)result.lights=s.tiles.flatMap((tile,index)=>tile.goal?[{index,goal:tile.goal,power:tile.power,lit:tile.lit}]:[])
  return result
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
  switch(main.config.engine){
    case 'collect':
      assert.deepEqual([s.hp,s.held,s.loose,s.cursor,s.request.at],[1,'cat',10,10,16])
      assert.deepEqual([primary,secondary],[[[1,3]],[[2,3]]])
      assert.deepEqual([a.board[9],a.board[15],a.score,a.hp],['cat','tea',3,1])
      assert.deepEqual([b.status,b.board[11],b.score,b.hp],['lost','cat',1,0])
      break
    case 'sport':
      assert.equal(s.aligned,true)
      assert.deepEqual([primary,secondary],[[[0,30]],[[16,30]]])
      assert.equal(a.last.aim,b.last.aim)
      assert.ok(a.last.power>=s.green[0]&&a.last.power<=s.green[1]&&b.last.power>s.green[1])
      assert.deepEqual([a.last.reason,b.last.reason,a.hp,b.hp],['cup','over',3,2])
      assert.equal(a.last.z,s.hole.z)
      assert.ok(b.last.z>s.hole.z)
      break
    case 'circuit':{
      const lights=q=>q.tiles.flatMap((t,k)=>t.lit?[k]:[])
      assert.deepEqual([primary,secondary],[[[2,3]],[[0,3]]])
      assert.deepEqual([s.x,a.x,b.x,s.moves,a.moves,b.moves],[3,4,3,3,4,4])
      assert.deepEqual([lights(s),lights(a),lights(b)],[[9],[4,5,9],[]])
      assert.ok(a.tiles.filter(t=>t.lit).every(t=>t.goal===1&&t.power===1))
      assert.equal(a.remaining,b.remaining)
      break
    }
    default:throw Error('缺少动作断言')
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
  const sig=[config.engine,config.world,config.feel,config.pattern,config.difficulty,config.seed,config.target].join('/')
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
  assert.equal(new Set(items.map(t=>t.clip.engine)).size,3)
  return items
}
