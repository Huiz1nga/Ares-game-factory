import assert from 'node:assert/strict'
import {specs,play,pack,digest,decode,expand} from './choreography.mjs'
import {slate} from './editorial.mjs'

const label=(tick,first)=>({tick,frame:(tick-first)/2,seconds:(tick-first)/60,seek:(tick-first+1)/60})
import {tapes} from './takes.mjs'
const fields=('status score hint phase event selected cursor error station coins regrow picked goods order shipped revenue '+
  'x y z next visited speed charging fuel hp shield wind gold blocks hits output power ore last docks origins route pickup '+
  'stock built wantedName selection lastPick earned remaining').split(' ')
const facts=(s,tick)=>({tick,...Object.fromEntries(fields.filter(k=>k in s).map(k=>[k,s[k]]))})
// 额外按键只用于验证“下一步”。正片不含此段。
function after(scene,path,tail){
  for(const m of path.concat(expand(tail)))scene.step(1/60,decode(m))
  return scene.snapshot()
}
function prove(main,other,h){
  const s=main.states[h],a=main.states.at(-1),b=other.states.at(-1)
  const {from,through}=main.change
  assert.deepEqual([s.status,a.status],['playing','playing'])
  assert.ok(a.score>s.score)
  assert.notEqual(digest(a),digest(b))
  assert.equal(digest(main.states.slice(0,from)),digest(other.states.slice(0,from)))
  assert.deepEqual(main.inputs.slice(through,other.inputs.length),other.inputs.slice(through))
  const path=main.states.slice(h)
  let tail
  switch(main.config.engine){
    case 'workshop':
      assert.ok(s.regrow>0&&other.states.some(q=>q.error?.includes('果树再生中')))
      assert.deepEqual([a.picked,b.picked,a.shipped,b.goods,a.revenue,b.revenue],[4,2,2,1,9,0])
      tail=[[2,3],[0,24],[16,3],[0,30]]
      break
    case 'traverse':
      assert.ok(s.visited===1&&s.speed>0&&a.speed===0&&b.speed===0)
      assert.ok(a.next.goal.z>a.z&&b.next.goal.z<b.z&&path.some(q=>q.charging>0))
      assert.deepEqual([a.score,b.score],[1,0])
      tail=[[4,40],[0,10]]
      break
    case 'survive':
      assert.deepEqual([a.score,b.score,a.hp,b.hp,a.blocks,b.blocks,a.wind,b.wind,b.status],[2,2,1,0,2,1,0,1,'lost'])
      assert.ok(path.some(q=>q.shield===1&&q.hp===1)&&b.speed>a.speed&&a.event==='block')
      // 另一条路已经输掉，同一段向右折返的结果已在接手片中验证。
      return null
    case 'settle':
      assert.deepEqual([a.last.after,b.last.after,a.output,b.output,a.goods,b.goods],['power','mine',2,0,4,0])
      tail=[[0,60]]
      break
    case 'construct':
      assert.deepEqual([s.pickup,s.selected],[16,14])
      assert.ok(path.some(q=>q.docks.includes(16)&&q.route[0]===16))
      assert.deepEqual([a.score,b.score,a.last.route,b.origins,a.built,b.built],[2,0,[16,17,18],[14],[15,17],[15,17]])
      tail=[[2,3],[0,20],[8,3],[0,20],[16,3],[0,20]]
      break
    case 'merge':
      assert.deepEqual([s.wantedName,s.selection.length,a.lastPick.length,b.lastPick.length,a.earned,b.earned,a.wantedName,b.wantedName],
        ['葡萄',4,5,4,2,1,'青梨','柠檬'])
      tail=[[16,3],[0,30]]
      break
    default:throw Error('缺少动作断言')
  }
  assert.equal(b.status,'playing')
  const [x,y]=[main,other].map(r=>after(r.createScene(r.config),r.inputs,tail))
  if('level' in x)assert.deepEqual([x.level,y.level],[1,0])
  if('charging' in x)assert.ok(x.next.goal.z>x.z&&y.next.goal.z<y.z)
  if('output' in x)assert.deepEqual([x.goods-a.goods,y.goods-b.goods],[2,0])
  if('docks' in x)assert.deepEqual([x.origins,y.origins],[[16,18],[]])
  if('wantedName' in x)assert.notEqual(x.wantedName,y.wantedName)
  return {runs:tail,mainHash:digest(x),alternateHash:digest(y),mainHint:x.hint,alternateHint:y.hint}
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
  const nextProbe=prove(main,other,h)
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
    evidence:{id,proposal:main.proposal,decision:main.change,nextProbe,opening:facts(main.states[firstTick],firstTick),before:facts(before,h),after:facts(after,lastTick),alternate:facts(alt,other.inputs.length),
      differencesAtStep:1+h+tail.findIndex((m,k)=>m!==main.inputs[h+k]),
      startHash:digest(before),endHash:digest(after),altHash:digest(alt),
      beforeRuns:pack(main.inputs.slice(0,h)),afterRuns:pack(main.inputs.slice(h,lastTick)),alternateRuns:pack(tail),
      maskEvents:main.events.filter(([t])=>t<=lastTick),alternateEvents:other.events.filter(([t])=>t>h),
      traceHash:digest(main.states.slice(0,lastTick+1).map(digest)),alternateTraceHash:digest(other.states.slice(h).map(digest))}})
}
export async function all(){
  const items=[]
  for(let i=0;i<specs.length;i++)items.push(await record(i))
  assert.equal(new Set(items.map(t=>t.clip.engine)).size,6)
  return items
}
