import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createVersion,editVersion,restoreVersion,verifyVersion,exportStandalone} from '../delivery.mjs'
import {replay} from '../replay.mjs'
import {examples,refusals} from './delivery-cases.mjs'

const roundtrip=data=>JSON.parse(JSON.stringify(data))
const hash=(s,type='hex')=>createHash('sha256').update(s).digest(type)
for(const item of examples) {
  test(item.name+' · 真实交接、合法试改、跨 JSON 恢复、重放与单文件导出',()=>{
    const first=createVersion(item.draft)
    assert.equal(first.status,'ready')
    assert.equal(first.sources.length,item.draft.picks.length)
    assert.deepEqual(first.params,item.initial)
    const before=roundtrip(first)
    const edit=editVersion(roundtrip(first),item.patch)
    assert.deepEqual(edit.params,{...first.params,...item.patch})
    assert.deepEqual(first,before)
    assert.deepEqual(edit.changes.map(d=>d.field).sort(),Object.keys(item.patch).sort())
    for(const {field,before,after} of edit.changes) {
      assert.equal(before,first.params[field])
      assert.equal(after,item.patch[field])
    }
    const restore=restoreVersion(roundtrip(edit))
    assert.deepEqual(restore.params,first.params)
    assert.deepEqual(restore.proof,first.proof)
    assert.deepEqual(restore.history.map(r=>[r.id,r.parent,r.op]),[
      ['v1',null,'create'],['v2','v1','edit'],['v3','v2','restore']
    ])
    assert.equal(restore.history[2].source,'v1')
    assert.notEqual(first.digest,restore.digest)
    const prior=restoreVersion(restore,'v2')
    assert.deepEqual(prior.params,edit.params)
    assert.equal(prior.id,'v4')
    assert.throws(()=>restoreVersion(restore,'v8'))
    assert.throws(()=>restoreVersion(restore,'v3'))
    for(const v of [first,edit,restore]) {
      assert.deepEqual(verifyVersion(roundtrip(v)),v)
      assert.equal(replay(v.params,v.proof.win.actions).state.status,'won')
      assert.deepEqual(v.proof.losses.map(r=>replay(v.params,r.actions).state.reason),['燃料不足','金币不足'])
      assert.throws(()=>{v.params.target=4})
      assert.throws(()=>editVersion(v,item.forbidden))
      assert.throws(()=>editVersion(v,{target:9}))
      assert.throws(()=>editVersion(v,{code:'test'}))
      assert.throws(()=>editVersion(v,{target:v.params.target}))
      const file=exportStandalone(roundtrip(v))
      assert.equal(file.bytes,Buffer.byteLength(file.html))
      assert.equal(file.sha256,hash(file.html))
      assert.equal(file.filename,'deck-'+file.sha256.slice(0,16)+'.html')
      assert.ok(!file.html.includes(item.draft.text))
      for(const source of v.sources) {
        assert.ok(!file.html.includes(source.momentId))
        assert.ok(!file.html.includes(source.label))
      }
      assert.doesNotMatch(file.html,/https?:|<img\b|<link\b|<iframe\b|\b(?:import|fetch|sessionStorage|localStorage|XMLHttpRequest|WebSocket)\b|@import|url\s*\(|src\s*=|\/covers\/|\/library\//i)
      const scripts=[...file.html.matchAll(/<script type="module">([\s\S]+?)<\/script>/g)]
      assert.equal(scripts.length,1)
      assert.ok(file.html.includes("script-src 'sha256-"+hash(scripts[0][1],'base64')+"'"))
    }
    assert.equal(exportStandalone(first).html,exportStandalone(restore).html)
    assert.notEqual(exportStandalone(first).sha256,exportStandalone(edit).sha256)
  })
}
test('参考不静默丢弃，排除与硬锁延续，交付内容只取决于可玩参数',()=>{
  const {draft}=examples[1]
  const version=createVersion(draft)
  assert.equal(createVersion({...draft,picks:draft.picks.slice(1)}).status,'needs_input')
  assert.throws(()=>editVersion(version,{palette:'dusk'}))
  const equivalent=createVersion({text:'组牌，薄荷，送五单，紧凑，严格。',picks:[]})
  assert.notEqual(version.digest,equivalent.digest)
  assert.equal(exportStandalone(version).html,exportStandalone(equivalent).html)
})
test('9 组超范围或不完整的原稿全部阻止改版、恢复和导出',()=>{
  for(const [status,draft] of refusals) {
    const result=createVersion(draft)
    assert.equal(result.status,status)
    assert.equal(result.playable,false)
    assert.equal(result.params,null)
    assert.throws(()=>editVersion(result,{target:3}))
    assert.throws(()=>restoreVersion(result))
    assert.throws(()=>exportStandalone(result))
  }
})
test('拒绝直接伪造计划、错配原稿、越权改版与篡改轨迹',()=>{
  const v=editVersion(createVersion(examples[1].draft),examples[1].patch)
  assert.throws(()=>exportStandalone({engine:'deck',status:'ready',playable:true,params:v.params}))
  for(const mutate of [
    x=>{x.draft.text+='必须多人联机。'},
    x=>{x.draft.picks.pop()},
    x=>{x.history[1].patch.forgiving=true},
    x=>{x.history[0].params.palette='ink'},
    x=>{x.locks={}},
    x=>{x.params.palette='</script><script>test()'},
    x=>{x.proof.win.actions.pop()},
    x=>{x.digest='invalid'}
  ]) {
    const copy=roundtrip(v)
    mutate(copy)
    assert.throws(()=>verifyVersion(copy))
    assert.throws(()=>exportStandalone(copy))
  }
})
