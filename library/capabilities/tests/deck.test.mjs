import test from 'node:test'
import assert from 'node:assert/strict'
import {games,deckSources,deckMoments,example,changes,inspectDeck} from '../deck.mjs'
import {referenceIndex,matchesDeck} from '../browse.mjs'
import {chooseGame} from '../../../production/choice.mjs'
import {compile} from '../../../production/deck/compiler.mjs'
import {options} from '../../../production/deck/rules.mjs'
import {createVersion,verifyVersion,editVersion,restoreVersion,exportStandalone} from '../../../production/deck/delivery.mjs'
import {loadAtlas} from '../../../production/pipeline/atlas.mjs'
import {verifyEdition} from '../../../production/pipeline/edition.mjs'

test('全目录按真实动作逐个对照，只从设计标签中剔除已核实的组牌来源',()=>{
  const all=new Set()
  for(const game of games)for(const m of game.moments){
    const pick={gameId:game.id,momentId:m.id,priority:'must'}
    const result=compile({text:'',picks:[pick]},[game])
    if(result.playable&&result.sources[0]?.field==='deck')all.add(game.id+'/'+m.id)
  }
  assert.deepEqual(deckMoments,all)
  assert.equal(deckSources.length,all.size)
  assert.equal(new Set(deckSources.map(s=>s.momentId)).size,all.size)
  assert.ok(all.has('D5/D5-unsupported')&&all.has('D5/D5-play-jt3h3n')&&all.has('BAL/BAL-play-jt3h3n'))
  assert.ok(!all.has('D5/D5-play-av4vbb'))
  assert.ok(all.has('east-yugioh-master-duel/east-yugioh-master-duel-play-ihzajy'))
  assert.ok(all.has('lore-space-wolf/lore-space-wolf-play-1kz6a4f'))
  const ideas=referenceIndex(games,deckMoments)
  assert.ok(ideas.some(i=>i.label==='卡组构筑与卡牌对战'))
  for(const source of deckSources){
    for(const search of [source.title,source.label,source.gameId,source.momentId])
      assert.ok(matchesDeck(search,'',deckSources,ideas),search)
  }
  for(const label of ['卡牌对局','组建牌组','卡牌收集','角色构筑'])
    assert.equal(matchesDeck(label,'',deckSources,ideas),false,label)
  assert.ok(!ideas.some(i=>i.label==='边走边改一副牌'||i.label==='牌组构建'))
  for(const search of ['Ｄ５','杀戮尖塔','边走边改一副牌','小丑牌','构筑牌组','BAL-play-jt3h3n'])
    assert.ok(matchesDeck(search,'组牌送货',deckSources),search)
  for(const search of ['卡组构筑与卡牌对战','牌组构建式类 Rogue','手绘卡牌','卡牌游戏','卡牌战斗'])
    assert.equal(matchesDeck(search,'',deckSources),false,search)
  assert.throws(()=>inspectDeck({gameId:'D5',momentId:'D5-play-av4vbb'}))
})

test('逐条核对必须、想要、单项默认值，以及三款参考生成的真实首版与试改',()=>{
  for(const source of deckSources){
    const {gameId,momentId}=source
    for(const priority of ['must','prefer']){
      const pick={gameId,momentId,priority}
      const {kind,plan}=chooseGame({text:'',picks:[pick]})
      assert.equal(kind,'deck')
      assert.equal(plan.summary,source.solo)
      assert.deepEqual(plan.params,{palette:'dusk',pace:'calm',forgiving:true,target:5})
      assert.deepEqual(plan.sources,[{...pick,label:source.label,field:'deck',value:true}])
    }
    const {input,first,second}=inspectDeck(source)
    const v1=verifyVersion(createVersion(input))
    const v2=verifyVersion(editVersion(v1,changes))
    assert.deepEqual(v1.params,first.params)
    assert.deepEqual(v2.params,second.params)
    assert.equal(v1.summary,first.summary)
    assert.equal(v2.summary,second.summary)
    assert.deepEqual(v2.sources,first.sources)
  }
})

test('三参考设计单经正式版本链、离线交付和 edition 核验，拒绝越界改版与伪造',async()=>{
  const atlas=await loadAtlas()
  const {input}=inspectDeck()
  assert.deepEqual(input,example)
  assert.deepEqual(options,{target:[5,3,7],palette:['dusk','mint','ink','neon'],pace:['calm','brisk'],forgiving:[true,false]})
  const v1=createVersion(input),v2=editVersion(v1,changes),v3=restoreVersion(v2)
  assert.deepEqual(v1.params,{palette:'mint',pace:'brisk',forgiving:false,target:5})
  assert.deepEqual(v2.params,{palette:'ink',pace:'calm',forgiving:false,target:7})
  assert.deepEqual(v3.params,v1.params)
  for(const patch of [{forgiving:true},{palette:'dusk'},{target:4},{chain:true}])assert.throws(()=>editVersion(v1,patch))
  for(const forbidden of ['组牌，必须卡牌对战','组牌，必须联机','组牌，必须连胜保护'])
    assert.ok(!chooseGame({text:forbidden,picks:[]}).plan?.playable)
  const excluded={...example.picks[0],priority:'exclude'}
  assert.ok(!chooseGame({text:'组牌',picks:[excluded]}).plan?.playable)
  const doc=version=>({format:'zaochang/deck-brief/1',choice:null,original:input,version})
  for(const v of [v1,v2,v3]){
    const result=await verifyEdition(doc(v),atlas)
    const file=exportStandalone(v)
    assert.equal(result.humanEvidence,false)
    assert.deepEqual(result.config.params,v.params)
    assert.equal(result.standalone.sha256,file.sha256)
    assert.equal(result.standalone.bytes,Buffer.byteLength(file.html))
    assert.ok(!file.html.includes(input.text)&&!file.html.includes(input.picks[0].momentId))
  }
  assert.notEqual(exportStandalone(v2).sha256,exportStandalone(v1).sha256)
  assert.equal(exportStandalone(v3).sha256,exportStandalone(v1).sha256)
  await assert.rejects(verifyEdition(doc({...v2,params:v1.params}),atlas))
  await assert.rejects(verifyEdition({...doc(v2),original:{text:input.text,picks:input.picks.slice(1)}},atlas))
})
