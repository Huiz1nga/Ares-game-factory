// node studio/orchard/counter20/verify.mjs [--browser] [--record]
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { readRecipe, compact } from '../../forge/all.mjs'
import { factory, apply, buttons } from '../../../checks/phase5c/playback.mjs'
import { batonKit } from '../../highlights/portable/baton.mjs'
import { canStart, meets, watch } from './judge.mjs'

const read = async path => JSON.parse(await readFile(new URL(path,import.meta.url),'utf8'))
const data = await read('goals.json')
const scripts = await read('runs.json')
const source = await read(data.source)
const kit = batonKit()
const base = readRecipe(source.recipe)
const make = await factory(base.config)
const home = kit.seal(make,base.config,source.lead,54)
assert.deepEqual(compact(base),source.recipe)
assert.deepEqual(scripts.lead,source.lead)
assert.deepEqual([scripts.reserve.hit,scripts.reserve.miss],source.choices.map(v=>v.runs))
assert.deepEqual(data.point, {code:home.code,end:home.end,ticks:kit.valid(home.runs)})
assert.equal(data.engine,base.config.engine)
assert.equal(data.pattern,base.config.pattern)
const masks = new Map([0,1,2,4,8,16].map(m=>[m,buttons(m)]))
const count = runs => runs.reduce((n,pair)=>n+pair[1],0)
const wait = ticks => [[0,ticks]]
const sample = s => [s.score,s.coins,s.goods,s.raw]
const firstWrong = (a,b) => a.filter(([m,n],i)=>m!==b[i][0]||n!==b[i][1]).length
const report = { point:data.point, observations:[], variants:[] }
const expected = {
  // 结算状态、接手后判定步、进度、钱袋、存货、苹果
  reserve: {
    hit:['met',61,1,10,1,0], miss:['missed',61,1,17,0,0],
    idle:['pending',null,0,5,2,0], fix:['met',121,1,10,1,0]
  },
  balance: {
    hit:['met',721,2,22,1,2], miss:['missed',721,2,28,0,2],
    shortCoin:['missed',721,2,21,1,2], skipPress:['missed',691,2,22,0,4],
    idle:['pending',null,0,5,2,0], fix:['met',751,2,22,1,2], extra:['met',751,2,28,1,0]
  }
}
assert.deepEqual(data.goals.map(g=>g.id), Object.keys(expected))
for (const {id} of data.goals) {
  const runs = scripts[id]
  assert.deepEqual(Object.keys(runs).sort(), Object.keys(expected[id]).sort())
  assert.equal(count(runs.hit), count(runs.idle))
  assert.equal(count(runs.hit), count(runs.miss))
  assert.equal(firstWrong(runs.hit,runs.miss),1)
}
assert.equal(kit.seal(make,base.config,scripts.balance.idle,54),null)

// 每个固定逻辑步都检查公开值。既不注入状态，也不根据目标调整操作。
function replay(scene, goal, runs) {
  const check = watch(goal)
  assert.equal(check(scene.snapshot()),'pending')
  let tick=0, decided=null, first=null
  const blocked = []
  for (const [mask,n] of runs) {
    assert(masks.has(mask) && Number.isInteger(n) && n>0)
    for(let i=0;i<n;i++) {
      scene.step(1/60,masks.get(mask))
      tick++
      const s = scene.snapshot()
      const result = check(s)
      if (s.event === 'blocked' && s.age === 0) blocked.push({tick,reason:s.error})
      if (result !== 'pending' && !first) {
        decided = tick
        first = s
      }
    }
  }
  const last=scene.snapshot()
  return {scene,check,blocked,last,first,decided,result:check(last)}
}

const baseline = new Map()
for (const target of [3,5,7]) for (const difficulty of ['easy','normal','hard']) {
  const recipe = {...source.recipe,options:{...source.recipe.options,target,difficulty}}
  const config = readRecipe(recipe).config
  const original = target===base.config.target && difficulty===base.config.difficulty
  const point = kit.seal(make,config,source.lead,54)
  const start = () => kit.open(make,config,point)
  const opening = start().s
  assert.deepEqual(config,{...base.config,target,difficulty})
  if (!original) assert.equal(kit.open(make,config,home),null)
  assert.equal(canStart(config,opening),true)
  assert.equal(canStart(config,make(config).snapshot()),false)
  assert.equal(canStart(config,apply(start().scene,wait(54))),true)
  assert.deepEqual(sample(opening),[0,5,2,0])
  let minLeft=Infinity
  for (const goal of data.goals) {
    const {id} = goal
    const run = scripts[id]
    for (const [path,runs] of Object.entries(run)) {
      // 空等仅作实验对照，不作为可转发接力。
      assert.equal(kit.valid(runs),path==='idle'?0:count(runs))
      if (path!=='idle') assert.equal(kit.valid([...source.lead,...runs]),data.point.ticks+count(runs))
      const fromPoint = replay(start().scene,goal,runs)
      const fromZero = replay(make(config),goal,[...source.lead,...runs])
      const {scene,last,first,decided,result,check,blocked} = fromPoint
      assert.deepEqual([result,decided,...sample(last)],expected[id][path],id+'/'+path)
      assert.deepEqual(fromZero.last,last)
      assert.deepEqual(fromZero.first,first)
      assert.equal(fromZero.decided,decided===null ? null : data.point.ticks+decided)
      assert.equal(fromZero.result,result)
      assert.equal(last.status,'playing')
      assert.equal(blocked.length,id==='balance' && path==='fix' ? 1 : 0)
      if (first) {
        assert.equal(first.event,'sold')
        assert.equal(meets(goal,first),result==='met')
      }
      if (original) {
        baseline.set(id+'/'+path,last)
        report.observations.push({id,path,steps:count(runs),result,decision:decided,
          fromStart:fromZero.decided,score:last.score,coins:last.coins,goods:last.goods,
          raw:last.raw,revenue:last.revenue,blocked})
      }
      // 多等 0.9 秒，原始谓词与已锁定结果都保持正确。
      const still = apply(scene,wait(54))
      assert.equal(meets(goal,still),result==='met')
      assert.equal(check(still),result)
      if (path==='idle') {
        const closed=apply(scene,wait(Math.ceil(still.remaining*60)+1))
        assert.equal(closed.status,'lost')
        assert.equal(closed.score,0)
        assert.equal(check(closed),'missed')
      }
      if (id==='balance' && path==='miss') {
        // 已卖光再回去榨一瓶。钱和瓶数都够了，交单时缺货的事实不能被覆盖。
        const late = apply(scene,[[1,6],[0,24],[16,6],[0,24]])
        assert.deepEqual([late.score,late.coins,late.goods,late.event],[2,28,1,'made'])
        assert.equal(meets(goal,late),false)
        assert.equal(check(late),'missed')
      }
      if (path==='hit') {
        const next = apply(scene,[[16,6],[0,24]])
        assert.equal(next.score,goal.score+1)
        assert.equal(meets(goal,next),false)
        assert.equal(check(next),'met')
      }
    }

    // 接手慢 0.9 秒，再给每次松手多 0.5 秒。另测缩短两次再生等待各 1 秒。
    const slow = run.hit.map(([m,n])=>[m,n+(m===0?30:0)])
    const quick = run.hit.map(([m,n])=>[m,m===0 && n===174 ? n-60 : n])
    for (const timing of [[...wait(54),...slow],quick]) {
      const test = replay(start().scene,goal,timing)
      assert.equal(test.result,'met')
      assert.equal(test.blocked.length,0)
      assert.deepEqual(sample(test.last),expected[id].hit.slice(2))
      minLeft=Math.min(minLeft,test.last.remaining)
    }
  }
  report.variants.push({target,difficulty,code:point.code,end:point.end,
    atStart:+opening.remaining.toFixed(2),minTimeAfterSlowHit:+minLeft.toFixed(2)})
}
const save = process.argv.includes('--record')
if (save || process.argv.includes('--browser')) {
  const {render} = await import('./render.mjs')
  const rendered=await render(base.config,home,scripts,baseline)
  report.browser=rendered.summary
  if (save) await writeFile(new URL('frames.png',import.meta.url),rendered.png,{flag:'wx'})
}
if (save) await writeFile(new URL('evidence.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
console.table(report.observations.map(({id,path,result,decision,fromStart,score,coins,goods})=>
  ({id,path,result,decision,fromStart,score,coins,goods})))
console.log('复算通过',report.variants.length,'组配置。最短余时',Math.min(...report.variants.map(v=>v.minTimeAfterSlowHit)),'秒。')
if (report.browser) console.log(report.browser)
