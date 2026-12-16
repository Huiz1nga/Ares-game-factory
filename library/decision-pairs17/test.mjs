import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../live-catalog.mjs'
import {pairsIn} from './extract.mjs'
import {pairedChoices} from './index.mjs'
import {spans} from './spans.mjs'
import {file} from '../semantics/source.mjs'
import {localizedWitness} from '../store-zh/index.mjs'
import {audit} from '../../fusion/weave/evidence.mjs'
import {describeMechanism} from '../decision-contracts/index.mjs'
import {blind} from '../../checks/phase5/common.mjs'
test('Source descriptions, identities, positions and rule identities bind the published cues',()=>{
  let n=0,outside=0
  const used=new Set(blind().rows.flatMap(r=>r.ids))
  for(const r of records){
    const choices=pairedChoices(r)
    if(!choices.length)continue
    n++
    if(!used.has(r.id))outside++
    const src=JSON.parse(readFileSync(file(r.steamId,'schinese')))
    assert.equal(src.id,r.steamId)
    const digest=createHash('sha256').update([src.name,src.summary,src.description].join('\n')).digest('hex')
    assert.equal(src.digest,digest)
    const text=src.summary+'\n'+src.description
    const locations=pairsIn(text)
    assert.equal(choices.length,locations.length)
    for(const x of choices){
      assert(describeMechanism(x)?.choice)
      assert.equal(x.store.digest,digest)
      const {at,size}=x.store.evidence[0]
      const words=localizedWitness(r,0,x)
      assert(words.length>=3&&words.every(w=>text.slice(at,at+size).includes(w)))
      assert.deepEqual(pairedChoices({...r,title:r.title+' 改名'}),[])
      assert.deepEqual(localizedWitness({...r,steamId:r.steamId+1},0,x),[])
      assert.deepEqual(localizedWitness(r,2,x),[])
      for(const edit of [o=>o.store.digest='x',o=>o.store.evidence[0].size++,o=>o.store.evidence[0].at++,o=>o.store.evidence[0].code='x',o=>o.engine='relay',o=>o.rule='zh.pair.missing']){
        const bad=structuredClone(x)
        edit(bad)
        assert.deepEqual(localizedWitness(r,0,bad),[])
        assert.notEqual(audit(r,0,bad).decision,'pass')
      }
      const injected=structuredClone(x);injected.witness.words=['不属于原介绍']
      assert.deepEqual(localizedWitness(r,0,injected),words)
    }
  }
  assert.equal(n,spans.size)
  assert.equal(n,23)
  assert.equal(outside,17)
})
test('Reject negation, merchandising, wrong actor, automatic actions and promises',()=>{
  for(const t of ['原作没有建造桥梁连接岛屿的功能。','敌人负责建造桥梁连接岛屿。',
    '前作里你可以挑选家具并随心装饰自己的家园。','商店本周为游戏定价，正式版发售后销量提升。',
    '全自动安排店铺经营，自动定价和销售。','朋友关系不受玩家的选择影响。','选择吗? ■与伙伴冒险 职业与种族有多种多样的搭配。',
    '无需看准时机闪避、格挡。','今后计划加入招募特殊队员和利用技能组成团队。',
    '其他玩家负责选择伙伴，使用特长组成队伍。','可观看操作演示。没有这个动作。','玩家参观服装商店，搜集贴纸。','可以装饰房间。','家具选择只用于菜单展示。']){
    assert.deepEqual(pairsIn(t),[],t)
  }
  for(const [t,type] of [['玩家可以建造桥梁连接岛屿。','bridge'],['看准时机闪避、格挡。','timed'],
    ['你可以挑选家具并随心装饰专属家园。','arrange'],['根据选择招募强力伙伴，靠特长组成队伍。','party'],
    ['角色关系取决于你的选择。','trust']])assert.equal(pairsIn(t)[0]?.type,type,t)
})
