import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {profiles,readRecipe,compact} from '../../../../studio/forge/all.mjs'
import {assemble} from '../../../../studio/forge/export.mjs'
import {makeDemo} from '../../../../studio/forge/lens/index.mjs'
import {listGuides,measure} from '../harness/index.mjs'
import {reviewRecipe} from './index.mjs'

const url=name=>new URL('./'+name,import.meta.url)
const json=async name=>JSON.parse(await readFile(url(name+'.json'),'utf8'))
const [original,edited,other,broken,recording]=await Promise.all(
  ['original','edited','other-feel','unrestorable','recording'].map(json))
const observed=x=>x.status==='observed'
const none=r=>Object.values(r.levels).every(x=>x.status==='unknown')
const clone=structuredClone

test('实际导出重算，不读原话、标题、applied 和回执',async()=>{
  const data=compact(readRecipe(original))
  const fixed=await assemble(data,u=>readFile(u,'utf8'))
  let reads=0
  const protectedRecipe={...data,sha256:fixed.recipe.sha256}
  for(const key of ['text','original','title','applied','receipt','config','proof']){
    Object.defineProperty(protectedRecipe,key,{enumerable:true,get(){reads++;throw Error('must not be accessed')}})
  }
  const r=await reviewRecipe(protectedRecipe,recording)
  assert.equal(reads,0)
  assert.equal(r.restore.fingerprint,'matched')
  assert.deepEqual(r.restore.config,readRecipe(data).config)
  const fake={...protectedRecipe.options}
  const injected={...data,applied:{engine:'jump',status:'won',score:7},text:'example-only',options:fake}
  const clean=await reviewRecipe(injected,[])
  assert.equal(clean.restore.config.engine,'workshop')
  assert.equal(clean.restore.fingerprint,'missing')
  assert.ok(none(clean))
  assert.equal(JSON.stringify(clean).includes('example-only'),false)
})

test('四类对照，真实终局与材料摘要各有判据',async()=>{
  const lens=await reviewRecipe(original,undefined,{mode:'lens'})
  assert.equal(lens.run.source,'lens')
  assert.ok(observed(lens.levels.response))
  assert.equal(lens.levels.feedback.status,'unknown')
  assert.equal(lens.levels.point.status,'unknown')
  assert.equal(lens.levels.win.status,'unknown')
  const [a,b,c,d]=await Promise.all([original,edited,other,broken].map(x=>reviewRecipe(x,recording)))
  assert.equal(new Set([a,b,c].map(x=>x.run.consumedStreamSha256)).size,1)
  assert.ok(Object.values(a.levels).every(observed))
  assert.ok(a.levels.feedback.frame<a.levels.point.frame&&a.levels.point.frame<a.levels.win.frame)
  assert.equal(b.restore.config.challenge,'decision')
  assert.equal(b.restore.fingerprint,'different')
  assert.equal(b.run.end.goal.baseStatus,'won')
  assert.equal(b.run.end.status,'lost')
  assert.equal(b.levels.win.status,'unknown')
  assert.equal(a.run.end.score,b.run.end.score)
  assert.notEqual(a.restore.config.feel,c.restore.config.feel)
  assert.deepEqual({...a.restore.config,feel:c.restore.config.feel},c.restore.config)
  assert.equal(c.run.end.status,'playing')
  assert.equal(c.levels.win.status,'unknown')
  const fresh=await reviewRecipe(other)
  assert.ok(observed(fresh.levels.win))
  assert.ok(fresh.levels.win.frame>a.levels.win.frame)
  assert.equal(d.restore.status,'unrestorable')
  assert.equal(d.run,null)
  assert.ok(none(d))
})

test('不把录制截止、反复切工位、自动生产、短按缓存或缺少策略当通关',async()=>{
  const short=await reviewRecipe(original,[{action:true},{}])
  assert.equal(short.run.source,'provided')
  assert.equal(short.levels.feedback.status,'observed')
  assert.equal(short.levels.point.status,'unknown')
  assert.equal(short.levels.win.status,'unknown')
  const idle=clone(original)
  idle.options.picks[0]='~idle.sweep'
  const waiting=await reviewRecipe(idle,[{frames:720,keys:{}}])
  assert.ok(waiting.run.end.passive>0&&waiting.run.end.crystals>0)
  assert.ok(none(waiting))
  const missing=await reviewRecipe(original,undefined,{mode:'no-such-strategy'})
  assert.ok(none(missing))
  assert.equal(missing.levels.win.reason,'no-strategy')
  const blank=await reviewRecipe(original,[])
  assert.equal(blank.run.frames,0)
  assert.ok(none(blank))
})

test('真实采样间隔复用播放器积时、帧上限和缓存，释放后仍消费按下',async()=>{
  const partial={elapsedMs:4,keys:{action:true}}
  const first=await reviewRecipe(original,{samples:[partial]})
  assert.ok(none(first))
  assert.equal(first.run.ticks,0)
  const full=await reviewRecipe(original,{samples:[partial,{elapsedMs:14,keys:{}},{elapsedMs:450,keys:{}}]})
  assert.equal(full.run.elapsedSeconds,.468)
  assert.equal(full.run.ticks,7)
  assert.equal(full.levels.feedback.frame,2)
  assert.equal(full.levels.feedback.seconds,.018)
  assert.deepEqual(full.levels.feedback.sampled,[])
  assert.deepEqual(full.levels.feedback.keys,['action'])
  assert.ok(full.levels.feedback.simSeconds!==full.levels.feedback.seconds)
  assert.equal(full.levels.win.status,'unknown')
})

test('计时不足能记录失败但不臆断成功，拒绝失真的输入和不可还原的文件',async()=>{
  const wait=await reviewRecipe(original,[{frames:6000,keys:{}}])
  assert.ok(none(wait))
  assert.equal(wait.run.end.status,'lost')
  assert.ok(wait.run.remainingSamples>0)
  assert.equal(wait.run.loss.frame,wait.run.idle.loss.frame)
  for(const invalid of [null,{clock:'simulation',hz:60,runs:[[16,1]]},{runs:[[1,2]]},
    {clock:'player',hz:60,runs:[[32,1]]},{hz:30,inputs:[{}]},[{action:1}],[{score:1}],
    [{frames:108001,keys:{}}],{samples:[{elapsedMs:-1,keys:{}}]},{samples:[],inputs:[]}]){
    const r=await reviewRecipe(original,invalid)
    assert.ok(none(r))
    assert.equal(r.levels.win.reason,'invalid-recording')
    assert.equal(r.run,null)
  }
  for(const bad of [{...original,version:2},{...original,options:{}},
    {...original,options:{...original.options,seed:10000}},
    {...original,options:{...original.options,picks:['?unavailable',null,null]}},
    {...original,options:{...original.options,engine:'aim'}},{...original,ids:['bad-id',...original.ids.slice(1)]}]){
    const r=await reviewRecipe(bad,recording)
    assert.equal(r.restore.status,'unrestorable')
    assert.ok(none(r))
  }
})

function example({engine,pattern},i){
  const offers=(v)=>v.engine===engine&&v.pattern===pattern
  const direct=profiles.find(p=>p.available[0].some(offers))
  const a=direct||profiles.find(p=>p.available[0].some(v=>v.engine===engine))
  const pick=direct?direct.available[0].find(offers).key:'@'+engine+'.'+pattern
  const b=profiles.find(p=>p.id!==a.id&&p.available[1].length)
  const tempo=['relaxed','quick','steady','think','watch','strike'][i%6]
  const d=profiles.find(p=>![a.id,b.id].includes(p.id)&&p.available[2].some(v=>v.tempo===tempo))
  const both=[b.available[1][0].key,d.available[2].find(v=>v.tempo===tempo).key]
  const options={picks:[pick,...both],seed:1+i*227%9999,target:[3,5,7][i%3],difficulty:['normal','hard','easy'][i%3]}
  return {version:1,ids:[a.id,b.id,d.id],options}
}

test('按公开可选动作生成 75 个配方，与 60 Hz 原接口逐项交叉验证',async t=>{
  const counts={manual:0,auto:{response:0,feedback:0,point:0,win:0},lens:{response:0,feedback:0,point:0,win:0}}
  const absent=[]
  for(const [i,guide] of listGuides().entries()){
    const recipe=example(guide,i),c=readRecipe(recipe).config
    assert.equal(guide.engine,c.engine)
    assert.equal(guide.pattern,c.pattern)
    if(recipe.options.picks[0].startsWith('@'))counts.manual++
    const lens=makeDemo(c),stream=Array.from({length:lens.frames},(_,k)=>lens.keys(k))
    const reference=measure(c,stream)
    const short=await reviewRecipe(recipe,undefined,{mode:'lens'})
    assert.equal(short.run.ticks,reference.active.ticks)
    assert.deepEqual(short.run.end,reference.active.end)
    assert.deepEqual(short.run.idle.end,reference.idle.end)
    for(const [name,key] of [['feedback','firstFeedback'],['point','firstPoint'],['win','win']]){
      assert.equal(short.levels[name].frame,reference.active[key]?.frame)
      assert.equal(short.levels[name].seconds,reference.active[key]?.seconds)
      assert.equal(short.levels[name].tick,reference.active[key]?.tick)
    }
    const auto=await reviewRecipe(recipe)
    assert.ok(auto.run)
    if(!observed(auto.levels.feedback))absent.push(c.engine+'.'+c.pattern)
    for(const [mode,r] of [['auto',auto],['lens',short]]){
      assert.equal(observed(r.levels.win),r.run.end.status==='won')
      for(const [key,level] of Object.entries(r.levels))if(observed(level))counts[mode][key]++
    }
  }
  t.diagnostic(JSON.stringify({counts,absent}))
})

test('CLI 技术错误返回 2，正常复放返回 0',()=>{
  const run=(...input)=>spawnSync(process.execPath,[fileURLToPath(url('cli.mjs')),...input.map(x=>fileURLToPath(url(x+'.json')))],{encoding:'utf8'})
  const ok=run('original','recording'),bad=run('unrestorable','recording')
  assert.equal(ok.status,0)
  assert.equal(JSON.parse(ok.stdout).levels.win.status,'observed')
  assert.equal(bad.status,2)
  assert.ok(none(JSON.parse(bad.stdout)))
})
