import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {moments} from './moments.mjs'
import {momentTime} from '../moments.mjs'
import {batonKit} from '../portable/baton.mjs'
import {encodeStep,decodeStep} from '../portable/transfer.mjs'
const kit=batonKit()
const stateOnly=process.argv.includes('--state-only')
const record=process.argv.includes('--record')
assert.ok(!(record&&stateOnly),'纯状态复验不写凭据')
const lumaRefs=stateOnly?null:(await import('./build.mjs')).lumaRefs
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'

import {base,read,hash,digest,decode,expand} from './choreography.mjs'
import {bundle} from './package.mjs'
import {clips,manifest,posts} from './manifest.mjs'
import {takeOver} from '../takeover.mjs'
import {decorate} from '../../forge/finish.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {knownClip,clipFile} from '../series.mjs'
import {timing} from './takes.mjs'
import {renderer,stable} from './art.mjs'
import {fromParams,toPath} from '../model.mjs'
const timelines=read('./timeline.json'),choices=read('./choices.json'),origins=read('./origins.json')
const run=(cmd,args)=>execFileSync(cmd,args,{windowsHide:true,maxBuffer:32<<20})
const filename=name=>fileURLToPath(base(name))
function probe(name){
  const streams=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',filename(name)])).streams
  assert.equal(streams.length,1)
  const [s]=streams
  assert.deepEqual([s.width,s.height],[manifest.width,manifest.height])
  return s
}
function verifyMedia(c,origin){
  for(const key of [c.video,c.poster,c.hero.image,c.handoff.image])assert.equal(hash(readFileSync(base(key))),origin.media[key])
  if(stateOnly)return null
  for(const key of [c.poster,c.hero.image,c.handoff.image])assert.equal(probe(key).codec_name,key===c.poster?'mjpeg':'png')
  const v=probe(c.video)
  assert.deepEqual([v.codec_name,v.pix_fmt,v.avg_frame_rate,Number(v.nb_frames),v.color_space],['h264','yuv420p','30/1',c.frames,'bt709'])
  const ref=lumaRefs.get(c.id)
  assert.equal(hash(ref),origin.lumaHash)
  const bytes=run('ffmpeg',['-v','error','-xerror','-threads','1','-filter_threads','1','-i',filename(c.video),'-vf',
    'scale=128:72:flags=area:in_range=tv:out_range=full:in_color_matrix=bt709:out_color_matrix=bt709,format=yuv444p,extractplanes=y',
    '-pix_fmt','gray','-threads','1','-f','rawvideo','-'])
  assert.equal(bytes.length,128*72*c.frames)
  assert.equal(ref.length,bytes.length)
  let high=0,total=0,worst=0
  for(let i=0;i<c.frames;i++){
    let sum=0
    for(let k=i*9216;k<(i+1)*9216;k++)sum+=Math.abs(bytes[k]-ref[k])
    const d=sum/9216
    total+=d
    if(d>high){high=d;worst=i}
  }
  const mean=total/c.frames
  assert.ok(high<4&&mean<2.5,c.id+' 亮度差超限 '+high+'/'+mean)
  return {mean:+mean.toFixed(4),max:+high.toFixed(4),worst}
}
assert.deepEqual(clips,await bundle(false))
assert.equal(new Set(posts.map(p=>p.id)).size,3)
assert.equal(new Set(clips.map(c=>c.config.world)).size,3)
assert.deepEqual(posts.map(p=>p.id),[101,102,103].map(n=>'clip-'+n))
assert.deepEqual(Object.keys(timelines),posts.map(p=>p.id))

const pixels=read('./pixels.json')
stable()
assert.deepEqual(pixels.renderer,renderer)
const results=[],links=[]
for(const [i,c] of clips.entries()){
  const {id,config,recipe}=c,t=timelines[id],proof=choices[i],origin=origins[i]
  const moment=moments.get(id)
  const px=pixels.clips[i]
  assert.deepEqual([px.id,px.exactFrames,px.first,px.handoff,px.hero,px.last],[id,c.frames,c.firstTick,c.handoff.tick,c.hero.tick,c.lastTick])
  assert.deepEqual([moment.frame,moment.tick,momentTime(moment)],[c.handoff.frame,c.handoff.tick,c.handoff.seek])
  assert.equal(choices[i].id,id)
  assert.equal(origin.id,id)
  const {createScene}=await import('../../../production/forge/'+config.engine+'/index.mjs')
  const make=decorate(createScene,true)
  const source=make(config),keys=expand(t.runs)
  const trace=[digest(source.snapshot())]
  for(const m of keys){
    source.step(1/60,decode(m))
    trace.push(digest(source.snapshot()))
  }
  assert.equal(digest(trace),proof.traceHash)
  const point=kit.seal(make,config,proof.beforeRuns,54)
  assert.ok(point)
  const fragment=encodeStep(point,config)
  assert.ok(fragment)
  assert.deepEqual(decodeStep(fragment,config),point)
  const resumed=kit.open(make,config,point)
  assert.equal(resumed.count,moment.tick)
  assert.equal(digest(resumed.s),proof.startHash)
  assert.equal(decodeStep(fragment,{...config,seed:config.seed+1}),null)
  assert.equal(kit.seal(make,config,[[0,moment.tick]]),null)
  // 不允许按键为空的开场，接手后两种按法都可单指走完。
  assert.ok(keys.slice(0,moment.tick).some(Boolean)&&keys.slice(c.firstTick,moment.tick).some(Boolean))
  for(const [mask] of [...proof.afterRuns,...proof.alternateRuns])assert.equal(mask&(mask-1),0)
  const jump=seconds=>takeOver(make,{id,ids:recipe.ids,recipe,config},timelines,seconds)
  for(let f=0;f<c.frames;f++){
    const seconds=f/30
    const {scene,frame,tick}=jump(seconds)
    assert.equal(f,frame)
    assert.equal(tick,t.firstTick+2*f)
    assert.equal(scene.snapshot().status,'playing')
    assert.equal(digest(scene.snapshot()),trace[tick])
    // 每帧都实际再走一步，含片尾。最后一帧之后新增的输入只用于可操作性检查。
    const input=keys[tick]??2
    scene.step(1/60,decode(input))
    if(tick<c.lastTick)assert.equal(digest(scene.snapshot()),trace[tick+1])
    else{
      const direct=make(config)
      for(const m of keys.concat(input))direct.step(1/60,decode(m))
      assert.notEqual(digest(scene.snapshot()),trace[tick])
      assert.deepEqual(scene.snapshot(),direct.snapshot())
    }
    if(f<c.frames-1){
      for(const m of keys.slice(tick+1,tick+2))scene.step(1/60,decode(m))
      assert.equal(digest(scene.snapshot()),trace[tick+2])
    }
  }
  for(const point of [c.handoff,c.hero]){
    const {scene,tick}=jump(point.seek)
    assert.equal(tick,point.tick)
    assert.equal(digest(scene.snapshot()),trace[tick])
  }
  for(const [runs,expected] of [[proof.afterRuns,proof.endHash],[proof.alternateRuns,proof.altHash]]){
    const {scene}=jump(c.handoff.seek)
    for(const m of expand(runs))scene.step(1/60,decode(m))
    assert.equal(digest(scene.snapshot()),expected)
    scene.reset();assert.equal(digest(scene.snapshot()),trace[0])
  }
  // 剧情和棋盘可先读完再下手。拍星只改变横移时长，保持快门时刻不变。
  const [low,high,varied]=timing[config.engine]
  for(let n=low;n<=high;n++){
    const {scene}=jump(c.handoff.seek)
    for(const [mask,ticks] of varied(n))for(let k=0;k<ticks;k++)scene.step(1/60,decode(mask))
    const s=scene.snapshot()
    assert.deepEqual([s.status,s.score],['playing',proof.after.score],id+' 换节奏 '+n)
  }
  assert.equal(proof.after.status,'playing')
  assert.ok(['playing','lost'].includes(proof.alternate.status))
  assert.notEqual(proof.altHash,proof.endHash)
  const endings=[]
  if(config.engine==='story'){
    // 成片停在收下结局之前。再确认一次，核对赢与输，不能把预览报作通关。
    for(const runs of [proof.afterRuns,proof.alternateRuns]){
      const {scene}=jump(c.handoff.seek)
      for(const m of expand(runs))scene.step(1/60,decode(m))
      const v=scene.snapshot()
      assert.equal(v.phase,'reply')
      assert.equal(v.score,4)
      assert.equal(v.options[v.selected].label,'收下结局')
      for(const m of [16,16,16,16,0])scene.step(1/60,decode(m))
      const {score,status,ending}=scene.snapshot()
      assert.deepEqual(ending,v.ending)
      endings.push({id:ending.id,status,score})
    }
    assert.deepEqual(endings,[{id:'together',status:'won',score:5},{id:'dry',status:'lost',score:4}])
  }else assert.ok(proof.after.score>proof.alternate.score)
  assert.ok(proof.decision.through-proof.decision.from<60)
  assert.deepEqual(keys.slice(0,moment.tick),expand(proof.beforeRuns))
  assert.ok(proof.decision.from>c.handoff.tick)
  assert.deepEqual(proof.decision.from,proof.differencesAtStep)
  assert.throws(()=>takeOver(make,{id,ids:recipe.ids,recipe,config},{[id]:{...t,sig:t.sig+'?'}},c.handoff.seek))
  assert.throws(()=>takeOver(make,{id,ids:recipe.ids,recipe,config},{[id]:{...t,runs:[]}},c.handoff.seek))
  const imported=read('./recipes/'+id+'.json')
  assert.deepEqual(readRecipe(imported).config,config)
  const edit=readRecipe({version:1,ids:recipe.ids,options:{...recipe.options,seed:config.seed+1}})
  assert.deepEqual(edit.config,{...config,seed:config.seed+1})
  const register=knownClip(id)
  // 自带回放不依赖登记。完成登记后附加校验主站改编链接。
  if(register){
    assert.equal(clipFile(id),'./season17/reels/'+id)
    const remix=toPath(recipe,id)
    const result=fromParams(new URL(remix,'http://127.0.0.1').searchParams)
    assert.equal(result.postId,id)
    assert.deepEqual(readRecipe(result.recipe).config,config)
  }else assert.throws(()=>toPath(recipe,id))
  links.push({id,fragment,local:c.video,handoff:c.handoff,recipe:'./recipes/'+id+'.json',replay:'./replay.html?clip='+id})
  const media=verifyMedia(c,origin)
  console.log(id,c.frames,'帧',c.handoff.frame,'接手',proof.before.score,'→',proof.after.score,'或',proof.alternate.score,stateOnly?'媒体哈希通过':'平均亮度差 '+media.mean,register?'片库已登记':'待片库登记')
  results.push({id,engine:config.engine,pattern:config.pattern,frames:c.frames,signature:t.sig,media,hero:c.hero,handoff:c.handoff,
    endings,before:proof.before.score,after:proof.after.score,other:proof.alternate.score,traceHash:proof.traceHash,
    timingTest:{low,high,passed:high-low+1},batonRoundtrip:true,badSeedAndNoInputRejected:true,recipeImport:true,editSeed:edit.config.seed,seekMatched:c.frames,nextStepMatched:c.frames,invalidRejected:2,alternateMatched:true,reset:true})
}
const report={author:manifest.credit,frames:results.reduce((n,r)=>n+r.frames,0),results}
if(record)writeFileSync(base('./acceptance.json'),JSON.stringify(report,null,2)+'\n')
else {
  const accepted=read('./acceptance.json')
  if(stateOnly)for(const r of accepted.results)r.media=null
  assert.deepEqual(report,accepted)
}
if(record)writeFileSync(base('./links.json'),JSON.stringify(links,null,2)+'\n')
else assert.deepEqual(links,read('./links.json'))
console.log('通过',report.frames,'帧，均已用 takeOver 复演')
