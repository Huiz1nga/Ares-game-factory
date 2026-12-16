// 对留存的录制逐段回放，无浏览器依赖，无文件写入。
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createScene} from '../index.mjs'
import {buttons,tick,worlds} from './driver.mjs'

const read=file=>readFile(new URL(file,import.meta.url))
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const evidence=JSON.parse(await read('frames/evidence.json'))
assert.equal(evidence.synthetic,true)
assert.equal(hash((await read('../index.mjs')).toString().replaceAll('\r\n','\n')),evidence.source)
assert.equal(evidence.shots.length,8)
for(const image of evidence.shots){
  assert.match(image.file,/^(alpine|dusk|neon|ink)-(start|turn|gate|bend|cross)\.png$/)
  assert.equal(hash(await read('frames/'+image.file)),image.sha256)
}
for(const w of worlds){
  assert.deepEqual(evidence.resetChecks[w],{differentChannels:0,redrawDifferences:0,identicalState:true})
  assert.ok(evidence.shots.some(s=>s.file===w+'-start.png'))
  const x=evidence.fallback.find(t=>t.world===w)
  assert.ok(x.restored&&x.preserved&&x.painted&&x.status==='lost')
}
const game=createScene(evidence.config)
const start=game.snapshot()
assert.deepEqual(evidence.replay.map(p=>p.mode),['reverse','win'])
for(const p of evidence.replay){
  let ticks=0,score=0
  const scores=[]
  for(const {dir,boost,frames} of p.runs){
    assert.ok([-1,0,1].includes(dir)&&typeof boost==='boolean'&&Number.isInteger(frames)&&frames>0&&frames<=3600)
    for(let k=0;k<frames;k++){
      assert.equal(game.snapshot().status,'playing')
      game.step(tick,buttons(dir,boost))
      ticks++
      const s=game.snapshot()
      if(score!==s.score){score=s.score;scores.push(score)}
    }
  }
  const actual=game.snapshot()
  assert.equal(ticks,p.frames)
  assert.deepEqual(scores,p.scores)
  assert.equal(actual.status,p.mode==='win'?'won':'lost')
  assert.equal(actual.status,p.state.status)
  assert.equal(actual.reason,p.state.reason)
  for(const key of ['offset','distance','speed','time'])assert.ok(Math.abs(actual[key]-p.state[key])<1e-7)
  game.reset()
  assert.deepEqual(game.snapshot(),start)
  console.log(p.mode,ticks,actual.status,actual.score,'reset OK')
}
console.log('Checked source, 8 PNGs and both input replays.')
