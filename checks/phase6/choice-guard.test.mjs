// Public regression cases. These are not new or hidden user studies.
import test from 'node:test'
import assert from 'node:assert/strict'
import {inspectIdea,digest} from '../../production/authoring/plan.mjs'
import {deliver} from '../../production/authoring/deliver.mjs'
import {readWish} from '../../studio/forge/request.mjs'
import {moveDirectory,manualDirectory} from '../../studio/forge/move-shelf.mjs'
import {available,plan,compact,presets,readRecipe} from '../../studio/forge/all.mjs'
import {isRelayPlan} from '../../production/forge/relay/bridge/index.mjs'
import {requestLimits} from '../../library/request-limits/index.mjs'

const inspect=i=>inspectIdea({version:1,...i}).report
const item=(idea,code)=>({version:1,idea,...code?{answers:{code}}:{}})
const codes=r=>r.options.map(v=>v.code)
const has=(r,id)=>r.limits.some(x=>x.id===id)
const cooking='想和朋友一起开一家烘焙铺，轮到谁就接单做面包。'
test('asking to bake with a friend never silently changes into a delivery game',async()=>{
  const q=inspect(item(cooking))
  assert.equal(q.status,'clarify')
  assert.equal(q.review,null)
  assert.match(q.question,/轮流/)
  assert.deepEqual(codes(q),['workshop.switch','workshop.pulse','relay.pulse'])
  for(const code of codes(q)){
    const i=item(cooking,code),r=inspect(i)
    assert.equal(r.status,'partial')
    assert.ok(has(r,'baking'))
    assert.equal(r.config.engine+'.'+r.config.pattern,code)
    assert.equal(r.rows[0].key,'~'+code)
    assert.equal(has(r,'together'),!code.startsWith('relay.'))
    await assert.rejects(deliver(i,{review:r.review}),/未覆盖/)
    const d=await deliver(i,{review:r.review,allowPartial:true})
    assert.equal(d.receipt.partial,true)
    assert.ok(d.receipt.scope.length)
    assert.ok(!d.files['play.html'].includes(cooking)&&!d.files['remix.html'].includes(cooking))
  }
  const mismatch=inspect(item(cooking,'dispatch.sweep'))
  assert.equal(mismatch.review,null)
  assert.ok(!codes(inspect(item('给我一艘飞艇送货'))).includes('workshop.switch'))
})
test('unserved beach objects stay visible as compromises, even after a decision',()=>{
  const s='想做个收拾海边贝壳的小挑战。'
  const q=inspect(item(s))
  assert.equal(q.review,null)
  assert.deepEqual(codes(q),['expedition.sweep','collect.switch'])
  for(const code of codes(q)){
    const r=inspect(item(s,code))
    assert.ok(has(r,'shore'))
    assert.equal(r.status,'partial')
    assert.equal(r.config.engine+'.'+r.config.pattern,code)
  }
  assert.ok(!has(inspect(item('下潜收集贝壳，回船卸货。')),'shore'))
})
test('same-device passing requires authorship, preserves titles and never silently supplies multiplayer',async()=>{
  assert.ok(!available.includes('relay'))
  assert.equal(moveDirectory().length,75)
  assert.equal(manualDirectory().length,80)
  assert.equal(manualDirectory(v=>v.engine==='relay').length,77)
  assert.equal(manualDirectory(v=>['relay','roster','promise'].includes(v.engine)).length,75)
  assert.equal(new Set(manualDirectory().map(x=>x.code)).size,80)
  const names=presets.quest
  for(const pattern of ['sweep','switch','pulse']){
    const i={version:1,references:names,manual:{action:'relay.'+pattern}}
    const {p,report:r}=inspectIdea(i)
    assert.ok(isRelayPlan(p))
    assert.deepEqual(p.ids,names)
    assert.equal(r.status,'review')
    assert.equal(r.rows[0].quality,'author')
    assert.match(r.decision.first,/同屏轮流/)
    assert.ok(isRelayPlan(readRecipe(r.recipe)))
    assert.equal(isRelayPlan({...p,options:{...p.options,picks:['@relay.'+pattern,null,null]}}),false)
    const d=await deliver(i,{review:r.review})
    assert.equal(d.receipt.proof.status,'observed')
    for(const name of ['play.html','remix.html','production.md']){
      assert.equal(digest(d.files[name]),d.receipt.sha256[name])
      assert.doesNotMatch(d.files[name],/makeDriver\(|nextMove\(|undefined 分/)
    }
    assert.match(d.files['production.md'],/同屏轮流/)
  }
  const local='我要做双人轮流划桨，别联网'
  const q=inspect(item(local))
  assert.equal(q.review,null)
  assert.deepEqual(codes(q),['relay.pulse'])
  const confirmed=inspect(item(local,'relay.pulse'))
  assert.equal(confirmed.status,'review')
  assert.equal(confirmed.rows[0].key,'~relay.pulse')
  const online=inspect(item('我和朋友远程联机轮流划船','relay.pulse'))
  assert.equal(online.status,'partial')
  assert.ok(has(online,'online'))
  const separate=inspect(item('两人同屏轮流划桨，每人一个手柄','relay.pulse'))
  assert.ok(separate.review===null||separate.status==='partial')
})
test('save and resume is not confused with the original recipe or a sequence of two actions',()=>{
  const t='水墨小城选地块建学校和住宅，居民逐渐搬进来。关掉网页明天还得从原来的人口接着玩，不要离线增长。'
  const q=inspect(item(t))
  assert.ok(has(q,'resume'))
  assert.ok(!has(q,'offline-progress'))
  const r=inspect(item(t,'settle.sweep'))
  assert.equal(r.status,'partial')
  assert.ok(has(r,'resume'))
  assert.ok(!has(inspect(item('给我做一个跑酷，不需要明天接着上次的进度。')),'resume'))
  assert.equal(requestLimits('只需要保存开局配方，不保存存档').filter(v=>v.id==='resume').length,0)
})
test('an appearance change retains gameplay, physics, seed, goal and artwork world',async()=>{
  const base=compact(plan(presets.jump,{target:7,difficulty:'hard',seed:2837,picks:['~jump.sweep','~dusk.base','~weight.standard']}))
  const i={version:1,idea:'只把画面变成黑白，保留玩法和手感。',base,locked:[true,false,true]}
  const {report:r}=inspectIdea(i)
  assert.equal(r.status,'review',r.question)
  assert.deepEqual(r.config,{...readRecipe(base).config,look:'mono'})
  assert.deepEqual(r.recipe.ids,base.ids)
  assert.equal(r.rows[1].key,'~dusk.mono')
  assert.match(r.defaults.join(' '),/提示色/)
  const d=await deliver(i,{review:r.review})
  assert.equal(d.receipt.config.look,'mono')
  assert.equal(inspect({...i,locked:[true,true,true]}).status,'conflict')
  assert.notEqual(inspect(item('做个黑白棋游戏')).config?.look,'mono')
  assert.equal(inspect(item('高尔夫推杆，自己控制力度，手上要有分量。')).config?.feel,'weight')
})
test('when the user asks before choosing, a playground need not mean playing football',()=>{
  const x=readWish('背景用足球场，旁边停车。先问问我在这里想做什么。')
  assert.equal(x.match,null)
  assert.match(x.question,/做什么/)
  assert.equal(x.options.length,0)
})
