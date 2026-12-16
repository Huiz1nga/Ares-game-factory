import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {lookup,signature} from '../../../studio/highlights/model.mjs'
import {takeOver} from '../../../studio/highlights/takeover.mjs'
import {createScene} from '../../../production/forge/traverse/index.mjs'
import {trailGuide} from '../../../studio/forge/trail-guide/index.mjs'
import {resume,applyRuns} from './replay.mjs'

const packet=JSON.parse(await readFile(new URL('./sample.json',import.meta.url)))
const {tick,runs}=packet, post=lookup.get('clip-90'), config=post.config
const play=()=>resume(createScene,config,packet)
const stop=(scene,mask,steps)=>applyRuns(scene,[[mask,steps],[0,48]])
const short=s=>({tick:s.tick,score:s.score,target:s.target,visited:s.visited,
  x:+s.x.toFixed(3),z:+s.z.toFixed(3),fuel:+s.fuel.toFixed(3),status:s.status})
const start=(await play()).snapshot()
assert.deepEqual([start.tick,start.score,start.target,start.speed,start.visited,start.dashes],[712,1,5,0,2,2])
assert.deepEqual(trailGuide(start).keys,['right'])
// Exercise the shared public protocol using only our own runs, with no video dependency.
const timeline={[post.id]:{sig:signature(post.recipe),ids:post.ids,firstTick:0,lastTick:tick,frames:tick/2+1,stride:2,runs}}
const legacy=takeOver(createScene,post,timeline,(tick/2+.5)/30)
assert.equal(legacy.tick,tick)
assert.deepEqual(start,legacy.scene.snapshot())
const report={cut:short(start),sameAsTakeOver:true,branches:{},range:{},mismatches:[],rejected:[]}
const follow=scene=>{
  let s=scene.snapshot()
  for(let i=0;s.status==='playing'&&i<350;i++){
    const mask=trailGuide(s).keys.reduce((m,k)=>m|1<<['left','right','up','down'].indexOf(k),0)
    s=applyRuns(scene,[[mask,10]])
  }
  assert.equal(s.status,'won')
  assert.equal(s.score,5)
  return short(s)
}
for(const [name,mask] of Object.entries({walk:2,sprint:18,ahead:4,idle:0})){
  const scene=await play(),s=stop(scene,mask,54)
  const branch=report.branches[name]={after:short(s)}
  assert.equal(s.score,mask===2?2:1)
  if(!mask){assert.equal(s.fuel,start.fuel);assert.equal(s.x,start.x);assert.equal(s.z,start.z)}
  if(mask===18){
    assert.deepEqual(trailGuide(s).keys,['left'])
    const recovered=stop(scene,1,42)
    assert.equal(recovered.score,2)
    branch.recovered=short(recovered)
  }
  if(mask===2||mask===18)branch.finish=follow(scene)
  scene.reset()
  assert.deepEqual(scene.snapshot(),createScene(config).snapshot())
}
assert.ok(report.branches.sprint.recovered.fuel<report.branches.walk.after.fuel)
// Timing window is empirical for this cut, not a filter on arbitrary players.
for(const mask of [2,18]){
  const wins=[]
  for(let hold=1;hold<=120;hold++){
    const scene=await play()
    if(stop(scene,mask,hold).score===2)wins.push(hold)
  }
  const expected=mask===2?[29,76]:[19,45]
  assert.deepEqual(wins,Array.from({length:expected[1]-expected[0]+1},(_,i)=>expected[0]+i))
  report.range[mask===2?'walk':'sprint']=[wins[0],wins.at(-1)]
}
for(const feel of ['flow','weight'])for(const target of [3,5,7]){
  if(feel===config.feel&&target===config.target)continue
  const c={...config,target,feel}
  let started=false
  await assert.rejects(resume(()=>{started=true},c,packet),/玩法设置不同/)
  assert.equal(started,false)
  // Deliberately unguarded counterexample, outside the acceptance path.
  const raw=applyRuns(createScene(c),runs)
  if(feel==='flow'){
    assert.equal(raw.x,start.x);assert.equal(raw.z,start.z);assert.equal(raw.score,start.score)
    assert.notEqual(raw.target,start.target)
  }else{
    assert.equal(raw.score,0);assert.equal(raw.visited,1)
  }
  report.mismatches.push({feel,target,rejectedBeforeStart:true,ifReplayed:short(raw)})
}
for(const [name,edit] of Object.entries({
  'bad-hz':p=>p.hz=30,'bad-tick':p=>p.tick--,'invalid-mask':p=>p.runs[0][0]=32,
  'duration':p=>p.runs[0][1]=0,'overflow':p=>p.runs.push([0,3600]),
  'remove-sprint':p=>p.runs[0][0]=5,'untrusted-score':p=>p.score=5,
  'extra-effect':p=>p.config.tempo='quick','bad-checksum':p=>p.sha256='0'.repeat(64)
})){
  const p=structuredClone(packet);edit(p)
  await assert.rejects(resume(createScene,config,p),/接手|按键|回放|玩法设置/)
  report.rejected.push(name)
}
console.log(JSON.stringify(report,null,2))

