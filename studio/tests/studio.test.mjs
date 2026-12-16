import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../../library/catalog.mjs'
import {compile} from '../../fusion/index.mjs'
import {
  project, restore, change, count, resolve, findGames, engines, makePlan,
  differences, limits, propose
} from '../model.mjs'

const game=id=>games.find(g=>g.id===id)
const add=(picks,id,tag,priority='prefer')=>change(picks,id,game(id).moments.find(m=>m.tag===tag).id,priority)
const plan=draft=>makePlan(draft,games,compile)
test('本地百科可按别名、设备和商店组合检索',()=>{
  for(const [query,id] of [['给他爱','GTA'],['GTA 5','GTA'],['极品飞车','F1'],['光 遇','SKY'],['Stardew valley','E2']]){
    assert.equal(findGames(games,{query})[0].id,id)
  }
  assert.equal(findGames(games,{query:'星露谷',store:'Steam',platform:'Windows',momentsOnly:true})[0].id,'E2')
  assert.deepEqual(findGames(games,{query:'极品飞车',platform:'iOS'}),[])
  assert(findGames(games,{momentsOnly:true}).every(g=>g.moments.length))
  assert.deepEqual(findGames(games,{query:'完全找不到的小游戏'}),[])
})
test('三款上限按作品去重，改优先级不移动时刻，可以移除后换入',()=>{
  let picks=add(add([], 'F1','neon'), 'F1','brisk')
  picks=add(add(picks,'E2','garden'),'SKY','calm')
  assert.equal(count(picks),3)
  assert.equal(picks.length,4)
  assert.throws(()=>add(picks,'GTA','route'),/最多/)
  const updated=add(picks,'F1','neon','exclude')
  assert.equal(updated[0].priority,'exclude')
  assert.equal(picks[0].priority,'prefer')
  assert.equal(resolve(games,updated[0]).moment.tag,'neon')
  const replaced=add(add(updated,'SKY','calm',null),'GTA','route')
  assert.equal(count(replaced),3)
})
test('三个灵感入口无需参考，能生成正式方案且不引入未实现能力',()=>{
  for(const [engine,[,text]] of Object.entries(engines)){
    const draft={...project(),text}
    const result=plan(draft)
    assert.equal(result.engine,engine)
    assert.equal(result.playable,true)
    assert.deepEqual(result.gaps,[])
    assert.equal(limits(draft,games,compile,result.params).size,0)
  }
})
test('冲突、能力缺口和零动作要求不会误开试玩',()=>{
  const picks=add(add([],'E2','garden','must'),'C1','grid','must')
  const conflict=plan({...project(),picks})
  assert(conflict.conflicts.length)
  assert(!conflict.playable)
  const unknown=plan({...project(),text:'必须多人联机，走格子'})
  assert(unknown.gaps.length)
  assert(!unknown.playable)
  assert(!plan(project()).playable)
  assert(!plan({...project(),text:'画面用水墨'}).playable)
})
test('在调参和文字微调中同时保护原话与参考约束',()=>{
  const picks=add(add([],'SKY','calm','must'),'F1','neon','exclude')
  const draft={...project(),text:'走格子，必须目标3个，不要严格',picks}
  const result=plan(draft)
  assert(result.playable)
  const rules=limits(draft,games,compile,result.params)
  for (const field of ['pace:brisk','palette:neon','target:7','target:5','forgiving:false']) {
    assert(rules.has(field),field)
  }
  assert(propose('没爽感','grid',result.params,rules,compile).error)
  const tweak=propose('换成水墨','grid',result.params,rules,compile)
  assert.deepEqual(tweak.params,{...result.params,palette:'ink'})
})
test('用一句话提议改版，不动未提及的参数，未支持的要求如实说明',()=>{
  const current={palette:'mint',pace:'brisk',target:7,forgiving:false}
  const tweak=propose('太飘了','route',current,new Map(),compile)
  assert.deepEqual(tweak.params,{...current,pace:'calm'})
  assert(tweak.notes.length)
  assert.equal(differences(current,tweak.params).length,1)
  const missing=propose('想要多人联机','route',current,new Map(),compile)
  assert(missing.notes.length)
  assert.deepEqual(missing.params,current)
})
test('存档保留原话、版本索引和多时刻，损坏或绕过锁定的数据不生效',()=>{
  const draft={...project(),text:'  选航线  ',picks:add(add([],'F1','neon','must'),'F1','brisk')}
  const result=plan(draft)
  draft.engine=result.engine
  draft.editions=[result.params,{...result.params,target:7}]
  draft.current=1
  assert.deepEqual(restore(JSON.parse(JSON.stringify(draft)),games),draft)
  assert.equal(restore({...draft,current:-1},games),null)
  assert.equal(restore({...draft,editions:[result.params,{...result.params,palette:'mint'}]},games),null)
  assert.equal(restore({...draft,picks:[{gameId:'missing'}]},games),null)
  assert.equal(restore({...draft,cover:'../../private'},games),null)
  assert.equal(restore({...draft,editions:[result.params,{...result.params,target:6}]},games),null)
})
