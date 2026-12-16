import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {goalsFor,wrapGoal} from '../index.mjs'
import {makeDriver} from './replay.mjs'
import {compare,engines,patterns,normal,load} from './compare.mjs'

test('普通版与不提供该进阶目标的场景原样透传，按需预览，不改配置',async()=>{
  const {createScene}=await load('workshop')
  const c=Object.freeze({...normal,engine:'workshop',pattern:'sweep'})
  const spec=goalsFor(c)
  assert.deepEqual(spec,goalsFor({...c,challenge:'decision'}))
  assert.ok(spec.title&&spec.description&&spec.conditions.every(t=>typeof t==='string'))
  spec.conditions.length=0
  assert.equal(goalsFor(c).conditions.length,2)
  for(const cfg of [c,{...c,challenge:true},{...c,challenge:'other'},
    {...c,engine:'drive',challenge:'decision'},{...c,engine:'quest',challenge:'decision'}]){
    const original=Object.freeze({snapshot:()=>({status:'playing'}),other:123})
    const same=wrapGoal(given=>{assert.equal(given,cfg);return original})(cfg)
    assert.equal(same,original)
  }
  assert.equal(goalsFor({...c,target:4}),null)
  assert.equal(goalsFor({...c,engine:'drive'}),null)
  assert.equal(goalsFor({...c,engine:'story',pattern:'switch'}),null)
  assert.equal(goalsFor(null),null)
  assert.throws(()=>wrapGoal(createScene)({...c,target:4,challenge:'decision'}))
})

test('离线模块无导入，无顶层环境要求，保留原场景 step、reset 与 draw',async()=>{
  const source=await readFile(new URL('../index.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(source,/\b(import|require|fetch|eval|document|window|globalThis)\b/)
  const compiled=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
  assert.deepEqual(Object.keys(compiled).sort(),['goalsFor','wrapGoal'])
  for(const engine of engines){
    const {createScene}=await load(engine)
    for(const pattern of patterns){
      const c={...normal,engine,pattern,challenge:'decision'}
      const spec=compiled.goalsFor(c)
      let original
      const game=compiled.wrapGoal(cfg=>(original=createScene(cfg)))(c)
      for(const key of ['step','reset','draw'])assert.equal(game[key],original[key])
      if(!spec){assert.equal(original,game);continue}
      const first=game.snapshot()
      assert.equal(first.score,0)
      assert.equal(first.status,'playing')
      assert.equal(first.goal.complete,false)
      assert.equal(first.goal.summary,spec.conditions[1])
      first.goal.complete=true
      assert.equal(game.snapshot().goal.complete,false)
      for(let i=0;i<3600;i++)game.step(1/60,{})
      assert.equal(game.snapshot().score,0)
      assert.notEqual(game.snapshot().status,'won')
    }
  }
})

test('先达进阶条件不会自动胜利，随后错过原目标仍然失败',async()=>{
  const {createScene}=await load('deck')
  const c={...normal,engine:'deck',pattern:'pulse',challenge:'decision'}
  const scene=wrapGoal(createScene)(c),driver=makeDriver(c)
  let s=scene.snapshot()
  for(let tick=1;tick<3000&&!s.goal.complete;tick++){
    scene.step(1/60,driver(s,tick));s=scene.snapshot()
  }
  assert.equal(s.goal.complete,true)
  assert.equal(s.status,'playing')
  assert.ok(s.score<c.target)
  for(let i=0;i<6000;i++)scene.step(1/60,{})
  const lost=scene.snapshot()
  assert.equal(lost.status,'lost')
  assert.equal(lost.goal.baseStatus,'lost')
  assert.equal(lost.score,s.score)
  assert.equal(lost.goal.complete,true)
})

test('选择后可改口，待确认账本不会预支进阶进度',async()=>{
  const {createScene}=await load('story')
  const c={...normal,engine:'story',pattern:'sweep',challenge:'decision'}
  const game=wrapGoal(createScene)(c),first=game.snapshot()
  const tap=key=>{
    game.step(1/60,{[key]:true})
    for(let i=0;i<18;i++)game.step(1/60,{})
    return game.snapshot()
  }
  const preview=tap('action')
  assert.notDeepEqual(preview.stock,preview.committed)
  assert.deepEqual(preview.goal,first.goal)
  tap('left')
  const revise=tap('action')
  assert.equal(revise.phase,'choice')
  assert.deepEqual(revise.goal,first.goal)
  tap('action')
  const commit=tap('action')
  assert.notDeepEqual(commit.goal,first.goal)
  assert.equal(commit.score,1)
})

test('同输入对照，11 个目标覆盖 3/5/7、三难度、三手感，并核对终局和重开',async()=>{
  const report=await compare()
  assert.equal(Object.keys(report.cases).length,11)
  for(const [key,row] of Object.entries(report.cases)){
    assert.deepEqual(row.exceptions,[],key)
    for(const target of [3,5,7]){
      const t=row.targets[target]
      assert.equal(t.count,63)
      assert.equal(t.baseWon,t.count)
      assert.equal(t.advancedWon,t.count)
      assert.equal(t.example.score,target)
      assert.equal(t.example.goal.complete,true)
    }
    assert.equal(row.stock.baseWon,7,key)
    assert.ok(row.fixed[32].missed>0,key)
    for(const x of Object.values(row.fixed))assert.equal(x.baseWon,x.advancedWon+x.missed)
  }
})

test('额外抽查困难厚重的 89 个等距种子，覆盖全部工坊、组牌、放置与目标数',async()=>{
  let trials=0
  for(const engine of ['workshop','deck','idle']){
    const {createScene}=await load(engine)
    for(const pattern of patterns)for(const target of [3,5,7])for(let i=0;i<89;i++){
      const c={...normal,engine,pattern,target,difficulty:'hard',feel:'weight',
        seed:1+Math.floor(i*9998/88),challenge:'decision'}
      const game=wrapGoal(createScene)(c),driver=makeDriver(c)
      let s=game.snapshot()
      for(let tick=1;tick<=6000&&s.status==='playing';tick++){
        game.step(1/60,driver(s,tick));s=game.snapshot()
      }
      assert.equal(s.status,'won',JSON.stringify(c))
      trials++
    }
  }
  assert.equal(trials,2403)
})

// 两种打法都要通过原场景自己的库存、报价、计时与结算。
test('丰收账本可先投资再交货，也可以不投资、集中交大单',async()=>{
  const {createScene}=await load('workshop')
  const c={...normal,engine:'workshop',pattern:'pulse',challenge:'decision'}
  const outcomes=[]
  for(const invest of [true,false]){
    const g=wrapGoal(createScene)(c),driver=makeDriver(c)
    let s=g.snapshot()
    for(let i=1;i<=6000&&s.status==='playing';i++){
      let input={}
      if(invest)input=driver(s,i)
      else if(!s.move&&!s.pending&&s.age>=.25){
        const next=s.goods>=2?2:s.raw>=s.recipe?1:0
        if(next!==s.selected)input=next>s.selected?{right:true}:{left:true}
        else if(next===2&&!s.order.premium)input={up:true}
        else if(next||!s.regrow)input={action:true}
      }
      g.step(1/60,input);s=g.snapshot()
    }
    assert.equal(s.status,'won')
    assert.equal(s.goal.complete,true)
    assert.equal(s.score,c.target)
    assert.ok(s.revenue>=35)
    outcomes.push({level:s.level,shipped:s.shipped})
  }
  assert.equal(outcomes[0].level,1)
  assert.equal(outcomes[1].level,0)
  assert.notEqual(outcomes[0].shipped,outcomes[1].shipped)
})

test('售晶均价按实际成交结算，先低卖仍能用高价补回来',async()=>{
  const {createScene}=await load('idle')
  const c={...normal,engine:'idle',pattern:'switch',challenge:'decision'}
  const g=wrapGoal(createScene)(c)
  let s=g.snapshot(),low=false
  for(let i=1;i<=4200&&!s.goal.complete;i++){
    let input={}
    if(!s.move&&s.age>.3){
      if(s.selected!==2)input={right:true}
      else if(s.crystals&&(s.sold?s.price===6:s.price<=4))input={action:true}
    }
    g.step(1/60,input);s=g.snapshot()
    if(s.sold===1&&s.income<5){low=true;assert.equal(s.goal.complete,false)}
  }
  assert.ok(low)
  assert.ok(s.goal.complete)
  assert.equal(s.score,0)
  assert.equal(s.status,'playing')
})
