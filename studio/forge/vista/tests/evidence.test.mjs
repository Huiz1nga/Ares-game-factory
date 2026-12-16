import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {vistaFor} from '../index.mjs'

const read=file=>readFile(new URL('../'+file,import.meta.url))
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')

test('实绘清单与当前远景代码、同机位证据相符',async()=>{
  const render=JSON.parse(await read('evidence/render/checks.json'))
  const verification=JSON.parse(await read('evidence/checks/verify.json'))
  const local=(await read('index.mjs')).toString().replaceAll('\r\n','\n')
  assert.equal(render.sources['../index.mjs'],digest(local))
  assert.deepEqual(verification.sources,render.sources)
  for(const probe of [render,verification]){
    assert.deepEqual(probe.errors,[])
    assert.deepEqual(probe.outside,[])
  }
  for(const [name,sha] of Object.entries(render.screens)){
    const shot=await read('evidence/render/'+name)
    assert.equal(digest(shot),sha,name)
    const expected=name.endsWith('-352.png')?[1056,792]:[960,1080]
    assert.deepEqual([shot.readUInt32BE(16),shot.readUInt32BE(20)],expected)
  }
  assert.equal(digest(await read('evidence/checks/mobile.png')),verification.mobile.image)
  assert.equal(verification.mobile.canvasWidth,352)
  assert.equal(verification.mobile.taps,4)
  assert.equal(verification.checks.length,48)
  assert.ok(verification.effects.starFrames.length>0)
  assert.ok(verification.effects.putt.some(s=>s.phase==='result'&&s.score===1))
  assert.ok(verification.effects.putt.filter(s=>s.phase==='result').every(s=>s.diff===0))
  const ids=new Set()
  for(const row of render.frames){
    ids.add([row.engine,row.pattern,row.world,row.tick].join(':'))
    const vista=vistaFor({...row,target:render.target,difficulty:render.difficulty,feel:render.feel,seed:render.seed})
    assert.equal(vista?.summary??null,row.summary)
    assert.equal(!!row.changed,!!vista)
  }
  assert.equal(ids.size,5*3*4*3)
})
