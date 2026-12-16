import {readFile} from 'node:fs/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
import {records} from '../../live-catalog.mjs'
import {games} from '../../../fusion/weave/components.mjs'
import {mechanismsFor} from '../index.mjs'
import {build,extract,sha,load,verified} from '../build.mjs'
import {baseline,simulate} from '../baseline.mjs'
import {rules} from '../rules.mjs'
const report=JSON.parse(await readFile(new URL('../coverage.json',import.meta.url)))
const used=records.filter(x=>mechanismsFor(x).length)

test('重算接入前快照和全部来源，在本地重建后字节与统计一致',async()=>{
  const {module,report:actual}=await build()
  assert.equal(actual.eligible,996)
  assert.equal(actual.verified,2932)
  assert.deepEqual(actual,report)
  assert.equal(sha(await readFile(new URL('../proofs.mjs',import.meta.url))),sha(module))
})
test('每项证据坐标、商品哈希、动作主体和候选键都可复算。旧强项及旧同级候选不重复',async()=>{
  let options=0
  for(const r of used){
    const prior=baseline(r)
    assert.notEqual(prior.kind,'pass')
    assert.notEqual(prior.current,'pass')
    const item=await load(r)
    const candidates=mechanismsFor(r)
    const seen=new Set()
    for(const v of candidates){
      const h=v.store?.evidence[0]??v.archive
      const field=v.store?'store':h.field
      const x=rules[h.code]
      assert.ok(x&&games[v.engine].variants[v.pattern])
      assert.equal(v.rule,'mechanism.'+h.code)
      assert.equal(v.confidence,x.confidence)
      assert.ok(v.reason&&v.limit&&v.cues.length)
      assert.ok(!seen.has(v.engine))
      seen.add(v.engine)
      if(v.store){
        assert.ok(verified(r,item))
        assert.equal(v.store.digest,item.digest)
        assert.equal(v.store.appid,r.steamId)
      }
      const s=v.store?item.summary+'\n'+item.description:field==='summary'?r.summary:r.play[h.at]
      const pos=field==='play'?0:h.at
      const k=v.witness.actionAt+(v.store?0:pos)
      assert.ok(pos>=0&&h.size>0&&pos+h.size<=s.length)
      assert.ok(k>=pos&&v.witness.actionSize>0&&k+v.witness.actionSize<=pos+h.size)
      assert.ok(extract(r,item).some(e=>e.field===field&&e.code===h.code&&e.at===h.at&&e.size===h.size&&
        e.actionAt===v.witness.actionAt&&e.actionSize===v.witness.actionSize&&e.agent===v.witness.agent))
      const prev=prior.choices.find(z=>z.key===v.engine+'.'+v.pattern)
      if(prev)assert.ok(prev.confidence!=='strong'&&v.confidence==='strong')
      const after=simulate(r,prior,[v])
      assert.ok(after.some(c=>c.rule===v.rule))
      if(v.confidence==='partial')assert.ok(!after.some(c=>c.proof.decision==='pass'))
      options++
    }
  }
  assert.equal(used.length,report.recordsWithOffer)
  assert.equal(options,report.options)
})
test('假冒商品、错位正文、篡改档案、手改返回结果都不能冒充动作证据',async()=>{
  for(const r of used){
    for(const changed of [{id:'?unknown'},{steamId:(r.steamId||0)+1},{genre:'?'},{title:'?'},{play:['?']},{summary:'?'}]){
      assert.deepEqual(mechanismsFor({...r,...changed}),[])
    }
    const list=mechanismsFor(r),expected=structuredClone(list)
    list[0].cues.push('伪造')
    list[0].witness.actionAt=-1
    assert.deepEqual(mechanismsFor(r),expected)
    if(!list.some(v=>v.store))continue
    const a=await load(r)
    const wrong={...a,name:'unknown app 0000'}
    wrong.digest=sha([wrong.name,wrong.summary,wrong.description].join('\n'))
    for(const b of [{...a,id:0},{...a,lang:'other'},{...a,summary:'?'},{...a,description:'?'},{...a,digest:''},wrong]){
      assert.equal(verified(r,b),false)
      assert.ok(!extract(r,b).some(h=>h.field==='store'))
    }
  }
  for(const x of [null,undefined,'',0,{},[],{id:'constructor'}])assert.deepEqual(mechanismsFor(x),[])
})
test('已返回的全部玩法均有真实按键重放、静置与复位检查记录',async()=>{
  const r=JSON.parse(await readFile(new URL('../runtime.json',import.meta.url)))
  assert.deepEqual(r.data.map(x=>x.key),report.runtimeKeys)
  for(const x of r.data){
    assert.equal(x.status,'won')
    assert.equal(x.idle,0)
    assert.ok(x.inputs.length>0)
  }
})
