// node studio/orchard/counter21/verify.mjs [--record]
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { plan, compact, readRecipe } from '../../forge/all.mjs'
import { factory, apply } from '../../../checks/phase5c/playback.mjs'
import { batonKit } from '../../highlights/portable/baton.mjs'
import * as api from './explain.mjs'

const data = JSON.parse(await readFile(new URL('example.json',import.meta.url),'utf8'))
const { recipe,lead,clip,alternative }=data
assert.deepEqual(Object.keys(data).sort(),['alternative','clip','lead','recipe'])
assert.equal(new Set(recipe.ids).size,3)
const p=plan(recipe.ids,recipe.options)
assert.equal(p.status,'ready')
assert.deepEqual(compact(p),recipe)
const c=p.config
assert.deepEqual(readRecipe(recipe).config,c)
assert.equal(c.engine,'workshop')
assert.equal(c.pattern,'pulse')
const make=await factory(c), kit=batonKit()
const ticks=runs=>runs.reduce((n,[,t])=>n+t,0)
for (const runs of [lead,clip,alternative,[...lead,...clip],[...lead,...alternative]]) {
  assert(kit.valid(runs)>0 && kit.valid(runs)===ticks(runs))
  assert(runs.every(([m])=>[0,1,2,4,8,16].includes(m)))
}
assert(ticks(clip)>=180 && ticks(clip)<=360)
assert.equal(ticks(clip),ticks(alternative))
assert(ticks(lead)+ticks(clip)+ticks(alternative)<=3600)
assert.deepEqual(clip[0],[8,10])
assert.deepEqual(alternative,[[4,10],...clip.slice(1)])
assert.deepEqual(Object.keys(api),['explain'])
// 用独立 ES 模块载入函数正文，确认不需要闭包、导入或 DOM。
const src=api.explain.toString()
const { explain }=await import('data:text/javascript;charset=utf-8,'+encodeURIComponent('export '+src))
const plain=x=>JSON.parse(JSON.stringify(x))
function describe(config,a,b) {
  const args=plain([config,a,b])
  const text=explain(...args)
  assert.deepEqual(args,plain([config,a,b]))
  assert.deepEqual(text,api.explain(config,a,b))
  if (text!==null) {
    assert.deepEqual(Object.keys(text).sort(),['detail','headline'])
    assert(text.headline.length>0 && text.detail.length>0)
  }
  return text
}
function step(scene,runs) {
  apply(scene,runs)
  return scene.snapshot()
}
const wait=t=>[[0,t]]
const tap=(...masks)=>masks.flatMap(m=>[[m,6],[0,24]])
const hand=kit.seal(make,c,lead,54)
assert(hand)
const open=()=>kit.open(make,c,hand).scene
const before=open().snapshot()
const stock=s=>[s.score,s.coins,s.goods,s.raw,s.level]
assert.deepEqual(stock(before),[0,5,2,0,0])
assert.equal(before.selected,2)
assert.equal(before.pending,false)
assert.equal(before.move,0)
const report={config:c,lead:{steps:ticks(lead),code:hand.code,end:hand.end},before,
  followUp:tap(16),branches:{},otherPatterns:{},bytes:Buffer.byteLength(src)}
for (const [id,runs] of Object.entries({clip,alternative})) {
  const keep=id==='clip'
  const scene=open()
  const sold=step(scene,runs.slice(0,4))
  const end=step(scene,runs.slice(4))
  assert.equal(sold.event,'sold')
  assert.equal(end.event,'expanded')
  assert.equal(end.status,'playing')
  assert.equal(end.selected,2)
  assert.equal(end.move,0)
  assert.equal(end.pending,false)
  assert.equal(end.serial-before.serial,2)
  assert.deepEqual(stock(end),keep?[1,4,1,0,1]:[1,11,0,0,1])
  assert.equal(end.revenue,keep?5:12)
  assert.equal(end.upgrade.invested,6)
  assert.equal(end.available[2],keep)
  const direct=step(make(c),[...lead,...runs])
  assert.deepEqual(end,direct)
  const sealed=kit.seal(make,c,[...lead,...runs],54)
  assert.deepEqual(kit.open(make,c,sealed).s,end)
  const explanation=describe(c,before,end)
  assert.deepEqual(explanation,keep
    ? {headline:'还剩1瓶果汁，现有4币',detail:'交1单收5币，精酿花6币。钱袋少了1币。'}
    : {headline:'果汁已售完，现有11币',detail:'交1单收12币，精酿花6币。钱袋多了6币。'})
  assert.deepEqual(describe(c,before,step(open(),[...wait(54),...runs])),explanation)
  // 两边回到同一柜台再按同一键。该次确认不包含在片段与说明中。
  const then=step(scene,report.followUp)
  assert.deepEqual([then.event,then.score,then.coins,then.goods],keep?['sold',2,11,0]:['blocked',1,11,0])
  if(!keep) assert.equal(describe(c,end,then),null)
  report.branches[id]={steps:ticks(runs),end:sealed.end,explanation,after:end,
    next:{score:then.score,coins:then.coins,goods:then.goods,event:then.event,hint:then.hint}}
}
const left=report.branches.clip.after, right=report.branches.alternative.after
assert.deepEqual(describe(c,make(c).snapshot(),before),
  {headline:'新做了2瓶果汁',detail:'苹果现有0个，果汁现有2瓶。'})
// 接在两笔成交之间的升级不能抹去第一笔收入，也不能把升级奖金再加一次。
assert.deepEqual(describe(c,before,step(open(),[...clip,...tap(16)])),
  {headline:'果汁已售完，现有11币',detail:'交2单收12币，精酿花6币。钱袋多了6币。'})
assert.equal(left.time,right.time)
assert.equal(left.remaining,right.remaining)
assert.equal(describe(c,before,step(open(),wait(210))),null)
assert.equal(describe(c,before,step(open(),tap(4,1,2))),null)
assert.equal(describe(c,before,before),null)
assert.equal(describe(c,left,before),null)
assert.equal(describe(c,left,right),null)
assert.equal(describe(c,before,null),null)
assert.equal(describe({...c,engine:'drive'},before,left),null)
assert.equal(describe(c,before,step(make({...c,seed:48}),[...lead,...clip])),null)
// 缺字段和矛盾账本只用于拒绝测试，绝不写回场景。
assert.equal(describe(c,before,{...left,upgrade:null}),null)
assert.equal(describe(c,before,{...left,coins:left.coins+1}),null)
assert.equal(describe(c,before,{...left,goods:right.goods}),null)

for (const pattern of ['switch','sweep']) {
  const q=plan(recipe.ids,{...recipe.options,picks:['~workshop.'+pattern,...recipe.options.picks.slice(1)]})
  assert.equal(q.status,'ready')
  const cfg=q.config, scene=(await factory(cfg))(cfg), start=scene.snapshot()
  if(pattern==='switch') {
    // 进货、烤两份、卖一份、第二位客人拒绝高价。收入与进货相抵。
    const sold=step(scene,tap(16,2,16,16,2,16))
    const end=step(scene,tap(4,16))
    assert.equal(end.event,'rejected')
    assert.equal(end.rejected-sold.rejected,1)
    assert.equal(end.penalty-sold.penalty,4)
    const result=describe(cfg,start,end)
    assert.deepEqual(result,{headline:'还剩1份蛋糕，现有5币',detail:'交1单收4币，进货花4币，1次报价被拒，扣了4秒。钱袋没变。'})
    report.otherPatterns[pattern]=result
  } else {
    const collected=step(scene,tap(16))
    const end=step(scene,tap(1,16))
    assert.equal(collected.raw-end.raw,2)
    const result=describe(cfg,collected,end)
    assert.deepEqual(result,{headline:'钱袋少了5币，木板现有0块',detail:'扩建花5币和2份木料。'})
    report.otherPatterns[pattern]=result
  }
}
if(process.argv.includes('--record'))
  await writeFile(new URL('evidence.json',import.meta.url),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
console.log('配方与接手点通过，前段',ticks(lead),'步。说明函数',report.bytes,'字节。')
for(const [id,row] of Object.entries(report.branches))
  console.log(id,row.steps,row.explanation,row.next)
console.log('独立载入、无操作、反序、错局、缺字段与另两种作坊规则通过。')
