import assert from 'node:assert/strict'
import {createScene,prefix,editions} from './source.mjs'
import {lesson,simulate} from './lesson.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'

const data={prefix,tests:[],editions:{},comparisons:0}
const kit=batonKit()
const round=n=>+n.toFixed(4)
const trim=r=>({steps:r.steps,releaseGap:round(r.releaseGap),slide:round(r.slide),gap:round(r.gap),
  distance:round(r.distance),outside:round(r.outside),score:r.score,tick:r.tick})
for(const [name,ed] of Object.entries(editions)){
  const {config,point,window}=ed
  const fresh=()=>lesson(createScene,config,prefix)
  const ready=fresh()
  const s=ready.read().s
  assert.deepEqual(s,kit.open(createScene,config,point).s)
  assert.equal(kit.open(createScene,{...config,feel:name==='flow'?'weight':'flow'},point),null)
  assert.deepEqual(window,name==='flow'?[25,59]:[21,48])
  assert.equal(s.tick,232)
  assert.equal(s.score,0)
  assert.ok(!ready.press(8))
  for(let n=0;n<120;n++)ready.step()
  assert.deepEqual(ready.read().s,s)
  const {x,z,vz,fuel,next,capture,cameraX,cameraZ,arm}=s
  data.editions[name]={config,point,window,x,z,vz,fuel,goal:next.goal,capture,cameraX,cameraZ,arm}
  for(let n=1;n<=180;n++){
    const game=fresh()
    assert.ok(game.press())
    assert.equal(game.press(),false)
    for(let j=0;j<n;j++)game.step()
    assert.ok(game.lift())
    assert.ok(!game.lift())
    assert.equal(game.press(8),false)
    for(let j=0;j<65;j++)game.step()
    const {s:stop,first}=game.read()
    assert.equal(first.hit,n>=window[0]&&n<=window[1])
    const replay=simulate(createScene,config,prefix,n)
    assert.deepEqual(replay.s,stop)
    assert.deepEqual(replay.first,first)
    const expected=kit.seal(createScene,config,[...prefix,[20,n],[0,stop.tick-232-n]])
    assert.deepEqual(kit.open(createScene,config,expected).s,stop)
    data.comparisons++
    if(![23,38,54,75].includes(n))continue
    const example={name,first:trim(first)}
    if(!first.hit){
      const direction=first.gap>0?4:8
      const ticks=Math.round(60*Math.abs(first.gap)/(first.gap>0?3.75:1.75))
      assert.ok(game.press(direction))
      for(let j=0;j<ticks;j++)game.step()
      game.lift()
      for(let j=0;j<65;j++)game.step()
      assert.deepEqual(game.read().first,first)
      assert.equal(game.read().last.score,1)
      example.recovery={mask:direction,...trim(game.read().last)}
    }
    data.tests.push(example)
  }
}
const {flow,weight}=data.editions
assert.deepEqual(flow.goal,weight.goal)
assert.equal(flow.capture,weight.capture)
assert.ok(Math.abs(flow.z-weight.z)<.075)
for(const [n,scores] of [[23,[0,1]],[38,[1,1]],[54,[1,0]],[75,[0,0]]]){
  assert.deepEqual(data.tests.filter(t=>t.first.steps===n).map(t=>t.first.score),scores)
}
console.log(JSON.stringify(data,null,2))
