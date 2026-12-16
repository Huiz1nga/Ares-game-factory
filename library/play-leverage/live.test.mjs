import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles} from '../../studio/forge/all.mjs'
import {decisionScope} from '../../studio/forge/intent.mjs'
import {records} from '../live-catalog.mjs'
import {sources} from './sources.mjs'
import {reviewFor} from './index.mjs'
import {compare} from './replay.mjs'

test('仅审阅已选择且当前为局部的分支，关闭不留下更改',()=>{
  const cases=[],before=JSON.stringify(profiles.map(r=>r.available[0]))
  for(const row of profiles)for(const choice of row.available[0]){
    const scope=decisionScope(row,choice)
    assert.equal(reviewFor(row,choice,scope),null)
    const note=reviewFor(row,choice,scope,true)
    if(!note)continue
    cases.push(note)
    const r=records.find(r=>r.id===row.id)
    const evidence=sources.find(n=>n.source===note.source)
    assert.equal(r.steamId,evidence.appid)
    assert.equal(r.url,note.source)
    assert.equal(r.en,evidence.en)
    assert.equal(note.key,choice.key)
    assert.equal(scope.kind,'part')
    assert.equal(choice.proof.decision,'pass')
    assert.ok(note.gap&&note.section&&note.original)
    assert.equal(Boolean(note.fork),note.status==='review')
    assert.equal(Boolean(note.question),note.status!=='withhold')
    assert.equal(reviewFor(row,choice,scope,false),null)
    assert.deepEqual(decisionScope(row,choice),scope)
    for(const kind of ['core','analogy','none','custom'])assert.equal(reviewFor(row,choice,{kind},true),null)
    assert.equal(reviewFor({...row,en:row.en+' DLC'},choice,scope,true),null)
    assert.equal(reviewFor({...row,source:row.source+'wrong'},choice,scope,true),null)
    assert.equal(reviewFor(row,{...choice},scope,true),null)
    for(const change of [{mode:'custom'},{pattern:'pulse'},{proof:{decision:'confirm'}},{store:{appid:0}}]){
      const other={...choice,...change}
      assert.equal(reviewFor({...row,available:[[other]]},other,scope,true),null)
    }
  }
  assert.equal(cases.length,12)
  const titles=kind=>cases.filter(x=>x.status===kind).map(x=>sources.find(v=>v.source===x.source).en).sort()
  assert.deepEqual(titles('review'),['Scarlet Hollow','Growing Up','Kingdoms and Castles','Dream Town Island','Slay the Spire','Wildfrost'].sort())
  assert.deepEqual(titles('ask'),['Suzerain','Foundation','Vault of the Void'].sort())
  assert.deepEqual(titles('withhold'),['The Stanley Parable: Ultra Deluxe','Transport Fever 2','Luck be a Landlord'].sort())
  assert.equal(JSON.stringify(profiles.map(r=>r.available[0])),before)
})

const matrix=[]
for(const seed of [1,42,83,165,9999])for(const difficulty of ['easy','normal','hard'])
  for(const feel of ['snap','flow','weight'])matrix.push({seed,difficulty,feel})

test('剧情：开场照亮不同物件，比较已提交的信任和结局',t=>{
  let diverged=0,bothWin=0
  for(const cfg of matrix){
    const [a,b]=compare('story.sweep',cfg)
    assert.notEqual(a.opening.who,b.opening.who)
    assert.notDeepEqual(a.opening.hearts,b.opening.hearts)
    const end=Math.min(a.keys.length,b.keys.length)
    assert.deepEqual(a.keys.slice(1,end),b.keys.slice(1,end))
    assert.ok(a.ending&&b.ending)
    if(a.ending!==b.ending)diverged++
    if([a,b].every(x=>['together','map','window'].includes(x.ending)))bothWin++
  }
  assert.ok(diverged&&bothWin)
  t.diagnostic(JSON.stringify({trials:matrix.length,diverged,bothWin}))
})

test('配套：同价同数同帧数，只变距离。等距镜像不会增加人口',()=>{
  for(const cfg of matrix){
    const [a,b,c,park]=compare('settle.sweep',cfg)
    assert.equal(a.keys.length,b.keys.length)
    assert.equal(a.budget,b.budget)
    assert.equal(a.home,park.home)
    assert.equal(park.people,0)
    assert.ok(park.budget>a.budget)
    assert.deepEqual([a.people,b.people,c.people],[1,0,1])
    assert.deepEqual([a.water,b.water,c.water],[true,false,true])
  }
})

test('构筑：同局同次选牌，下一手能量与亮度变化。只改加换未必马上改变收益',t=>{
  let paid=0,followed=0,changed=0
  for(const cfg of matrix){
    const [a,b,c]=compare('deck.switch',cfg)
    assert.deepEqual(a.keys.slice(0,a.draftAt),b.keys.slice(0,b.draftAt))
    assert.equal(a.energyBefore,b.energyBefore)
    assert.deepEqual([a.size,b.size,c.size],[7,7,6])
    assert.equal(a.event,'add')
    assert.equal(c.event,'swap')
    assert.deepEqual([a.energy,a.light],[c.energy,c.light])
    assert.equal(a.light,1)
    assert.equal(b.recycled,b.energyBefore<2)
    assert.equal(b.light,b.recycled?0:6)
    if(!b.recycled)paid++
    if(a.follow){
      assert.equal(a.follow.id,b.follow.id)
      followed++
      for(const p of [a,b])assert.equal(p.follow.light,p.next.find(c=>c.id===p.follow.id).light)
      if(a.follow.light!==b.follow.light)changed++
    }
  }
  assert.ok(paid&&paid<matrix.length&&changed&&changed<followed)
  t.diagnostic(JSON.stringify({trials:matrix.length,paid,recycled:matrix.length-paid,followed,changed}))
})
