// 六分支交叉复核，单线程。只调用公开场景、控制器、运行时和允许的回放协议。
import {strict as assert} from 'node:assert'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import * as shared from '../../phase5c/playback.mjs'
import {advanceClock,clockRate} from '../../../studio/forge/runtime.mjs'
import {tracePair,apply,applyTouches,gesturesFor,factory,displaySchedule,touchSchedule,toMask,digest} from './index.mjs'
const write=process.argv.includes('--record'),dry=process.argv.includes('--dry')
const dims={engines:['construct','expedition'],patterns:['sweep','switch','pulse'],feels:['flow','weight','snap'],
  targets:[3,5,7],difficulties:['normal','hard','easy'],worlds:['ink','dusk','alpine','neon'],seeds:[1,4967,9999],
  tempos:['standard','steady','think','watch','strike','relaxed','quick']}
const relative=p=>new URL(p,import.meta.url)
const record={synthetic:true,humanEvidence:false,dims,source:{},rows:{},counterexamples:{},errors:[]}
const files=['./index.mjs','./matrix.mjs','../../phase5c/playback.mjs','../../../studio/forge/runtime.mjs',
  ...dims.engines.flatMap(engine=>['index.mjs','adapter.mjs','tests/replay.mjs'].map(f=>'../../../production/forge/'+engine+'/'+f))]
for(const p of files)record.source[p]=createHash('sha256').update(await readFile(relative(p))).digest('hex')
const negative=()=>({won:0,lost:0,playing:0,best:0})
const samples={}
function row(){
  return {n:0,won:0,protocol:0,keyExact:0,touchExact:0,scheduleExact:0,sameRuns:0,sameEnd:0,
    sameEffects:0,sameScores:0,sameFrame:0,keys:[Infinity,0],taps:[Infinity,0],differentClock:0,maxDeltaMs:0,segmentRounding:0,maxGroupErrorNs:0,
    dropAction:negative(),dropMotion:negative(),dropLastTap:negative(),idle:negative(),timing:{},seeds:{}}
}
const observe=(a,n)=>{a[0]=Math.min(a[0],n);a[1]=Math.max(a[1],n)}
function trackNegative(c,r,name,s){
  r[name][s.status]++
  r[name].best=Math.max(r[name].best,s.score)
  if(s.status==='won')record.counterexamples[c.engine+'.'+c.pattern+'.'+name]??={c,name,tick:s.tick,score:s.score}
}
async function checkTouchClock(c,tape,build){
  const scene=build(c),controller=gesturesFor(c),queue=touchSchedule(c,tape)
  let debt=0,ms=0,continuous=0,award=0,idx=0,offset=0,tick=0,taps=0
  let s=scene.snapshot()
  for(const [at,x,y,n,elapsed] of queue){
    assert.equal(tick,at)
    if(x!==null){
      assert.equal(controller.pending(),false)
      assert.equal(controller.tap(x,y,s),true)
      taps++
    }
    const rate=clockRate(c,controller.pending(),award)
    let steps=0
    debt=advanceClock(debt,elapsed*rate/1000,dt=>{
      continuous+=1000/(60*rate)
      const input=controller.pending()?controller.step(s)||{}:{}
      assert.equal(toMask(input),tape.runs[idx][0])
      if(++offset===tape.runs[idx][1]){idx++;offset=0}
      scene.step(dt,input);steps++;tick++
      s=scene.snapshot()
    })
    assert.equal(steps,n)
    ms+=elapsed;award=Math.max(0,award-elapsed)
    if(tape.events.some(([t])=>t===tick))award=124
  }
  assert.equal(taps,tape.taps.length);assert.equal(idx,tape.runs.length)
  assert.equal(tick,tape.frame);assert.equal(Math.round(continuous),tape.ms)
  assert.ok(Math.abs(continuous-ms)<.000001,'分段与逐帧累计偏差达 1 纳秒')
  assert.equal(await digest(s),tape.end)
  return {ns:Math.abs(continuous-ms)*1e6,bySegment:Math.round(ms),byFrame:Math.round(continuous)}
}
async function check(c,r,id){
  const build=factory(c)
  const pair=await tracePair(c)
  const {keys,touch,match}=pair
  const prior=await shared.trace(c)
  assert.deepEqual(keys,prior)
  assert.deepEqual(displaySchedule(c,keys),shared.displaySchedule(c,prior))
  r.protocol++
  assert.equal(keys.reset,true)
  assert.equal(keys.status,'won')
  assert.ok(touch)
  assert.ok(touch.reset)
  assert.equal(touch.status,'won');r.won++
  r.sameRuns+=+match.inputs;r.sameEnd+=+match.end;r.sameEffects+=+match.effects
  r.sameScores+=+match.scores;r.sameFrame+=+match.frames
  assert.ok(match.frames&&match.logic&&match.outcome&&match.effects&&match.scores)
  if(c.engine==='expedition')assert.ok(match.end&&match.inputs)
  observe(r.keys,keys.frame);observe(r.taps,touch.taps.length)
  r.differentClock+=+(keys.ms!==touch.ms)
  r.maxDeltaMs=Math.max(r.maxDeltaMs,Math.abs(keys.ms-touch.ms))
  const timing=r.timing[c.tempo]??={n:0,unequal:0,maxDeltaMs:0}
  timing.n++;timing.unequal+=+(keys.ms!==touch.ms);timing.maxDeltaMs=Math.max(timing.maxDeltaMs,Math.abs(keys.ms-touch.ms))
  if(!match.end)record.counterexamples[id+'.cursor']??={c,keyHash:keys.end,touchHash:touch.end,sameEffects:match.effects}
  const game=build(c)
  apply(game,keys.runs)
  assert.equal(await digest(game.snapshot()),keys.end);r.keyExact++
  game.reset()
  applyTouches(game,c,touch)
  assert.equal(await digest(game.snapshot()),touch.end);r.touchExact++
  game.reset()
  shared.apply(game,touch.runs)
  assert.equal(await digest(game.snapshot()),touch.end)
  const timingCheck=await checkTouchClock(c,touch,build);r.scheduleExact++
  r.maxGroupErrorNs=Math.max(r.maxGroupErrorNs,Number(timingCheck.ns.toFixed(5)))
  if(timingCheck.byFrame!==timingCheck.bySegment){
    r.segmentRounding++
    record.counterexamples[id+'.rounding']??={c,...timingCheck}
  }
  for(const [name,mask] of [['dropAction',15],['dropMotion',16],['idle',0]]){
    game.reset()
    const s=apply(game,keys.runs,v=>v&mask)
    trackNegative(c,r,name,s)
  }
  game.reset()
  const short=applyTouches(game,c,{...touch,taps:touch.taps.slice(0,-1)})
  trackNegative(c,r,'dropLastTap',short)
  r.seeds[c.seed]=(r.seeds[c.seed]||0)+1
  if(!samples[id]&&c.target===5&&c.feel==='weight'&&c.difficulty==='normal'&&c.tempo==='think')
    samples[id]={c,...pair}
}
for(const engine of dims.engines)for(const pattern of dims.patterns){
  const id=engine+'.'+pattern
  const r=record.rows[id]=row()
  for(const feel of dims.feels)for(const difficulty of dims.difficulties)for(const target of dims.targets)
    for(const world of dims.worlds)for(const seed of dims.seeds){
      const c={engine,pattern,world,feel,difficulty,target,seed,tempo:dims.tempos[r.n%dims.tempos.length]}
      r.n++
      try{await check(c,r,id)}
      catch(e){
        if(record.errors.length<3)console.error(c,e.message.slice(0,190))
        record.errors.push({c,reason:e.message.slice(0,260)})
      }
    }
  console.log(id,r.n,r.won,r.scheduleExact,r.keys,r.taps,'sameEnd',r.sameEnd,'Δms',r.maxDeltaMs)
}
for(const p of files)assert.equal(createHash('sha256').update(await readFile(relative(p))).digest('hex'),record.source[p],p+' 在执行期间变更')
for(const [file,v] of [['matrix',record],['examples',samples]]){
  const path=relative('./evidence/'+file+'.json')
  if(write)await writeFile(path,JSON.stringify(v,null,2)+'\n',{flag:'wx'})
  else if(!dry){
    const saved=JSON.parse(await readFile(path,'utf8'))
    if(file==='matrix'){
      const changes=files.filter(p=>saved.source[p]!==v.source[p])
      if(changes.length)console.warn('来源摘要已变，以下仅比较实际重放结果，未重写旧数据',changes)
      const {source:oldSource,...expected}=saved,{source:newSource,...actual}=v
      assert.deepEqual(actual,expected)
    }else assert.deepEqual(saved,v)
  }
}
console.log('errors',record.errors.length)
if(record.errors.length)process.exitCode=1
