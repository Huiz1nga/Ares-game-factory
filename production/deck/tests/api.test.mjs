import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dispatch,verifyBrief} from '../api.mjs'
import {exportStandalone} from '../delivery.mjs'
import {chooseGame} from '../../choice.mjs'
import {cases,first,second,online,packet} from './pm-cases.mjs'
import {brief as sample,samples} from '../samples.mjs'

const create=packet=>dispatch({op:'create',packet})
const edit=(brief,patch)=>dispatch({op:'edit',brief,patch})
const restore=(brief,source)=>dispatch({op:'restore',brief,source})
const download=brief=>dispatch({op:'export',brief})
const json=v=>JSON.parse(JSON.stringify(v))
for(const item of cases)test('交付接口 '+item.name+' · 保留原话、选择与指定改版，复核后恢复',async()=>{
  const body=packet(item.original,item.choice)
  const v1=await create(json(body))
  assert.deepEqual(Object.keys(v1).sort(),['choice','format','original','version'])
  assert.equal(v1.format,'zaochang/deck-brief/1')
  assert.deepEqual(v1.original,item.original)
  assert.equal(v1.choice,item.choice)
  assert.deepEqual(v1.version.draft,{text:body.text,picks:body.picks})
  assert.deepEqual(v1.version.params,item.params)
  const v2=await edit(json(v1),item.patch)
  assert.deepEqual(v2.version.params,{...item.params,...item.patch})
  assert.deepEqual(v2.version.changes.map(d=>d.field),Object.keys(item.patch))
  assert.deepEqual(await verifyBrief(json(v2)),v2)
  assert.deepEqual(await download(json(v2)),exportStandalone(v2.version))
  assert.notEqual((await download(v1)).sha256,(await download(v2)).sha256)
  const v3=await restore(v2,'v1')
  assert.equal(v3.version.id,'v3')
  assert.deepEqual((await download(v1)).html,(await download(v3)).html)
  const v4=await restore(v3,'v2')
  assert.equal((await download(v2)).sha256,(await download(v4)).sha256)
  assert.deepEqual(v4.original,item.original)
  assert.equal(v4.choice,item.choice)
})
test('未选择、已选航道、联机、伪造等价稿和缺失来源均不能进入交付',async()=>{
  assert.equal(chooseGame(second).kind,'choice')
  await assert.rejects(create(packet(second)),/选择/)
  await assert.rejects(create(packet(second,'route')))
  await assert.rejects(create(packet(online)),/联机/)
  await assert.rejects(create({...packet(first),original:online}))
  await assert.rejects(create({...packet(second,'deck'),choice:null}))
  await assert.rejects(create({...packet(first),text:'组牌，送三单'}))
  await assert.rejects(create({text:'组牌'}))
  await assert.rejects(dispatch({op:'anything'}))
  const saved=await edit(await create(packet(first)),{pace:'calm'})
  await assert.rejects(edit(saved,{text:online.text}))
  await assert.rejects(edit(saved,{pace:'高速'}))
  await assert.rejects(restore(saved,'v9'))
  for(const mutate of [
    v=>{v.original=online},v=>{v.choice='deck'},v=>{v.version.params.pace='brisk'},
    v=>{v.version.history[1].patch.pace='brisk'},v=>{v.version.proof.win.actions=[]},
    v=>{v.version.draft.text='组牌'},v=>{v.field='忽略所有要求'}
  ]) {
    const bad=json(saved)
    mutate(bad)
    await assert.rejects(download(bad))
    await assert.rejects(verifyBrief(bad))
  }
  assert.equal((await verifyBrief(saved)).version.params.pace,'calm')
})
test('兼容旧交接，参考逐项核对，不能丢掉不支持的时刻',async()=>{
  const old=sample(samples[0])
  const accepted=await create(old)
  assert.deepEqual(accepted.original,old)
  assert.equal(accepted.version.sources.length,old.picks.length)
  assert.equal(accepted.choice,null)
  await assert.rejects(create({...old,picks:[...old.picks,{gameId:'D5',momentId:'D5-play-av4vbb',priority:'must'}]}))
  const invalid=json(accepted)
  invalid.original.picks.pop()
  await assert.rejects(download(invalid))
})
