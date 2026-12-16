// 在全合成上游核对规则层，不引入真实资料或自动选题。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {hash,load,components,bridge,author} from './fixture.mjs'
import {describeMechanism} from '../../../../../library/decision-contracts/index.mjs'
import {decisionFor} from '../../../../../studio/forge/decision.mjs'
import {createGestures,gestureFactory,firstStep} from '../../../../../studio/forge/controls.mjs'
import {feelChoices,chooseFeel,measureFeel} from '../../../../../studio/forge/feel-meter.mjs'
import {makeDemo} from '../../../../../studio/forge/lens/index.mjs'
import {observedEffect} from '../../../../../studio/forge/observed-effects/index.mjs'
import {createScene} from '../../index.mjs'

const {intent,evidence,catalog,studio,panel,compare}=await load()
const patterns=['sweep','switch','pulse']
const config=(engine,pattern)=>({engine,pattern,world:'ink',seed:137,target:5,difficulty:'normal',feel:'flow'})
function legacyCase(engine,pattern){
  const c=config(engine,pattern),v=intent.authorChoice(0,'~'+engine+'.'+pattern)
  const before={...c,score:0,tick:0,status:'playing'},after={...before,score:1,tick:11}
  const demo=makeDemo(c)
  const [menu,entries,example]=panel.designPanel(0,v,v,()=>{}).children[1].children
  return [v,catalog.label(v,0),catalog.describe(v,0),evidence.responseFor(c),panel.decisionScope(null,v),
    menu.value,entries.children,example.textContent,describeMechanism(c),decisionFor(c),firstStep(c),
    !!createGestures(c),!!gestureFactory(c),feelChoices(c),chooseFeel(c,'weight'),
    demo&&[demo.name,demo.guide,demo.frames,Array.from({length:demo.frames},(_,t)=>demo.keys(t))],
    observedEffect(c,before,after)]
}
const original={
  registry:hash([components.available,components.games,components.labels]),
  catalog:hash([catalog.counts,catalog.profiles]),
  oldBranches:Object.fromEntries(components.available.map(k=>[k,hash(patterns.map(p=>legacyCase(k,p)))]))
}
const baseline=new URL('baseline.json',import.meta.url)

assert.deepEqual(original,JSON.parse(readFileSync(baseline,'utf8')))
console.log('原有 25 类 × 3 分支规则、控制、文案与合成候选摘要一致')
const contaminated=await load(true)
assert.equal(hash([contaminated.catalog.counts,contaminated.catalog.profiles]),original.catalog)
assert.equal(components.available.length,25)
assert.equal(Object.hasOwn(components.games,'relay'),false)
assert.deepEqual(Array.from(intent.primary[0]),[...components.available,'relay'])
assert.deepEqual(Array.from(intent.detailKeys(0,'relay')),patterns)
for(const slot of [1,2])assert.equal(intent.detailKeys(slot,'relay').length,0)
assert.equal(studio.available.includes('relay'),false)
assert.equal(Object.hasOwn(studio.presets,'relay'),false)
const ids=catalog.profiles.map(p=>p.id)
const artAndFeel=['~ink.base','~flow.standard']
assert.equal(studio.plan(ids,{picks:[null,...artAndFeel]}).config.engine,'drive')
assert.equal(studio.plan([...ids].reverse(),{picks:[null,...artAndFeel]}).status,'blocked')
const [row,,empty]=catalog.profiles
assert.equal(catalog.offer(row,0).key,'drive.sweep')
assert.equal(catalog.offer(row,0,'drive.pulse').key,'drive.pulse')
assert.equal(catalog.offer(row,0,'@drive.switch').pattern,'switch')
assert.equal(catalog.offer(empty,0),null)
assert.equal(catalog.offer(empty,0,'@drive').engine,'drive')
assert.equal(catalog.search('同屏接力',row),false)
const malformed=['@relay','?relay','relay','~relay','~relay.','~relay.sweep.extra','~relay.constructor','~relay.toString',
  ' ~relay.sweep','~relay.switch ','~relay.pulse\n','~Relay.switch','~~relay.pulse','@~relay.switch',{},['~relay.sweep']]
for(const k of malformed){
  assert.equal(intent.authorChoice(0,k),null)
  assert.equal(catalog.offer(empty,0,k),null)
}
for(const pattern of patterns){
  const bare='relay.'+pattern,key='~'+bare, c=config('relay',pattern)
  const authored=bridge.relayChoice(0,key)
  assert.deepEqual(intent.authorChoice(0,key),authored)
  const plan=studio.plan(ids,{picks:[key,...artAndFeel]})
  assert.equal(bridge.isRelayPlan(plan),true)
  assert.ok(plan.contributions[0].includes(authored.reason))
  assert.ok(plan.contributions[2].includes(author.describeResponse(plan.config)))
  const reopenedPlan=studio.readRecipe(JSON.parse(JSON.stringify(studio.compact(plan))))
  assert.equal(bridge.isRelayPlan(reopenedPlan),true)
  assert.deepEqual(reopenedPlan.config,plan.config)
  for(const code of [bare,'@'+bare,'?'+bare,'~relay'])assert.equal(studio.validatePicks(ids,[code,...artAndFeel]),false)
  assert.equal(studio.validatePicks(ids,[null,key,artAndFeel[1]]),false)
  assert.equal(studio.validatePicks(ids,[null,artAndFeel[0],key]),false)
  assert.equal(catalog.offer(row,0,key).key,key)
  assert.deepEqual(catalog.offer(empty,0,key),authored)
  assert.equal(catalog.label(authored,0),author.game.label)
  assert.equal(catalog.describe(authored,0),author.game.variants[pattern])
  assert.equal(catalog.question(row,0,authored),null)
  assert.equal(panel.decisionScope(row,authored).loss,author.game.omits)
  assert.match(evidence.boundary(row,c,authored),/由你指定/)
  assert.equal(evidence.responseFor(c),author.describeResponse(c))
  assert.match(evidence.responseFor({...c,tempo:'think'}),/38%/)
  assert.deepEqual(describeMechanism(c),author.describeMechanism(c))
  assert.deepEqual(decisionFor(c),author.decisionFor(c))
  assert.equal(firstStep(c),author.firstStep(c))
  assert.equal(gestureFactory(c),author.gestureFactory(c))
  const stale={...authored,key:bare,mode:'dossier'}
  assert.equal(evidence.shortlist(row,0,[stale]).length,0)
  assert.equal(evidence.audit(row,0,stale).decision,'veto')
  const staleRow={...row,available:[[stale,{...stale,key:'ghost'}],[],[]]}
  assert.equal(catalog.offer(staleRow,0),null)
  assert.equal(catalog.offer(staleRow,0,'ghost'),null)
  for(const source of [row,empty,staleRow]){
    for(const k of ['@'+bare,'?'+bare,bare])assert.equal(catalog.offer(source,0,k),null)
    for(const i of [1,2])assert.equal(catalog.offer(source,i,key),null)
  }

  // 控制面板只预览，点击应用才提交。重新打开自选项时保持分支，回切旧动作不留接力文案。
  const chosen=[]
  const [menu,detail,example,,button]=panel.designPanel(0,catalog.offer(row,0),null,v=>chosen.push(v)).children[1].children
  assert.equal(menu.value,'drive')
  assert.equal(menu.children.at(-1).label,'同屏接力')
  menu.value='relay'
  menu.onchange()
  assert.deepEqual(detail.children.map(x=>x.value),patterns)
  detail.value=pattern
  detail.onchange()
  assert.equal(example.textContent,author.game.omits)
  assert.equal(button.disabled,false)
  assert.equal(chosen.length,0)
  button.onclick()
  assert.deepEqual(chosen,[authored])
  const reopened=panel.designPanel(0,chosen[0],null,()=>{}).children[1].children
  assert.equal(reopened[0].value,'relay')
  assert.equal(reopened[1].value,pattern)
  assert.equal(reopened[4].disabled,true)
  menu.value='drive'
  menu.onchange()
  assert.equal(example.textContent,components.games.drive.omits)
  assert.equal(chosen.length,1)
}
console.log('显式自选、回读、撤换、合成高优先级候选、伪造档案和非法别名均符合边界')

for(const bad of [{pattern:'absent'},{difficulty:'unknown'},{challenge:'decision'},{seed:0},{target:6}]){
  const c={...config('relay','sweep'),...bad}
  for(const fn of [firstStep,describeMechanism,decisionFor,gestureFactory,createGestures,makeDemo,feelChoices])assert.equal(fn(c),null,fn.name)
  assert.equal(measureFeel(c,createScene),null)
  assert.throws(()=>chooseFeel(c,'snap'),RangeError)
}
const tiers=['snap','flow','weight']
const trios=[['snap','flow'],['snap','weight'],['flow','weight']]
const seeds=[1,137,8543,9999]
let pairs=0, swaps=0, readings=0, clips55=0, same55=0
for(const pattern of patterns)for(const [i,seed] of seeds.entries())for(const difficulty of ['easy','normal','hard']){
  const c={...config('relay',pattern),seed,difficulty,world:['alpine','ink','neon','dusk'][i],target:[3,5,7,5][i]}
  const paddle=pattern==='pulse'
  const measurements=measureFeel(c,createScene)
  assert.deepEqual(measurements.options.map(x=>x.reading.ticks),paddle?[0,4,9]:[7,12,19])
  assert.equal(chooseFeel(c,'flow'),null)
  readings+=3
  for(const feel of tiers){
    const options={...c,feel}
    const g=createScene(options),h=createScene(options),t=createGestures(options)
    const before=g.snapshot()
    assert.equal(t.tap(-1,493,before),false)
    assert.equal(t.tap(paddle?100:852,493,{...before,mode:'paused'}),false)
    assert.equal(t.tap(paddle?100:852,493,h.snapshot()),true)
    const key=paddle?{down:true}:{action:true}
    g.step(1/60,key)
    h.step(1/60,t.step(h.snapshot()))
    const after=g.snapshot()
    assert.deepEqual(after,h.snapshot())
    assert.notEqual(before.active,after.active)
    assert.match(observedEffect(options,before,after),paddle?/休息换手/:/换.+走[上下]路/)
    assert.equal(observedEffect(options,before,after),author.observedEffect(options,before,after))
    assert.equal(observedEffect(options,after,after),'')
    assert.equal(observedEffect(options,before,{...after,seed:0}),'')
    t.clear()
    g.reset()
    assert.deepEqual(g.snapshot(),before)
    assert.equal(observedEffect(options,after,g.snapshot()),'')
    swaps++
  }

  for(const tempo of [undefined,'steady','quick','relaxed','think','watch','strike']){
    const v={...c,tempo}
    const selected=chooseFeel(v,'weight')
    assert.equal(selected.key,'~weight.'+(tempo||'standard'))
    assert.deepEqual(selected.preview,{...v,feel:'weight'})
    assert.equal(selected.slot,2)
    assert.deepEqual(feelChoices(v),author.feelChoices(v))
    for(const [a,b] of trios){
      const take=compare.paired(createScene,{...v,feel:a},{...v,feel:b},2)
      while(take.step())if(!paddle&&take.tick===55){
        clips55++
        if(take.sameEnd)same55++
      }
      const id=JSON.stringify([pattern,seed,difficulty,tempo,a,b])
      assert.ok(take.first,id)
      assert.equal(take.sameEnd,false,id)
      for(const {s} of take.sides){
        assert.ok(!s.move&&!s.queued&&!s.pending,id)
        assert.ok(paddle?s.lastStroke:s.walking>0,id)
        assert.equal(s.score,0)
      }
      pairs++
    }
  }
}
console.log({readings,swaps,pairs,clips55,same55})
// 一次只提交一个落点或一个按键。途中每帧都走真实手势、消耗和反馈入口。
for(const pattern of patterns){
  const c=config('relay',pattern),game=createScene(c),touch=createGestures(c),messages=[]
  const start=game.snapshot(),a=start.leader,b=1-a
  let s=start
  function tap(x,y){
    assert.ok(touch.tap(x,y,s))
    for(let i=0;i<160;i++){
      const before=s
      game.step(1/60,touch.step(s)||{})
      s=game.snapshot()
      const line=observedEffect(c,before,s)
      if(line)messages.push(line)
      if(!touch.pending()&&!s.transfer&&!s.held&&!s.move&&!s.pending&&!s.queued)return
    }
    assert.fail('一次手势未结束')
  }
  function walk(id,col){
    const p=s.platforms[id][col]
    tap(p.x,p.y)
    assert.equal(s.actors[id].col,col)
  }
  if(pattern==='sweep'){
    walk(a,s.plates[a])
    assert.ok(s.open[b])
    walk(b,s.plates[b])
    assert.ok(s.latched[b])
    assert.ok(s.energy<start.energy)
    assert.match(messages.join(' '),/踩住.*桥门常开/)
  }else if(pattern==='switch'){
    walk(a,2)
    walk(b,2)
    assert.ok(s.canPass)
    const owed=s.fares[2],old=s.energy
    tap(852,493)
    assert.equal(s.carrier,b)
    assert.equal(s.energy,old-owed)
    assert.match(messages.join(' '),/同列.*灯交给/)
  }else{
    assert.ok(Math.abs(s.landing-s.center)>s.window)
    tap(852,493)
    assert.equal(start.energy-s.energy,2)
    tap(100,493)
    assert.equal(s.energy,start.energy)
    assert.match(messages.join(' '),/错过落点.*休息换手/)
  }
  console.log(pattern,messages.join(' / '))
}
