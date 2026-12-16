import test from 'node:test'
import assert from 'node:assert/strict'
import {capabilities, listVariants, resolveTags, getCoverage, variants} from '../index.mjs'
import {matchesDeck, fromURL, choices} from '../browse.mjs'
import {compile} from '../../../production/deck/compiler.mjs'
import {replay} from '../../../production/deck/index.mjs'
import {samples, brief} from '../../../production/deck/samples.mjs'

test('组牌单独创作，不写入原有配置、玩法枚举或旧链接',()=>{
  for(const keyword of ['','组牌送货','云港邮路','选路线组牌','牌组构建','回合选路','送信','ＤＥＣＫ','选牌投递']){
    for(const category of ['','组牌送货','玩法'])assert.ok(matchesDeck(keyword,category),keyword)
  }
  for(const category of ['规则','配色','节奏','目标'])assert.equal(matchesDeck('组牌',category),false)
  for(const query of ['护盾','格子','开放世界','卡牌对战','组牌联机','牌型倍率','自定义卡牌']) {
    assert.equal(matchesDeck(query),false,query)
  }
  assert.equal(capabilities.length,15)
  assert.equal(variants.length,216)
  assert.deepEqual(choices.find(([label])=>label==='玩法')[1],['route','garden','grid'])
  for(const tag of ['deck','组牌送货','云港邮路']){
    assert.equal(getCoverage(tag),null)
    assert.deepEqual(listVariants([tag]),[])
    assert.equal(resolveTags([tag,'chain']).plan,null)
    for(const key of ['engine','tag','variant']){
      assert.equal(fromURL('http://127.0.0.1:47361/library/capabilities/?'+key+'='+tag).invalid,true)
    }
  }
})

test('组牌入口的三单示例可回放，明确不支持的需求不会生成该示例',()=>{
  const plan=compile(brief(samples[0]))
  assert.equal(plan.status,'ready')
  assert.equal(plan.engine,'deck')
  assert.equal(plan.params.target,3)
  const run=replay(plan.params,['near','card2','send','pick1','far','card1','send','pick1','far','card1','send'])
  assert.deepEqual([run.state.status,run.state.score,run.state.coins,run.state.fuel,run.state.added.length],
    ['won',3,12,5,2])
  for(const term of ['多人联机','卡牌对战','自定义卡牌']){
    const rejected=compile({text:'组牌，送3单，必须'+term+'。',picks:[]})
    assert.notEqual(rejected.status,'ready',term)
    assert.ok(!rejected.playable,term)
  }
})
