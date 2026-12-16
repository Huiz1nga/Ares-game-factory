// 只读两季时间轴与源清单；仅 --save 写本目录的比较证据和生产建议。
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {takeOver} from '../takeover.mjs'
import {assessCut,replayTrace} from './index.mjs'
import {programme} from './example.mjs'

const read=file=>readFileSync(new URL(file,import.meta.url))
const json=file=>JSON.parse(read(file))
const hash=data=>createHash('sha256').update(data).digest('hex')
const save=(file,data)=>writeFileSync(new URL(file,import.meta.url),JSON.stringify(data,null,2)+'\n')
const rounds=['../','../season2/'].map(path=>({
  table:json(path+'timeline.json'),meta:json(path+'reels/metadata.json'),
  hash:hash(read(path+'timeline.json')),
}))
const {order,clips,skipped}=await programme()
assert.equal(clips.length,20)
assert.deepEqual(skipped,[])
assert.equal(order.length,20)
const rows=[]
const tips={}
for(const {post,runs,createScene,pick} of clips){
  const {id,config}=post
  const season=rounds.findIndex(r=>Object.hasOwn(r.table,id))+1
  const round=rounds[season-1],record=round.meta.clips.find(c=>c.id===id)
  const original=round.table[id]
  assert.deepEqual(record.config,config)
  assert.deepEqual(record.ids,post.ids)
  assert.equal(hash(read('../../../production/forge/'+config.engine+'/index.mjs')),record.moduleSha256)
  assert.deepEqual(original.runs,runs)
  for(const k of ['firstTick','lastTick','frames','stride'])assert.equal(record.cut[k],original[k])
  const trace=replayTrace({config,createScene,runs})
  const {states,masks}=trace
  const scores=states.flatMap((s,t)=>t&&s.score!==states[t-1].score?[[t,s.score,s.status]]:[])
  assert.deepEqual(scores,record.proof.scores)
  assert.equal(states.length-1,record.proof.totalTicks)
  const manual=assessCut(trace,original)
  const auto=assessCut(trace,pick.cut)
  assert.ok(auto.ok)
  assert.equal(auto.rating,pick.rating)
  assert.equal(pick.review.tested,1+pick.review.discarded.reduce((s,d)=>s+d.count,0))
  const {timeline,cut,takeover,review,...detail}=pick
  assert.deepEqual(timeline.runs,runs)
  const get=(seconds,line=timeline)=>takeOver(createScene,post,{[id]:line},seconds)
  const pauseProbe=scene=>{
    for(let i=0;i<45;i++)scene.step(1/60,{})
    const s=scene.snapshot()
    return {status:s.status,...(config.engine==='jump'?{grounded:s.grounded}:{})}
  }
  const oldFrame=get(original.frames/30*.64,original)
  assert.deepEqual(oldFrame.scene.snapshot(),states[oldFrame.tick])
  const after=states[original.lastTick]
  const prevScore=scores.findLast(([t])=>t<=original.lastTick)
  const before={cut:manual.cut,startScore:states[original.firstTick].score,endScore:after.score,
    endStatus:after.status,feedbackTicks:original.lastTick-prevScore[0],
    tailTicks:Math.max(0,states.length-2-original.lastTick),actions:manual.metrics.actions,
    eligibleSeconds:manual.metrics.eligibleSeconds,scoreAt64:oldFrame.scene.snapshot().score,
    idle45:pauseProbe(get(original.frames/30*.64,original).scene),ok:manual.ok,rating:manual.rating??null,issues:manual.issues}

  // 所有采样帧必须与从初态逐步运行的状态相等，并且可以继续。
  for(let f=0;f<cut.frames;f++){
    const {scene,tick,frame}=get(f/30)
    assert.equal(frame,f)
    assert.equal(tick,cut.firstTick+2*f)
    assert.equal(states[tick].status,'playing')
    assert.deepEqual(scene.snapshot(),states[tick])
  }
  const mid=get(takeover.seconds)
  assert.equal(mid.tick,takeover.tick)
  assert.equal(mid.scene.snapshot().score,takeover.score)
  assert.ok(takeover.score>0)
  const atEnd=get(cut.seconds)
  assert.equal(atEnd.tick,cut.lastTick)
  assert.equal(atEnd.scene.snapshot().status,'playing')
  const actions=pick.events.filter(e=>e.kind!=='score'&&e.weight>0)
  assert.ok(actions.length>0&&states[cut.lastTick].score>states[cut.firstTick].score)
  // 分叉用新的方向键，验证表现真的会变化。另一路按原操作续打至原结局。
  const idle45=pauseProbe(get(takeover.seconds).scene)
  const left=get(takeover.seconds).scene,right=get(takeover.seconds).scene
  for(let i=0;i<18;i++){
    left.step(1/60,{left:true});right.step(1/60,{right:true})
  }
  const axis=config.engine==='drive'?'offset':'x'
  const a=left.snapshot(),b=right.snapshot()
  assert.ok(a[axis]<b[axis],id+' 反向接手未产生不同位置')
  assert.ok(a.status==='playing'&&b.status==='playing',id+' 方向分叉过早终止')
  for(let i=mid.tick;i<masks.length;i++){
    const mask=masks[i]
    const input=Object.fromEntries(['left','right','up','down','action'].map((key,j)=>[key,!!(mask&(1<<j))]))
    mid.scene.step(1/60,input)
  }
  assert.deepEqual(mid.scene.snapshot(),states.at(-1))
  assert.equal(mid.scene.snapshot().status,'won')
  mid.scene.reset()
  assert.deepEqual(mid.scene.snapshot(),states[0])
  const position=order.findIndex(r=>r.id===id)
  rows.push({season,id,engine:config.engine,world:config.world,sourceSHA256:record.moduleSha256,
    inputSHA256:hash(JSON.stringify(runs)),manual:before,
    suggested:{...detail,cut,takeover,position:position+1,orderReason:order[position].orderReason,review},
    verification:{idle45,sameStateFrames:cut.frames,scoreGain:pick.metrics.net,nonScoreEvents:actions.length,
      branchTicks:18,axis,left:a[axis],right:b[axis],resumed:'won',reset:true,tailPlaying:true}})
  tips[id]=timeline
  console.log(id,[original.firstTick,original.lastTick].join('-'),'→',[cut.firstTick,cut.lastTick].join('-'),
    'T'+takeover.tick,takeover.score+'分',pick.reasons[1])
}
const countSame=(items,k)=>items.slice(1).filter((x,i)=>x[k]===items[i][k]).length
const cases=rows.map(x=>x.suggested)
const stats={total:rows.length,manualAccepted:rows.filter(r=>r.manual.ok).length,
  manualTerminal:rows.filter(r=>r.manual.endStatus!=='playing').length,
  manualOverEight:rows.filter(r=>r.manual.cut.seconds>8).length,
  manualUnderOneSecondTail:rows.filter(r=>r.manual.tailTicks<60).length,
  manualScoredAt64:rows.filter(r=>r.manual.scoreAt64>0).length,
  proposedFrames:cases.reduce((a,c)=>a+c.cut.frames,0),
  minFeedbackTicks:Math.min(...cases.map(c=>c.metrics.feedbackTicks)),
  minTailTicks:Math.min(...cases.map(c=>c.metrics.tailTicks)),
  minHandoffRemainder:Math.min(...cases.map(c=>c.takeover.remainingTicks)),
  minScoreGain:Math.min(...cases.map(c=>c.metrics.net)),order:order.map(r=>r.id),
  adjacentBefore:['engine','world','author'].map(k=>[k,countSame(cases,k)]),
  adjacentAfter:['engine','world','author'].map(k=>[k,countSame(order,k)])}
console.log(stats)
if(process.argv.includes('--save')){
  save('./comparison.json',{scope:'internal-synthetic',hz:60,fps:30,timelineSHA256:rounds.map(r=>r.hash),stats,rows})
  save('./proposed.json',Object.fromEntries(order.map(r=>[r.id,tips[r.id]])))
}
