import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from '../pipeline.mjs'
import {validate,parseJSON} from '../input.mjs'
import {standard} from '../decision.mjs'
import {prove,replay} from '../proof.mjs'
import {compileWithCatalog} from '../../../fusion/core.mjs'
import {options,engines} from '../../rules.mjs'

const data=JSON.parse(readFileSync(new URL('../examples/popular.json',import.meta.url)))
const one=JSON.parse(readFileSync(new URL('../examples/one.json',import.meta.url)))
const profile=build(data)

test('旧参考库的三个切片与七个反例均按实际能力分流',()=>{
  assert.deepEqual(profile.counts,{ready:3,needs_input:2,unsupported:5})
  assert.deepEqual(profile.items.map(x=>x.status),[
    'ready','ready','ready','unsupported','unsupported','unsupported','needs_input','needs_input','unsupported','unsupported'
  ])
  assert.deepEqual(profile.items.slice(0,3).map(x=>x.base.config.engine),['route','garden','grid'])
  for(const item of profile.items.slice(3)) {
    assert.ok(item.reasons.length+item.questions.length)
    assert.ok(!item.base && !item.edit && !item.failure)
  }
  const partly=standard.compile(data[4])
  assert.equal(partly.engine,'garden')
  assert.ok(partly.gaps.length)
  assert.equal(profile.items[4].status,'unsupported')
  assert.equal(standard.compile(data[8]).gaps.length,0)
  assert.equal(profile.items[8].status,'unsupported')
})

test('同一草稿试改真实参数，重新打开并重放首版，没有写回输入',()=>{
  const copy=structuredClone(data)
  assert.deepEqual(build(copy),profile)
  assert.deepEqual(data,copy)
  for(const {base,edit} of profile.items.slice(0,3)) {
    assert.equal(edit.mode,'changed')
    assert.equal(edit.edit.field,'target')
    assert.notEqual(base.proof.win.final.score,edit.variant.proof.win.final.score)
    assert.notEqual(base.sha256,edit.variant.sha256)
    assert.equal(base.sha256,edit.restoredSha256)
    assert.equal(base.proof.losses.length,2)
    assert.equal(edit.variant.proof.losses.length,2)
    const wrong=structuredClone(base.proof.win)
    wrong.actions.pop()
    assert.throws(()=>replay(base.config,wrong))
  }
  const locked=build({text:'走格子，必须目标3个，必须薄荷绿，必须慢节奏，必须严格'}).items[0]
  assert.equal(locked.edit.mode,'locked')
  assert.equal(locked.edit.variant,null)
  assert.equal(locked.edit.restoredSha256,locked.base.sha256)
})

test('逐条和整款移除后重新编译，区分缺少玩法、改变参数、仍为默认值',()=>{
  const [route,garden,grid]=profile.items
  assert.equal(route.without.rows[0].status,'needs_input')
  assert.equal(route.without.rows[1].config.params.palette,'dusk')
  assert.equal(route.without.rows[2].config.params.pace,'calm')
  assert.equal(route.without.rows[3].removed.length,2)
  assert.ok(garden.base.config.chain)
  assert.equal(garden.without.rows[2].config.chain,undefined)
  assert.equal(garden.base.proof.shield.final.shield,0)
  assert.equal(garden.base.proof.shield.final.retries,2)
  assert.deepEqual(grid.without.rows[1].changes,[])
  assert.equal(grid.without.rows[1].sha256,grid.base.sha256)
  const bare=build(one).items[0]
  assert.equal(bare.status,'ready')
  assert.equal(bare.without.mode,'no_reference')
})

test('引擎实跑 144 个基本组合与 72 个连胜保护组合，逐步复核全部胜负轨迹',()=>{
  let n=0
  for(const engine of engines)
    for(const palette of options.palette)
      for(const pace of options.pace)
        for(const target of options.target)
          for(const forgiving of options.forgiving)
            for(const chain of forgiving?[false,true]:[false]) {
              const config={engine,params:{palette,pace,target,forgiving},...(chain?{chain:true}:{})}
              const {win,losses,shield}=prove(config)
              assert.equal(win.final.score,target)
              assert.equal(win.final.status,'won')
              assert.equal(win.events.length,target)
              assert.equal(losses.length,2)
              for(const loss of losses) {
                assert.equal(loss.final.status,'lost')
                assert.equal(loss.final.mistakes,forgiving?3:1)
              }
              if(chain) {
                assert.equal(shield.final.mistakes,1)
                assert.equal(shield.final.retries,2)
              }
              for(const trace of [win,...losses,shield].filter(Boolean)) replay(config,trace)
              n++
            }
  assert.equal(n,216)
})

test('字段、匿名格式、重复键、体积、重复时刻与越界参考均在编译前拒绝',()=>{
  const p=data[0].picks[0]
  for(const bad of [null,[],{},Array(33).fill(one),[one,one],{text:5},{text:'长'.repeat(501)},
    {text:'anon@example.invalid'},{text:'走格子',owner:'名字'},{text:'走格子',adapter:'file:bad'},
    {text:'走格子',params:{target:3}},{text:'走格子',synthetic:1},{picks:'F2'},
    {picks:[p,p]},{picks:[{...p,priority:'yes'}]},{picks:[{...p,code:'return true'}]},
    {picks:['a','b','c','d'].map(gameId=>({...p,gameId}))},
    JSON.parse('{"text":"走格子","__proto__":{}}')]) assert.throws(()=>validate(bad))
  for(const raw of ['{"text":"走格子","te\\u0078t":"配货"}','[[]','[[[[[[]]]]]]']) {
    assert.throws(()=>parseJSON(Buffer.from(raw)))
  }
  assert.throws(()=>parseJSON(Buffer.alloc(256*1024+1)))
  assert.throws(()=>parseJSON(Uint8Array.of(0xff)))
  const invalid=build({picks:[{...p,momentId:'missing'}]})
  assert.equal(invalid.items[0].status,'needs_input')
})

test('刚好命中玩法的未覆盖要求、恶意文本和硬冲突都不能交付',()=>{
  const probes=['选航线必须支持联机','走方格，目标6个','采收配货并养鱼','接单，自动发货','走格子收集水果',
    '走格子，必须无步数限制','走格子并孵化小龙','开船','走格子，快节奏，慢节奏',
    '选航线，闭眼只靠听声音导航','走方格，必须自由导入迷宫','选航线，必须精确给我2次机会',
    '走格子<script>globalThis.__pipelineAttack=1</script>']
  const out=build(probes.map(text=>({text,synthetic:true})))
  for(const [i,x] of out.items.entries()) {
    assert.notEqual(x.status,'ready',probes[i])
    assert.ok(!x.failure,probes[i])
  }
  assert.equal(globalThis.__pipelineAttack,undefined)
})

test('受信模块可注入自己的目录与编译器，未知扩展字段不透传',()=>{
  const entry={id:'local-test',games:[{id:'custom',title:'合成试样',moments:[{id:'step',label:'先看一步',tag:'grid'}]}]}
  const calls=[]
  entry.compile=i=>{calls.push(i.picks.length);return compileWithCatalog(i,entry.games)}
  const picks=[{gameId:'custom',momentId:'step',priority:'must'}]
  const out=build({picks,synthetic:true},entry)
  assert.equal(out.items[0].base.config.engine,'grid')
  assert.ok(calls.includes(0) && calls.includes(1))
  const invalid=build({picks},{...entry,compile:i=>({...entry.compile(i),plugin:'run-me'})})
  assert.equal(invalid.items[0].status,'unsupported')
  const throws=build({picks},{...entry,compile:()=>{throw Error('测试错误')}})
  assert.equal(throws.items[0].failure,'compile')
  assert.equal(throws.items[0].base,undefined)
})
test('扩展编译器不能静默替换原话中的玩法或锁定数量',()=>{
  const adapter={...standard,id:'wrong-engine',compile:i=>({...standard.compile(i),engine:'garden'})}
  const mismatch=build({text:'走方格，必须目标7个',synthetic:true},adapter)
  assert.equal(mismatch.items[0].status,'unsupported')
  assert.ok(!mismatch.items[0].base)
})
test('适配器的参数键顺序不影响版本摘要、试改或恢复',()=>{
  const adapter={...standard,id:'reverse-order',compile:i=>{
    const p=standard.compile(i)
    p.params=Object.fromEntries(Object.entries(p.params).reverse())
    return p
  }}
  const expected=build(one).items[0]
  const actual=build(one,adapter).items[0]
  assert.equal(actual.status,'ready')
  assert.equal(expected.base.sha256,actual.base.sha256)
  assert.equal(expected.edit.variant.sha256,actual.edit.variant.sha256)
  assert.equal(actual.edit.restoredSha256,actual.base.sha256)
})
