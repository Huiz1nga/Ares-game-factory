// 无浏览器的交付检查。可在第六季并入 series 前后分别运行。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {manifest as m,season} from './manifest.mjs'
import {posts} from './catalog.mjs'
import {resolve,sha} from './source.mjs'
import {feed,channels,signature} from '../model.mjs'
import {knownClip,clipFile} from '../series.mjs'
const read=file=>readFileSync(new URL(file,import.meta.url))
const json=file=>JSON.parse(read(file))
const timeline=json(m.timeline),origins=json(m.origins),recipes=json(m.recipes)
const media=json('./reels/metadata.json'),checks=json('./reels/checks.json'),mobile=json('./mobile.json')
const before=feed.filter(p=>Number(p.id.slice(5))<=52)
assert.deepEqual(before.map(p=>p.id).sort(),Array.from({length:52},(_,i)=>'clip-'+String(i+1).padStart(2,'0')))
assert.equal(season.base,'./season6/')
assert.deepEqual([m.credit,m.synthetic,m.humanEvidence,m.width,m.height,m.fps,m.hz],['造场出品',true,false,1280,720,30,60])
for(const key of ['synthetic','humanEvidence','width','height','fps','hz'])assert.equal(m[key],media[key])
assert.equal(checks.externalRequests,0)
assert.deepEqual(m.clips.map(c=>c.id),posts.map(p=>p.id))
for(const obj of [origins,recipes,timeline])assert.deepEqual(Object.keys(obj),posts.map(p=>p.id))
const registered=posts.filter(p=>knownClip(p.id)).length
assert.ok(registered===0||registered===posts.length)
const counts=new Map()
const note=e=>counts.set(e,(counts.get(e)||0)+1)
for(const row of before)note(row.config.engine)
const rows=[],review=[]
for(const [i,c] of m.clips.entries()){
  const {id,engine,pattern,recipe,hero,handoff}=c
  const {config}=resolve(posts[i]),prior=before.filter(p=>p.config.engine===engine)
  assert.equal(prior.length,0,id)
  note(engine)
  assert.equal(c.id,'clip-'+(53+i))
  assert.equal(config.engine,engine)
  assert.equal(config.pattern,pattern)
  assert.ok(channels.has(c.author))
  assert.deepEqual(recipe,recipes[id])
  const t=timeline[id],mrec=media.clips[i],report=checks.checks[i]
  assert.deepEqual([mrec.id,report.id,mrec.config],[id,id,config])
  assert.deepEqual([t.sig,t.ids,t.firstTick,t.lastTick,t.frames,t.stride],[signature(recipe),recipe.ids,c.firstTick,c.lastTick,c.frames,2])
  assert.equal(sha(JSON.stringify(t.runs)),mrec.proof.inputHash)
  assert.equal(c.duration,mrec.cut.seconds)
  for(const [name,mark,record] of [['hero',hero,mrec.still],['handoff',handoff,mrec.handoff]]){
    assert.equal(sha(read(mark.image)),record.sha256)
    assert.equal(mark.tick,record.tick)
    assert.equal(mark.frame,Math.floor(mark.seek*m.fps))
    assert.equal(mark.seconds,mark.frame/m.fps)
    assert.equal(mark.tick,t.firstTick+t.stride*mark.frame)
    assert.ok(mark.frame>0&&mark.frame<t.frames-1,id+' '+name)
  }
  assert.equal(handoff.seconds,report.takeover.branch.seconds)
  assert.ok(handoff.prompt.length>=8)
  assert.equal(report.playback.handoff.tick,handoff.tick)
  assert.ok(report.playback.handoff.rgbMae<9&&report.picture.liveCheck.maxError<4)
  for(const [attr,ext] of [['video','.mp4'],['poster','.jpg']]){
    assert.equal(c[attr],'./reels/'+id+ext)
    assert.equal(sha(read(c[attr])),mrec.media[id+ext].sha256)
    if(registered)assert.equal(clipFile(id)+ext,season.base+c[attr].slice(2))
  }
  const pending=origins[id].filter(r=>r.decision!=='pass')
  assert.equal(Boolean(c.note),pending.length>0)
  for(const r of pending)review.push({id,key:r.key,decision:r.decision,issue:r.issue,note:c.note})
  assert.equal(report.takeover.resumes.length,5)
  assert.ok(report.takeover.resumes.every(a=>a.won&&a.resetAndReplayed))
  assert.deepEqual(report.newRuns.map(r=>r.delay),Array.from({length:16},(_,j)=>j))
  assert.ok(report.newRuns.every(r=>r.status==='won'&&r.score===config.target))
  assert.ok(report.takeover.allFramesPlayable&&report.frames===c.frames)
  assert.equal(mobile.results[i].id,id)
  assert.equal(mobile.results[i].actions.length,2)
  rows.push({id,channel:channels.get(c.author).name,
    picks:recipe.options.picks,frames:c.frames,score:[mrec.motion.startScore,mrec.motion.endScore],
    heroFrame:hero.frame,handoffFrame:handoff.frame,seek:handoff.seek,action:handoff.prompt,effect:report.takeover.branch.effect})
}
assert.deepEqual([...new Set(m.clips.map(c=>c.engine))].sort(),['deduce','dispatch'])
for(const e of ['dispatch','deduce']){
  const variants=m.clips.filter(c=>c.engine===e).map(c=>c.pattern)
  assert.deepEqual(variants.sort(),['pulse','sweep','switch'])
}
assert.equal(counts.size,23)
assert.equal(review.length,3)
assert.ok(review.every(r=>r.decision==='manual'&&r.key.startsWith('@')&&r.note.includes('作者改编')))
assert.ok([...counts.values()].every(n=>n>=2))
const files=['catalog.mjs','manifest.mjs','timeline.json','origins.json','recipes.json','reels/metadata.json','reels/checks.json','mobile.json','contact.jpg']
const result={
  episodes:before.length+rows.length,engines:Object.fromEntries([...counts.entries()].sort()),review,
  synthetic:true,humanEvidence:false,deviceTest:false,shots:rows.length,frames:checks.frames,
  scoreChanges:media.clips.reduce((n,c)=>n+c.cut.scores.length,0),
  resumeAndReset:checks.checks.flatMap(c=>c.takeover.resumes).length,
  branchWins:checks.checks.flatMap(c=>c.newRuns).length,
  handoffMaxRGB:Math.max(...checks.checks.map(c=>c.playback.handoff.rgbMae)),
  maxLumaError:Math.max(...checks.checks.map(c=>c.picture.liveCheck.maxError)),
  videoBytes:checks.videoBytes,posterBytes:checks.posterBytes,
  digests:Object.fromEntries(files.map(f=>[f,sha(read(f))])),rows,
}
if(process.argv.includes('--save'))writeFileSync(new URL('./acceptance.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
assert.deepEqual(json('./acceptance.json'),result)
console.log('PASS',result.episodes,'episodes with S6,',counts.size,'engines, min',Math.min(...counts.values()),'clips per engine')
console.log('S6',registered?'registered':'ready to register',result.frames,'frames,',result.scoreChanges,'score changes,',result.branchWins,'branch wins')
for(const r of review)console.log(r.id,r.key,r.decision,r.note)
