// 核对存档与引擎、截图的对应关系。现场运行时间和系统字库可不同。
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const read=path=>readFile(new URL('../'+path,import.meta.url))
const digest=async path=>createHash('sha256').update(await read(path)).digest('hex')
const json=async n=>JSON.parse(await read('evidence/'+n+'.json'))
const [screens,live,matrix]=await Promise.all(['screens','live','matrix'].map(json))
const engine=await digest('index.mjs')
assert.equal(matrix.sha256,engine)
for(const r of [screens,live]){
  assert.equal(r.engineSha256,engine)
  assert.deepEqual(r.errors,[])
  assert.equal(r.humanEvidence,false)
}
assert.deepEqual([matrix.won,matrix.replayed,matrix.idleZero,matrix.noJumpLost],[324,324,324,324])
assert.equal(live.plays.length,3)
assert.equal(screens.shots.length,20)
const members=new Set()
for(const shot of screens.shots){
  for(const m of shot.state.options)if(m.id!==undefined)members.add(m.id)
  assert.ok(shot.immediateStatic&&shot.resetSame)
  const pixels=await read('evidence/'+shot.file)
  const width=shot.file.endsWith('-352.png')?352:960
  assert.equal(pixels.readUInt32BE(16),width)
  assert.equal(pixels.readUInt32BE(20),width*9/16)
}
assert.deepEqual([...members].sort(),[0,1,2,3])
for(const play of live.plays){
  assert.equal(play.final.status,'won')
  assert.equal(play.final.score,5)
  assert.ok(play.restarted&&play.wallSeconds<60)
  if(play.control==='multitouch')assert.ok(play.log.some(([, , ,keys])=>keys.includes('right')&&keys.includes('action')))
}
const images=[...screens.shots,...live.plays.map(p=>p.shot)]
for(const {file,sha256} of images)assert.equal(await digest('evidence/'+file),sha256)
console.log(engine,images.length,'verified images;',live.plays.length,'live plays')
