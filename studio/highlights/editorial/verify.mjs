// 默认只验本组目录和生产模块。--reels 额外只读核对录屏组的切点、输入和文件。
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { plan } from '../../forge/recipe.mjs'
import { createScene as drive } from '../../../production/forge/drive/index.mjs'
import { createScene as jump } from '../../../production/forge/jump/index.mjs'
import { createScene as fly } from '../../../production/forge/fly/index.mjs'
import { prove } from '../../../checks/phase5/proof-200.mjs'
import { digest } from '../../../checks/phase5/common.mjs'
import { creators, posts } from './catalog.mjs'
import { shots } from './shots.mjs'

const frozen = '33bd1e5f5b23074ae53eb2cc8fab81db791ae732ecc4f7af5a713762c3e0bc9e'
const index = posts.map(({id,author,ids,options}) => ({id,author,ids,options}))
assert.equal(digest(index), frozen, '栏目归属、配方或顺序发生变化')
const unique = values => assert.equal(new Set(values).size, values.length)
const fields = (row, list) => assert.deepEqual(Object.keys(row).sort(), list.split(' ').sort())
assert.deepEqual([creators.length,posts.length,shots.length], [6,12,12])
for (const field of ['id','name','color']) unique(creators.map(c => c[field]))
for (const c of creators) {
  fields(c, 'id name bio color')
  assert.match(c.color, /^#[0-9A-F]{6}$/)
  assert.ok(c.name.trim() && c.bio.trim())
  assert.equal(posts.filter(p => p.author === c.id).length, 2)
}
unique([...posts.map(p => p.caption), ...shots.map(s => s.alternate)])
const combinations = new Set()
const controls = ['left','right','up','down','action']
const factories = {drive,jump,fly}
const read = path => readFileSync(new URL(path, import.meta.url))
const reels = process.argv.includes('--reels') && JSON.parse(read('../reels/metadata.json'))
if (reels) assert.deepEqual([reels.hz,reels.fps,reels.synthetic,reels.clips.length],[60,30,true,12])

// 各挑战只用按键和公开状态复核。分数帧和落地帧分开判断。
function checkAction(id, states, scores, tick) {
  const [first,second,third] = scores
  const at = states[tick]
  const range = (a,b) => states.slice(a,b+1)
  const clearRoad = end => assert.ok(range(0,end).every(s => !s.offRoad), id)
  const stars = signs => signs.forEach((dir,i) => {
    const s = states[scores[i]]
    assert.equal(s.jumps, i+1)
    assert.equal(s.grounded, false)
    assert.equal(Math.sign(s.platforms[i+1].cx-s.platforms[i].cx),dir)
  })
  const rings = n => assert.deepEqual([states[n].score, states[n].misses],[states[n].gateIndex,0])
  switch (id) {
    case 'clip-01':
      clearRoad(second)
      assert.ok(at.action && at.left && at.boost > 0 && at.curvature < 0)
      assert.ok(range(first,second).some(s => s.right && s.curvature > 0))
      break
    case 'clip-02':
      stars([1,-1])
      assert.ok(at.score === 1 && !at.grounded && at.vx < 0)
      break
    case 'clip-03':
      rings(second)
      assert.ok(at.score === 1 && at.left && at.down && at.dx < 0 && at.dy < 0)
      break
    case 'clip-04':
      clearRoad(first)
      assert.ok(!at.left && !at.right && at.steering < 0 && at.curvature < 0)
      assert.ok(range(tick-6,tick).some(s => s.left))
      break
    case 'clip-05':
      stars([1,1,1])
      assert.ok(at.score === 1 && !at.grounded && at.vx > 0)
      break
    case 'clip-06':
      rings(third)
      assert.ok(states.every(s => !s.action) && at.aligned)
      break
    case 'clip-07': {
      clearRoad(first)
      let last, held = 0
      for (const s of range(1,first)) {
        const dir = Number(s.right)-Number(s.left)
        held = dir && last === dir ? held+1 : Number(Boolean(dir))
        assert.ok(held <= 6)
        last = dir
      }
      assert.ok(at.curvature < 0)
      break
    }
    case 'clip-08':
      stars([1,1,1])
      for (let i=0;i<3;i++)
        assert.ok(range(scores[i]+1,scores[i+1]).some(s => s.grounded && s.platform === i+1))
      assert.ok(!at.grounded && at.score === 0)
      break
    case 'clip-09':
      rings(second)
      assert.ok(states[1].right && states[1].up && at.left && at.down && at.score === 1)
      assert.ok(states[second+1].right && states[second+1].up)
      break
    case 'clip-10':
      clearRoad(third)
      assert.ok(at.action && at.boost > 0 && at.curvature > 0)
      break
    case 'clip-11':
      stars([1,-1,1,-1,1])
      assert.ok(!at.grounded && at.vx < 0 && at.score === 1)
      break
    case 'clip-12':
      rings(third)
      assert.ok(states[second+1].right && states[second+1].up)
      assert.ok(at.score === 2 && at.aligned)
      assert.ok(range(tick,third).every(s => controls.every(k => !s[k])))
      break
    default: assert.fail(id)
  }
}

for (const [i,post] of posts.entries()) {
  fields(post,'id author ids options caption challenge tag')
  const {id,ids,options,caption,tag,challenge} = post
  const shot = shots[i]
  assert.equal(id,'clip-'+String(i+1).padStart(2,'0'))
  assert.equal(shot.id,id)
  assert.equal(ids.length,3)
  unique(ids)
  assert.deepEqual(options,{difficulty:'normal',seed:42,target:5})
  assert.match(tag,/^\p{Script=Han}{2,5}$/u)
  assert.match(challenge,/^[^。！？\n]+。$/u)
  for (const text of [caption,shot.alternate]) {
    assert.ok([...text].length <= 26 && (text.match(/\p{Script=Han}/gu) || []).length >= 9, id)
  }
  const p = plan(ids,options)
  assert.equal(p.status,'ready')
  const {config,rows} = p
  const {engine,world,feel,pattern} = config
  assert.deepEqual([engine,world,feel,pattern],[rows[0].engine,rows[1].world,rows[2].feel,rows[0].pattern])
  const key = engine+'/'+world
  if (i<3) assert.equal(key,['drive/neon','jump/ink','fly/dusk'][i])
  combinations.add(key)
  const proof = prove(config)
  assert.ok(proof.ok,id+' '+proof.issue)
  const scene = factories[engine](config)
  const states = [scene.snapshot()]
  for (const [mask,n] of proof.runs) {
    const input = Object.fromEntries(controls.map((k,j) => [k,Boolean(mask & (1<<j))]))
    for (let j=0;j<n;j++) {
      scene.step(1/60,input)
      states.push({...scene.snapshot(),...input})
    }
  }
  assert.equal(digest(scene.snapshot()),proof.live.finalHash)
  const scores = proof.live.scores.map(s => s[0])
  checkAction(id,states,scores,shot.tick)
  let frame = ''
  if (reels) {
    const clip = reels.clips[i]
    const {firstTick,lastTick,stride} = clip.cut
    assert.deepEqual([clip.id,clip.ids,clip.options,clip.config],[id,ids,options,config])
    assert.deepEqual([clip.proof.inputHash,clip.proof.finalHash,clip.proof.scores],
      [proof.inputHash,proof.live.finalHash,proof.live.scores])
    assert.equal(digest(read('../../../production/forge/'+engine+'/index.mjs')),clip.moduleSha256)
    assert.equal(digest(read('../reels/'+id+'.mp4')),clip.media[id+'.mp4'].sha256)
    frame = (shot.tick-firstTick)/stride
    assert.ok(shot.tick >= firstTick && shot.tick <= lastTick && Number.isInteger(frame))
    assert.equal(stride,reels.hz/reels.fps)
  }
  console.log(id,key,'tick',shot.tick,...(reels ? ['frame',frame] : []),'scores',scores.join('/'))
}
for (const engine of Object.keys(factories))
  for (const world of ['neon','ink','dusk','alpine']) assert.ok(combinations.has(engine+'/'+world))
console.log('通过。6 个栏目，12 组三参考，24 条文案，12 项挑战。'+(reels ? '已比对 12 份录屏。' : ''))
