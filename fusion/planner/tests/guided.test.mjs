import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {evaluate,inspect,adjust,without} from '../planner.mjs'
import {scope,orderSources} from '../sources.mjs'
import {differences,explain} from '../effects.mjs'
import {editOptions,previewEdit} from '../revision.mjs'
import {createGame} from '../../../production/rules.mjs'

const {guided,grid,deck}=JSON.parse(readFileSync(new URL('./guided.json',import.meta.url),'utf8'))
function rows(input) {
  const plan=evaluate(input)
  return orderSources(inspect(input,plan).flatMap(({game,entries})=>entries.map(row=>{
    const effect=explain(input,game,row.moment,plan)
    return {title:game.title,effect,scope:scope(plan,row,effect)}
  })))
}
test('guided · 三种来源按用途排列，顺序不影响原稿',()=>{
  const shuffled={...guided,picks:[...guided.picks].reverse()}
  const copy=structuredClone(shuffled)
  const list=rows(shuffled)
  assert.deepEqual(list.map(x=>[x.scope.label,x.title]),[
    ['玩法','极限竞速 地平线 5'],['画风','了不起的修仙模拟器'],['手感','传说法师2']
  ])
  assert.match(list[1].scope.summary,/仅换成墨线配色/)
  assert.match(list[2].scope.summary,/3\.2 秒.*2\.05 秒/)
  assert.deepEqual(shuffled,copy)
})

test('逐个移除后实际缺少核心、回到暮色和放慢节奏',()=>{
  const [core,art,feel]=guided.picks.map(({gameId})=>without(guided,gameId))
  assert.equal(core.after.playable,false)
  assert.deepEqual(differences(art.before,art.after),[{key:'配色',from:'墨线',to:'暮色'}])
  assert.equal(feel.after.params.pace,'calm')
  assert.deepEqual(differences(feel.before,feel.after).map(x=>x.key),['节奏','慢行秒数','快行秒数'])
})

test('预演改版不写回，整段慢行穿第一环所需时间与规则一致',()=>{
  const plan=evaluate(guided)
  const base=structuredClone(plan)
  const next=previewEdit(guided,plan,'pace','calm')
  for (const [edition,ms] of [[plan,3200],[next,5100]]) {
    const game=createGame(edition)
    game.input('left')
    game.tick(ms-1)
    assert.equal(game.state.score,0)
    game.tick(2)
    assert.equal(game.state.score,1)
  }
  assert.equal(createGame(next).state.fastMs,3400)
  assert.equal(createGame(plan).state.fastMs,2050)
  assert.deepEqual(plan,base)
  assert.deepEqual(evaluate(guided),base)
})

test('被原话覆盖、仅设计单、锁定不支持的项目都不会冒充已采用',()=>{
  const least=rows({...guided,text:'必须慢节奏。'})
  assert.match(least[2].scope.summary,/已被覆盖/)
  const design=adjust(guided,'F2','F2-unsupported','prefer')
  const list=rows(design)
  assert.equal(list.length,4)
  assert.match(list[3].scope.summary,/仅入设计单/)
  assert.equal(evaluate(design).playable,true)
  assert.equal(evaluate(adjust(design,'F2','F2-unsupported','must')).playable,false)
})

test('复审 B · 排除 7 颗与锁定霓虹影响可改范围，移除后开放',()=>{
  const plan=evaluate(grid)
  const change=without(grid,'A2')
  assert.deepEqual(change.changes,['玩法和参数不变'])
  assert.deepEqual(change.edits,[{name:'目标数',previous:['3 颗','5 颗'],future:['3 颗','5 颗','7 颗'],released:['7 颗'],blocked:[]}])
  assert.throws(()=>previewEdit(grid,plan,'target',7))
  assert.throws(()=>previewEdit(grid,plan,'palette','ink'))
  assert.equal(previewEdit(change.next,change.after,'target',7).params.target,7)
  assert.deepEqual(without(grid,'F1').edits[0].released,['暮色','薄荷','墨线'])
})

test('复审 A · 组牌动作按真实用途，改版保留重选限制',()=>{
  const plan=evaluate(deck)
  assert.equal(plan.engine,'deck')
  assert.equal(rows(deck)[0].scope.kind,'play')
  assert.equal(previewEdit(deck,plan,'palette','neon').params.palette,'neon')
  assert.throws(()=>previewEdit(deck,plan,'forgiving',true))
  assert.equal(editOptions(deck,plan).find(x=>x.field==='target').choices.length,3)
  assert.deepEqual(without(deck,'A1').edits[0].released,['可重选一次'])
})
