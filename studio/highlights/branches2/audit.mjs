// 只用 Node 复验候选来源、角色、两路输入、配方签名、网页检查与交付摘要。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {ledger,replay} from './replay.mjs'
import {sourceCatalog,openSource,hash,sha,root,paths,decode} from './source.mjs'
import {stories} from './manifest.mjs'
import {stories as previous} from '../stories/manifest.mjs'
import {lookup,signature,href} from '../model.mjs'

const read=name=>readFileSync(root('./'+name))
const checks=JSON.parse(read('checks.json')),entry=JSON.parse(read('entry.json'))
const sum=name=>sha(read(name))
for(const summary of [checks,entry]){
  assert.equal(summary.externalRequests,0)
  assert.equal(summary.replaysSha256,sum('replays.json'))
  assert.equal(summary.manifestHash,hash(stories))
  assert.deepEqual(summary.results.map(s=>s.id),stories.map(s=>s.id))
}
assert.equal(ledger.format,'zaochang/branches/1')
assert.deepEqual([ledger.hz,ledger.fps,ledger.width,ledger.height,ledger.audio],[60,30,960,540,false])
assert.equal(entry.mode,'combined-in-memory')
assert.equal(entry.deviceTest,false)

const reasons={
  drive:'不改方向输入，只改加速。第三道门和出路面的片刻都可见。',
  jump:'第二跳松键仅差一个逻辑步，落点分开，而且掉回去的一路还能继续爬。',
  aim:'金鸟刚进框与对焦完成相差六步，两侧各按两次快门。',
  pulse:'两边同拍按键，分数相同，回能与错轨有字样和能量格双重反馈。',
  deck:'各打两张，亮灯进选牌与保留能量继续打牌形成不同界面。',
  idle:'三次高价成交与新楼落成的画面、手头币数都能查证。',
  merge:'同一颗蓝莓出发，长短两条连线落到不同的新订单。',
  logic:'左右两侧都能亮两个圈，省下的步数和剩余的箱子位置不同。'
}
const catalog=[...sourceCatalog].filter(([id])=>Number(id.slice(5))<=52)
assert.equal(catalog.length,52)
const sets=new Map()
const candidates=[]
for(const [id,{t}] of catalog){
  const e=lookup.get(id)
  assert.equal(t.sig,signature(e.recipe),id)
  if(!sets.has(e.config.engine))sets.set(e.config.engine,[])
  sets.get(e.config.engine).push(id)
  if(!reasons[e.config.engine])continue
  const {masks,source,createScene}=await openSource(id)
  const game=createScene(source.config)
  let playable=0,first=null
  for(let tick=1;tick<=t.lastTick;tick++){
    game.step(1/60,decode(masks[tick-1]))
    if(tick<=t.firstTick||(tick-t.firstTick)%t.stride)continue
    const s=game.snapshot()
    if(s.status==='playing'&&s.score>0){
      playable++
      first??=(tick-t.firstTick)/t.stride
    }
  }
  const pair=ledger.pairs.find(x=>x.id===id)
  if(pair)assert.ok(pair.frame>=first&&pair.frame<t.frames)
  candidates.push({id,engine:source.config.engine,world:source.config.world,pattern:source.config.pattern,frames:t.frames,
    firstScoredPlayableFrame:first,scoredPlayableFrames:playable,chosen:!!pair})
}
candidates.sort((a,b)=>a.id.localeCompare(b.id))
assert.equal(candidates.length,20)
const coverage=Object.fromEntries([...sets.keys()].sort().map(engine=>{
  const items=previous.concat(stories).filter(s=>lookup.get(s.id).config.engine===engine)
  assert.equal(items.length,1)
  return [engine,items[0].id]
}))
const rows=[]
let videoBytes=0,posterBytes=0
for(const [index,story] of stories.entries()){
  const {id,prompt}=story,p=ledger.pairs[index],proof=checks.results[index],ui=entry.results[index]
  assert.equal(p.id,id)
  assert.deepEqual(Object.keys(story).sort(),['a','b','id','prompt'])
  assert.ok(prompt.endsWith('？')&&[...prompt].length<=24)
  assert.ok(ui.switched&&ui.played&&ui.repeated&&ui.started&&ui.reset)
  assert.deepEqual([ui.href,ui.prompt,ui.tick,ui.score,ui.box.overflowX],[href(id),prompt,p.tick,p.score,0])
  const state=await replay(id)
  assert.deepEqual(state,proof.branch)
  assert.ok(state.continued.every(s=>s.status==='won'&&s.score===p.source.config.target))
  for(const [j,key] of paths.entries()){
    const lane=story[key]
    assert.deepEqual(Object.keys(lane).sort(),['outcome','poster','title','video'])
    assert.ok(lane.title.length<=14&&lane.outcome.length<=25)
    assert.ok(lane.video.startsWith('./reels/')&&lane.poster.startsWith('./reels/'))
    videoBytes+=p.media[id+'-'+key+'.mp4'].bytes
    posterBytes+=p.media[id+'-'+key+'.jpg'].bytes
    assert.ok(proof.pictures[j].peak<4&&proof.pictures[j].originalError<4&&proof.pictures[j].posterError<4)
    assert.equal(proof.pictures[j].frames,p.frames)
  }
  assert.ok(proof.posterChange>.005&&proof.startError<2&&proof.commonPeak<2)
  rows.push({id,href:href(id),frame:p.frame,tick:p.tick,seconds:p.seconds,posterFrame:p.posterFrame,
    steps:p.steps,firstDifference:p.firstDifferentInput,reason:reasons[p.source.config.engine],restarted:true,
    resumes:state.continued.map(r=>r.after)})
}
const f=checks.results.flatMap(r=>r.pictures)
const report={internal:true,deviceTest:false,originals:catalog.length,candidates,coverage,rows,
  videoBytes,posterBytes,decodedFrames:f.reduce((n,s)=>n+s.frames,0),
  maxLumaError:Math.max(...f.map(s=>s.peak)),maxSourceError:Math.max(...f.map(s=>s.originalError)),
  maxPosterError:Math.max(...f.map(s=>s.posterError)),
  files:Object.fromEntries(['manifest.mjs','takes.mjs','replays.json','checks.json','entry.json','compare-1.jpg','compare-2.jpg'].map(n=>[n,sum(n)]))}
assert.equal(report.decodedFrames,checks.frames)
if(process.argv.includes('--save'))writeFileSync(root('./acceptance.json'),JSON.stringify(report,null,2)+'\n')
assert.deepEqual(report,JSON.parse(read('acceptance.json')))
console.log('PASS',report.originals,'originals,',candidates.length,'candidates,',rows.length,'new pairs,',sets.size,'engines in combined selection')
console.log('PASS',report.decodedFrames,'decoded frames in saved audit,',rows.length*2,'branch continuations won, all restarted')
