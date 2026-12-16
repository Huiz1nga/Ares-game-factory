import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {decisionFor} from './tips.mjs'
import {engines,patterns,seeds,settings,blind,setup,base,dt,pad} from './play.mjs'
import {summarize} from './audit.mjs'
import {collect,branches} from './choices.mjs'
import {goalsFor} from '../../../production/goals/index.mjs'

const json=async name=>JSON.parse(await readFile(new URL(name+'.json',import.meta.url),'utf8'))
const {cells}=await json('grid')
const recorded=await json('branches')
const {byKey,records,missing}=await json('sources')
const units=Object.keys(cells)
const wins=x=>x.startsWith('W')
test('21 类 63 格，目录首选、候选和 11 个进阶目标分别记账',()=>{
  assert.equal(engines.length,21)
  assert.deepEqual(units,engines.flatMap(k=>patterns.map(p=>k+'.'+p)))
  assert.equal(units.filter(k=>cells[k].goal).length,11)
  assert.equal(Object.values(byKey).reduce((n,x)=>n+x.defaults,0)+missing,records)
  for(const key of units){
    const {rows,normal,challenge,goal}=cells[key]
    const [engine,pattern]=key.split('.')
    assert.equal(goal,goalsFor({engine,pattern,...settings})?.title)
    assert.equal(rows.length,seeds.length)
    assert.deepEqual(normal,summarize(rows))
    if(challenge)assert.deepEqual(challenge,summarize(rows,true))
    for(const r of rows){
      assert.ok(!wins(r.still))
      for(const k of Object.keys(blind))assert.match(r[k],/^[PLW]\d+[+-]?$/)
      if(goal)assert.ok(r.advanced.endsWith('+'))
    }
    const x=byKey[key]
    assert.ok(x.pass<=x.defaults&&x.defaults<=x.selectable&&x.selectablePass<=x.selectable)
    assert.equal(!!x.sample,x.selectable>0)
    if(x.sample)assert.equal(new Set(x.sample.ids).size,3)
  }
})
test('只有实测过的 36 格提供四句建议，调用不会污染下一局',()=>{
  assert.equal(Object.keys(branches).length,36)
  assert.equal(new Set(Object.keys(branches).map(k=>k.split('.')[0])).size,12)
  for(const key of units){
    const [engine,pattern]=key.split('.')
    const config=Object.freeze({engine,pattern,...settings})
    const v=decisionFor(config)
    if(!branches[key]){assert.equal(v,null);continue}
    assert.deepEqual(Object.keys(v),['prompt','move','cost','alternative'])
    for(const s of Object.values(v))assert.ok(s.length<=43&&s.length>4,s)
    assert.ok(v.prompt.endsWith('？'))
    const original={...v}
    v.prompt=''
    assert.deepEqual(decisionFor(config),original)
    assert.deepEqual(decisionFor({...config,seed:seeds.at(-1),world:'neon'}),original)
  }
  for(const cfg of [null,{},'quest',{engine:'idle'},{engine:'__proto__',pattern:'sweep'},
    {engine:'idle',pattern:'sweep',target:-3},{engine:'quest',pattern:'unknown'}])assert.equal(decisionFor(cfg),null)
})
test('同局分支均由五键生成，逐局重放普通与进阶并核对实选路径',async()=>{
  const evidence=await collect(true)
  let count=0
  for(const key of Object.keys(branches)){
    const [engine,pattern]=key.split('.'),m=await setup(engine)
    for(const [i,{seed,paths,first,start}] of evidence[key].entries()){
      const config={...settings,engine,pattern,seed}
      assert.equal(seed,seeds[i])
      const tapes=paths.map(p=>p.runs.flatMap(([v,n])=>Array(n).fill(v)))
      assert.deepEqual(tapes[0].slice(0,first),tapes[1].slice(0,first))
      assert.notEqual(tapes[0][first],tapes[1][first])
      for(const [j,path] of paths.entries()){
        const g=m.createScene(config),w=m.create(config)
        assert.equal(tapes[j].length,path.end.frames)
        for(const v of tapes[j]){
          g.step(dt,pad[v]);w.step(dt,pad[v])
        }
        const a=g.snapshot(),b=w.snapshot()
        assert.equal(a.status,path.status)
        assert.equal(base(b),a.status)
        assert.equal(a.score,path.end.score)
        assert.equal(b.score,a.score)
        if(path.advanced)assert.equal(b.status,path.advanced)
        count++
      }
      assert.deepEqual({seed,first,start,paths:paths.map(({runs,...p})=>p)},recorded[key][i])
    }
  }
  assert.ok(count>=360)
})
test('逐一核对收益、资源与补救，结局或进度相同也须有实质差异',()=>{
  for(const [key,trials] of Object.entries(recorded))for(const {paths} of trials){
    const [a,b,c]=paths,[x,y,z]=paths.map(p=>p.at)
    const u=a.end,v=b.end
    assert.equal(a.status,'won')
    assert.equal(b.status,'won')
    if(c&&key.startsWith('traverse.'))assert.equal(c.status,'lost')
    else if(c)assert.equal(c.status,'won')
    if(a.advanced)assert.equal(a.advanced,'won')
    const [engine,p]=key.split('.')
    let valid=false
    switch(engine){
      case 'workshop':
        if(p==='switch')valid=u.revenue>v.revenue&&c.end.penalty===4&&c.end.rejected===1&&c.advanced==='won'
        else valid=u.shipped>v.shipped&&u.batches>v.batches&&u.revenue>v.revenue&&b.advanced==='lost'
        break
      case 'deck':
        if(p==='sweep')valid=u.bursts>=3&&v.bursts<3&&u.bonus===u.bursts*3
        else if(p==='switch')valid=u.swaps>0&&!v.swaps&&v.deckSize>u.deckSize
        else valid=!u.broken&&v.broken===1&&v.plays>u.plays&&v.chains>=2
        break
      case 'idle':
        if(p==='sweep')valid=u.double&&!v.double&&u.produced>u.refined&&v.produced===v.refined&&u.openAtDouble>=2
        else if(p==='switch')valid=x.income>=10&&y.income===8&&z.income===10&&z.sold===2&&c.advanced==='won'
        else valid=x.taps===5&&y.taps===2&&x.burst>y.burst&&x.boost>y.boost&&b.advanced==='lost'
        break
      case 'quest':
        if(p==='sweep')valid=x.need[1]>0&&!y.need[1]&&x.need[0]<y.need[0]&&x.active[1]!==y.active[1]
        else if(p==='switch')valid=x.link===1&&!y.link&&u.maxBond>v.maxBond&&b.advanced==='lost'
        else valid=x.charges===1&&y.charges===0&&x.experience<y.experience&&u.casts>0
        break
      case 'story':
        if(p==='sweep')valid=u.leaders.at(-1)!==u.leaders[0]&&v.leaders.at(-1)===v.leaders[0]&&b.advanced==='lost'
        else if(p==='switch')valid=u.clues===v.clues+1&&v.ending==='late'&&c.end.ending===u.ending&&c.end.revisions===u.revisions-1
        else valid=x.committed.oil>y.committed.oil&&x.committed.rope<y.committed.rope&&u.ending==='beacon'&&v.ending==='bridge'
        break
      case 'traverse':valid=x.visited===1&&!y.visited&&x.travel>y.travel&&x.fuel>y.fuel&&!c.end.fuel;break
      case 'survive':valid=x.shield===1&&!y.shield&&x.radius>y.radius&&x.speed<y.speed&&x.recharge>y.recharge;break
      case 'logic':valid=v.refund===1&&v.rewinds===1&&v.presses===u.presses+1&&u.remaining===v.remaining;break
      case 'sport':valid=x.score===1&&y.hp===x.hp-1&&y.result===(p==='switch'?'caught':'short')&&v.shots===u.shots+1;break
      case 'duel':valid=x.quality==='perfect'&&y.quality==='good'&&z.misses===1&&z.hp===x.hp-1;break
      case 'settle':
        if(p==='sweep')valid=x.population===1&&!y.population&&y.money===x.money+1
        else if(p==='switch')valid=x.ore>0&&y.waiting===1&&!y.output&&v.output>=5
        else valid=x.homes===1&&!y.homes&&x.money===y.money&&v.streets>0
        break
      case 'tactics':valid=x.score>0&&y.lost===1&&y.hp===x.hp-1&&v.score===5;break
    }
    assert.ok(valid,key)
  }
})
test('正反例，机械成功、进阶反例与需要重新做决策的情况共存',()=>{
  const press=cells['workshop.switch'].rows
  assert.ok(press.every(x=>x.march32==='W5-'&&x.advanced==='W5+'))
  assert.ok(cells['idle.sweep'].rows.every(x=>x.alternate==='W5+'&&x.march32==='W5-'))
  assert.ok(byKey['quest.switch'].sensitivity['3.flow'].march32.every(x=>x==='W3+'))
  assert.ok(cells['quest.switch'].rows.every(x=>x.march32==='W5-'))
  assert.ok(cells['logic.switch'].rows.every(x=>!wins(x.x)&&!wins(x.y)))
  assert.ok(cells['jump.switch'].rows.every(x=>!wins(x.missed)&&wins(x.adapt)))
})
