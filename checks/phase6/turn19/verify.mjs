// node verify.mjs [--write] [--capture]  (Node only unless --capture is requested)
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {readRecipe} from '../../../studio/forge/all.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {factory,apply,buttons} from '../../phase5c/playback.mjs'

const file=name=>new URL(name,import.meta.url)
const spec=JSON.parse(await readFile(file('case.json'),'utf8'))
const {recipe,title,question,lead,choices}=spec
const keys=(obj,names)=>assert.deepEqual(Object.keys(obj).sort(),names.split(' ').sort())
function short(s,max){assert.ok(typeof s==='string'&&s.trim()&&[...s].length<=max)}
keys(spec,'recipe title question lead choices')
keys(recipe,'version ids options')
keys(recipe.options,'difficulty seed target picks')
short(title,8);short(question,26)
assert.equal(recipe.version,1)
assert.equal(recipe.ids.length,3)
assert.equal(new Set(recipe.ids).size,3)
assert.equal(choices.length,2)
const {config,rows,selections}=readRecipe(recipe)
assert.deepEqual(rows.map(r=>r.id),recipe.ids)
assert.deepEqual(selections.map(s=>s.key),recipe.options.picks)
assert.deepEqual(config,{engine:'traverse',world:'alpine',pattern:'sweep',feel:'weight',seed:42,target:5,difficulty:'normal'})
const kit=batonKit(),make=await factory(config)
const run=steps=>{const scene=make(config);apply(scene,steps);return scene.snapshot()}
const guard=54,tail=kit.valid(choices[0].runs)
assert.ok(tail>=60&&tail<=240)
for(const item of choices){
  keys(item,'label runs result')
  short(item.label,7);short(item.result,33)
  assert.equal(kit.valid(item.runs),tail)
  assert.deepEqual(item.runs.map(([m])=>m),[2,0])
  assert.equal(kit.valid([...lead,...item.runs]),kit.valid(lead)+tail)
}
const [early,late]=choices.map(c=>c.runs[0][1])
assert.equal(late-early,60)
const total=kit.valid(lead)+tail*2
assert.ok(total<=3600&&kit.valid(lead)>0&&lead.every(([m])=>[0,1,4].includes(m)))
const point=kit.seal(make,config,lead,guard)
assert.ok(point)
const open=()=>kit.open(make,config,point)
const hand=open().s
assert.deepEqual(hand,run(lead))
assert.equal(hand.tick,kit.valid(lead))
assert.ok(hand.travel>0&&hand.speed===0&&hand.score===0)
const lamp=hand.next.goal
const distance=s=>Math.hypot(s.x-lamp.x,s.z-lamp.z)
assert.ok(hand.x<lamp.x&&distance(hand)>hand.capture)
const round=x=>+x.toFixed(4)
const facts=s=>({tick:s.tick,status:s.status,score:s.score,x:round(s.x),z:round(s.z),
  distanceToFirst:round(distance(s)),speed:round(s.speed),fuel:round(s.fuel)})
const wait=run([...lead,[0,guard]])
assert.equal(wait.status,'playing')
assert.equal(wait.score,0)
assert.equal(wait.x,hand.x);assert.equal(wait.z,hand.z)
const states=[hand]
function branch({runs,label},index){
  const {scene}=open()
  const script=[...lead,...runs]
  const finish=kit.seal(make,config,script,guard)
  assert.ok(finish)
  const events={entered:null,exited:null,stopped:null,lit:null}
  let release,t=0
  for(const [mask,n] of runs){
    if(!mask)release=scene.snapshot()
    for(let j=0;j<n;j++){
      scene.step(1/60,buttons(mask));t++
      const s=scene.snapshot()
      if(distance(s)<=hand.capture)events.entered??=t
      else if(events.entered)events.exited??=t
      if(s.speed===0)events.stopped??=t
      if(s.score)events.lit??=t
    }
  }
  const end=scene.snapshot()
  states.push(end)
  assert.deepEqual(end,run(script))
  assert.deepEqual(end,kit.open(make,config,finish).s)
  assert.ok(events.entered&&events.stopped>runs[0][1]&&release.score===0&&release.speed>0)
  assert.equal(end.status,'playing')
  assert.equal(end.tick,hand.tick+tail)
  assert.equal(end.score,index===0?1:0)
  assert.equal(end.speed,0)
  if(index===0){
    assert.ok(events.lit>events.stopped&&events.exited===null&&distance(release)<=hand.capture&&distance(end)<=hand.capture)
  }else{
    assert.ok(events.exited>events.entered&&events.exited<runs[0][1]&&!events.lit&&end.x>lamp.x+hand.capture)
  }
  const delayed=open().scene
  apply(delayed,[[0,guard],...runs])
  const afterWait=delayed.snapshot()
  for(const key of ['x','z','score','status','speed'])assert.equal(afterWait[key],end[key])
  return {label,events,release:facts(release),end:facts(end),afterWait:facts(afterWait)}
}
const branches=choices.map(branch)
assert.equal(branches[0].events.entered,branches[1].events.entered)
assert.ok(branches[0].events.entered<=early)
assert.deepEqual(run([...lead,[0,tail]]).score,0)
const back=[[1,60],[0,54]]
const recovery=run([...lead,...choices[1].runs,...back])
assert.ok(recovery.status==='playing'&&recovery.score===1&&distance(recovery)<=hand.capture)
// Vary only the release step. Every trial restarts and replays public inputs.
function scan(prefix,mask,waitFor){
  const ok=[]
  for(let n=1;n<=tail;n++){
    const rest=waitFor(n)
    const s=run([...prefix,[mask,n],...(rest?[[0,rest]]:[])])
    assert.equal(s.status,'playing')
    if(s.score===1)ok.push(n)
  }
  const first=ok[0],last=ok.at(-1)
  assert.ok(first>1&&last<tail&&ok.length===last-first+1)
  return {tested:tail,first,last,count:ok.length}
}
const stopWindow=scan(lead,2,n=>tail-n)
const returnWindow=scan([...lead,...choices[1].runs],1,()=>54)
assert.ok(stopWindow.first<=early-15&&stopWindow.last>=early+15&&late-15>stopWindow.last)
assert.ok(returnWindow.first<=45&&returnWindow.last>=75)
const evidence={config,point,total,tail,guard,radius:hand.capture,hand:facts(hand),wait:facts(wait),
  branches,stopWindow,back,recovery:facts(recovery),returnWindow}
const out=JSON.stringify(evidence,null,2)+'\n'
if(process.argv.includes('--write'))await writeFile(file('evidence.json'),out)
else assert.deepEqual(evidence,JSON.parse(await readFile(file('evidence.json'),'utf8')))
console.log('OK',point.end,total,'steps',branches.map(b=>b.end.score),stopWindow,returnWindow)
if(process.argv.includes('--capture')){
  const {capture}=await import('./capture.mjs')
  await capture(config,point,choices,states)
}
