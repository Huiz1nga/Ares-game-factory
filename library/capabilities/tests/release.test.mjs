import {test} from 'node:test'
import assert from 'node:assert/strict'
import {games,deckMoments,catalogOptions} from '../deck.mjs'
import {getCoverage,defaults,findCapabilities} from '../index.mjs'
import {referenceIndex} from '../browse.mjs'
import {describeOption} from '../options.mjs'
import {rolesForGame,roleForMoment} from '../../support.mjs'
import {compile} from '../../database.mjs'
import {makePlan} from '../../../studio/model.mjs'
import {chooseGame} from '../../../production/choice.mjs'
import {checkRuntime,decide} from '../../../production/pipeline/decision.mjs'
import {createGame,shortestPath} from '../../../production/rules.mjs'
import {prove} from '../../../production/deck/replay.mjs'
import {options} from '../../../production/deck/rules.mjs'

test('按正式目录、分流器、编译器和运行参数逐项对照，保留原标签边界',()=>{
  const data={games:games.length,total:0,roles:{play:0,art:0,feel:0},standard:0,deckStarter:0,deckParameterOnly:0,deckCompatible:0,design:0,transfer:{},sameDefault:0}
  const starters=new Set(),transferGames=new Set()
  for(const game of games){
    for(const role of rolesForGame(game))data.roles[role]++
    for(const m of game.moments){
      data.total++
      const id=game.id+'/'+m.id
      const cap=getCoverage(m)
      const starter=deckMoments.has(id)
      assert.equal(!!roleForMoment(game,m),!!cap||starter,id)
      if(starter){data.deckStarter++;starters.add(game.id);continue}
      if(!cap){data.design++;continue}
      const src=catalogOptions.lookup(m.id).find(s=>s.gameId===game.id&&s.momentId===m.id)
      assert.equal(src?.item,cap,id)
      assert.ok(catalogOptions.lookup(m.label).includes(src))
      if(m.basis) {
        data.transfer[m.tag]=(data.transfer[m.tag]||0)+1
        transferGames.add(game.id)
        assert.ok(catalogOptions.lookup(m.basis).includes(src))
        assert.ok(m.adapted && !m.sourceTag)
        assert.ok(findCapabilities(m.label).includes(cap),id)
        assert.equal(getCoverage(m.basis),null)
        assert.equal(src.basisCategory,m.kind==='art'?'画面':'玩法')
      }
      const picks=[{gameId:game.id,momentId:m.id,priority:'must'}]
      const deck=chooseGame({text:'组牌',picks})
      if(deck.plan?.playable && deck.plan.sources.some(s=>s.momentId===m.id))data.deckCompatible++
      if(src.deck){
        assert.equal(chooseGame({text:'',picks}).plan.playable,false)
        assert.ok(deck.plan?.playable)
        data.deckParameterOnly++
        continue
      }
      const sel=chooseGame({text:cap.field==='engine'?'':'走格子',picks})
      assert.equal(sel.kind,'standard',id)
      const plan=makePlan(sel.input,games,compile)
      assert.equal(plan.playable,true,id)
      const actual=checkRuntime({engine:plan.engine,params:plan.params,...(plan.chain?{chain:true}:{})})
      const decision=decide(sel.input,{games,compile})
      assert.equal(decision.status,'candidate',id+' '+decision.reasons.join(' '))
      assert.deepEqual(decision.config,actual,id)
      const state=createGame(actual).snapshot()
      assert.equal(['engine','chain'].includes(cap.field)?state[cap.field]:state.params[cap.field],cap.value,id)
      if(cap.value===defaults[cap.field]){
        data.sameDefault++
        assert.match(describeOption(cap),/默认/)
      }
      if(cap.field==='palette')assert.match(describeOption(cap),/不含原作素材授权/)
      data.standard++
    }
  }
  data.deckGames=starters.size
  data.transferGames=transferGames.size
  data.designLabels=referenceIndex(games,deckMoments).length
  assert.equal(data.total,data.standard+data.deckStarter+data.deckParameterOnly+data.design)
  console.log('封版目录核对',JSON.stringify(data))
})

test('第七轮原抽三项，保留、移除和原标签的结果分别核验',()=>{
  const refs=['steam-3219180','steam-1622130','steam-3257490'].map(id=>games.find(g=>g.id===id))
  const picks=refs.map(g=>({gameId:g.id,momentId:g.moments.find(m=>m.basis).id,priority:'must'}))
  const build=picks=>makePlan({text:'',picks},games,compile)
  const plan=build(picks)
  assert.equal(plan.playable,true)
  assert.equal(plan.engine,'grid')
  assert.deepEqual(plan.params,{...defaults,palette:'mint'})
  assert.equal(build(picks.slice(1)).playable,false)
  assert.equal(build([picks[0],picks[2]]).params.palette,'dusk')
  assert.deepEqual(build(picks.slice(0,2)).params,plan.params)
  const raw=refs.map(g=>({gameId:g.id,momentId:g.moments.find(m=>m.sourceTag&&m.label===g.moments.find(m=>m.basis).basis).id,priority:'must'}))
  assert.equal(build(raw).playable,false)
  const game=createGame(plan)
  for(const move of shortestPath(plan.params.target))game.input(move)
  assert.equal(game.state.status,'won')
})

test('组牌独立核验所有参数的可解性，不与标准玩法数相加',()=>{
  let n=0
  for(const palette of options.palette)for(const pace of options.pace)
  for(const target of options.target)for(const forgiving of options.forgiving){
    const proof=prove({palette,pace,target,forgiving})
    assert.equal(proof.win.state.status,'won')
    assert.deepEqual(proof.losses.map(l=>l.state.reason),['燃料不足','金币不足'])
    n++
  }
  assert.equal(n,48)
})
