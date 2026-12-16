import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {games,compile,search} from '../../library/explore.mjs'
import {profile,facets,matches,roleForMoment,rolesForGame} from '../../library/facets.mjs'
import {startsDeck,readyGame} from '../../library/support.mjs'
import {compile as compileDeck} from '../../production/deck/compiler.mjs'
import {loadCases,evaluate} from '../discovery/test-search.mjs'

const roles=['play','art','feel']
const ids=rows=>rows.map(g=>g.id)
const counts=()=>({play:0,art:0,feel:0})

test('用实际编译结果逐项复核全库用途，作品按用途去重',()=>{
  const options=counts(),added=counts(),gamesByRole=counts()
  const stats={games:games.length,moments:0,designOnly:0,deckActions:0,deckGames:0,deckOnly:0,ready:0}
  for(const game of games){
    const matched=new Set()
    let hasDeck=false
    for(const m of game.moments){
      stats.moments++
      const picks=[{gameId:game.id,momentId:m.id,priority:'must'}]
      // 组牌单独起局。原三类中纯画风、手感和规则需要配一个玩法，统一用方格验证。
      const deck=compileDeck({text:'',picks},[game]).playable
      let expected=''
      if(deck){
        expected='play'
        stats.deckActions++
        hasDeck=true
      }else{
        const p=compile({text:m.kind==='play'?'':'走方格。',picks})
        if(p.engine&&!p.conflicts.length&&!p.gaps.length)expected=m.kind==='rule'?'feel':m.kind
      }
      assert.equal(startsDeck(game,m),deck,m.id)
      assert.equal(roleForMoment(game,m),expected,m.id)
      if(expected){
        options[expected]++
        matched.add(expected)
        if(m.basis)added[expected]++
      }else stats.designOnly++
    }
    if(hasDeck)stats.deckGames++
    if(hasDeck&&!game.ready)stats.deckOnly++
    if(matched.size)stats.ready++
    const expected=roles.filter(r=>matched.has(r))
    for(const r of matched)gamesByRole[r]++
    assert.deepEqual(rolesForGame(game),expected,game.id)
    assert.deepEqual(profile(game).role,expected,game.id)
    assert.equal(readyGame(game),!!matched.size,game.id)
    assert.equal(matches(game,{momentsOnly:true}),!!matched.size,game.id)
  }
  assert.ok(stats.deckActions>=64&&stats.deckGames>=63)
  const all=search('')
  const {counts:menu}=facets(all)
  assert.equal(menu.momentsOnly.get(true),stats.ready)
  assert.equal(search('',{momentsOnly:true}).length,stats.ready)
  for(const role of roles){
    const filtered=search('',{role})
    assert.ok(added[role]>0)
    assert.equal(filtered.length,gamesByRole[role])
    assert.equal(menu.role.get(role),gamesByRole[role])
    assert.deepEqual(ids(filtered),ids(search('',{momentsOnly:true,role})))
  }
  console.log(JSON.stringify({stats,gamesByRole,options,added}))
})

test('组牌例外优先于 rule，规则按手感处理，同作未支持项不继承用途',()=>{
  const duel=search('游戏王：大师决斗',{momentsOnly:true,role:'play'})[0]
  assert.equal(duel.id,'east-yugioh-master-duel')
  assert.equal(roleForMoment(duel,duel.moments.find(m=>m.label==='组建卡组')),'play')
  const spire=games.find(g=>g.id==='D5')
  assert.equal(roleForMoment(spire,spire.moments.find(m=>m.id==='D5-unsupported')),'play')
  const runner=games.find(g=>g.id==='A2')
  assert.equal(roleForMoment(runner,runner.moments.find(m=>m.tag==='long')),'feel')
  const tallarn=search('塔兰之战',{role:'play'})[0]
  assert.equal(roleForMoment(tallarn,tallarn.moments.find(m=>m.tag==='grid')),'play')
  assert.equal(roleForMoment(tallarn,tallarn.moments.find(m=>m.label==='阵营切换')),'')
  assert.equal(roleForMoment(tallarn,null),'')
  assert.equal(roleForMoment(tallarn,{id:'missing',kind:'rule',tag:'unknown'}),'')
  assert.deepEqual(search('LEGO Party!',{momentsOnly:true}),[])
  assert.deepEqual(search('地平线',{role:'unsupported'}),[])
})

test('role 独立于 play 与 art，交叉筛选计数可复算，互斥平台和商店不产生虚假用途',()=>{
  let combinations=0
  for(const [query,filter] of [
    ['', {role:'art',platform:'Windows',store:'Steam',momentsOnly:true}],
    ['', {role:'feel',platform:'Switch',store:'Steam'}],
    ['', {role:'play',art:'像素图形'}],
    ['地平线',{role:'play',play:'竞速'}],
    ['战锤',{role:'feel',store:'Steam'}],
    ['COD',{role:'feel',line:'主系列'}],
    ['幽灵行者',{role:'art'}],
    ['游戏王',{role:'play'}]
  ]){
    const pool=search(query)
    const {list,counts:menus}=facets(pool,filter)
    assert.deepEqual(ids(list),ids(search(query,filter)))
    for(const role of roles){
      const expected=pool.filter(g=>matches(g,{...filter,role}))
      assert.equal(menus.role.get(role)||0,expected.length)
      assert.deepEqual(ids(expected),ids(search(query,{...filter,role})))
      combinations++
    }
    for(const key of ['platform','store','momentsOnly','play','art']){
      for(const [value,count] of menus[key]){
        const expected=pool.filter(g=>matches(g,{...filter,[key]:value}))
        assert.equal(count,expected.length,key+' '+value)
        combinations++
      }
    }
  }
  console.log('交叉条件复算',combinations)
})

test('保留原查询排序及别名、年版、反混淆和应为空的约束；只读既有搜索题',async()=>{
  const {rows}=await loadCases()
  const original=JSON.parse(readFileSync(new URL('../discovery/holdout-current.json',import.meta.url),'utf8'))
  const {summary}=evaluate(rows,search)
  assert.equal(summary.failureCount,0)
  assert.equal(summary.positive.first,summary.positive.total)
  assert.equal(summary.empty.correctlyEmpty,summary.empty.total)
  assert.equal(summary.guard.rejectedFirst,0)
  for(const row of original.rows)assert.equal(search(row.query)[0]?.id,row.resolved,row.query)
  const digest=cases=>createHash('sha256').update(JSON.stringify(cases.map(({query})=>[query,ids(search(query))]))).digest('hex')
  console.log(JSON.stringify({main:rows.length,mainHash:digest(rows),extra:original.rows.length,extraHash:digest(original.rows)}))
})
