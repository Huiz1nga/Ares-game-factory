// 只用 Node 复验候选来源、角色、两路输入、配方签名、网页检查与交付摘要。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {ledger,replay} from './replay.mjs'
import {sourceCatalog,openSource,hash,sha,root,paths,decode} from './source.mjs'
import {stories} from './manifest.mjs'
import {resolve} from '../season6/source.mjs'
import {signature,href} from '../model.mjs'
import {clips} from '../season6/manifest.mjs'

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
assert.deepEqual([ledger.hz,ledger.fps,ledger.width,ledger.height,ledger.audio],[60,30,1280,720,false])
assert.equal(entry.mode,'merged')
assert.equal(entry.deviceTest,false)
assert.equal(entry.catalogHash,hash(clips))
assert.equal(entry.originals.length,clips.length)
for(const [i,c] of clips.entries()){
  const u=entry.originals[i]
  assert.deepEqual([u.id,u.tick,u.tag,u.after],[c.id,c.handoff.tick,c.tag,u.before+1])
  assert.ok(u.reset&&u.recipeLinkChecked&&u.buttons.length>0)
}

const reasons={
  dispatch:'双果单的冷箱只有一个位置。多派一艇会堵住，片尾按 ↑ 撤一艇就能继续。',
  deduce:'竹里同一张换乘单，最后向左还是向右，分别对应山线和海线。一个丢心，一个交接成功。',
}
const catalog=[...sourceCatalog]
const sets=new Map()
const candidates=[]
for(const [id,{t}] of catalog){
  const e=resolve(sourceCatalog.get(id).post)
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
assert.equal(candidates.length,catalog.length)
const coverage=Object.fromEntries([...sets.keys()].sort().map(engine=>{
  const items=stories.filter(s=>resolve(sourceCatalog.get(s.id).post).config.engine===engine)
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
const report={internal:true,deviceTest:false,originals:catalog.length,scoredInUI:entry.originals.length,candidates,coverage,rows,
  videoBytes,posterBytes,decodedFrames:f.reduce((n,s)=>n+s.frames,0),
  maxLumaError:Math.max(...f.map(s=>s.peak)),maxSourceError:Math.max(...f.map(s=>s.originalError)),
  maxPosterError:Math.max(...f.map(s=>s.posterError)),
  files:Object.fromEntries(['manifest.mjs','takes.mjs','replays.json','checks.json','entry.json','compare-1.jpg'].map(n=>[n,sum(n)]))}
assert.equal(report.decodedFrames,checks.frames)
if(process.argv.includes('--save'))writeFileSync(root('./acceptance.json'),JSON.stringify(report,null,2)+'\n')
assert.deepEqual(report,JSON.parse(read('acceptance.json')))
console.log('PASS',report.originals,'originals,',candidates.length,'candidates,',rows.length,'new pairs,',sets.size,'engines in S6 selection')
console.log('PASS',report.decodedFrames,'decoded frames in saved audit,',rows.length*2,'branch continuations won, all restarted')
