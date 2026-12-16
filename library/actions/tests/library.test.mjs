import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import test from 'node:test'
import {records} from '../../live-catalog.mjs'
import {actionsFor} from '../index.mjs'
import {build,sha,load} from '../build.mjs'
import {transfers,rules} from '../routes.mjs'
import {words} from '../english.mjs'
import {phrases} from '../chinese.mjs'
import {assess} from '../../intent-review/index.mjs'
import {exclusion} from '../scope.mjs'
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8')
const expected=JSON.parse(await read('coverage.json'))
const norm=s=>s.replace(/[®™©]/g,'').normalize('NFKD').toLowerCase().replace(/[\s\p{P}\p{S}\u0300-\u036f]/gu,'')
test('从全量档案和原始正文重新提取，核对编译结果和计数',async()=>{
  const {count,module}=await build()
  assert.deepEqual(count,expected)
  assert.equal(sha(module),sha(await read('proofs.mjs')))
  assert.equal(count.total,3341)
  assert.equal(count.products,2994)
  assert.equal(count.verified,2932)
  assert.equal(count.missing,15)
  assert.equal(count.rejected,47)
})
test('每一项都可定位。复核商品三要素、中文字段和精确片段，不允许同引擎重复刷数',async()=>{
  const totals={records:0,options:0,store:0,summary:0,play:0,strong:0}
  for(const r of records){
    const offers=actionsFor(r)
    if(offers.length)totals.records++
    if(offers.some(x=>x.confidence==='strong'))totals.strong++
    assert.equal(offers.length,new Set(offers.map(v=>v.engine)).size)
    const meta=offers.some(x=>x.store)?await load(r):null
    for(const v of offers){
      totals.options++
      assert.ok(['strong','partial'].includes(v.confidence))
      assert.ok(!('tempo' in v)&&!('feel' in v))
      assert.ok(transfers[v.engine+'.'+v.pattern])
      assert.ok(v.label.includes('→')&&v.reason&&v.limit&&v.cues.length)
      const q=v.store?.evidence[0]||v.archive
      assert.equal('actions.'+q.code,v.rule)
      assert.equal(rules[q.code].engine,v.engine)
      assert.equal(rules[q.code].pattern,v.pattern)
      assert.ok(q.at>=0&&Number.isInteger(q.at)&&q.size>0&&Number.isInteger(q.size))
      const {at,size,code}=q
      if(v.store){
        assert.equal(v.origin,'原作介绍')
        assert.equal(meta.lang,'english')
        assert.equal(meta.id,v.store.appid)
        assert.equal(v.store.appid,r.steamId)
        assert.ok([r.title,r.en,...r.aliases||[]].filter(Boolean).map(norm).includes(norm(meta.name)))
        const source=meta.summary+'\n'+meta.description
        assert.equal(sha(meta.name+'\n'+source),v.store.digest)
        assert.equal(v.store.digest,meta.digest)
        assert.ok(at+size<=source.length)
        const pattern=new RegExp(words[code].source,'iy')
        pattern.lastIndex=at
        const found=pattern.exec(source)
        assert.ok(found&&found[0].length===size&&found.index===at,r.id+' '+v.rule)
        totals.store++
      }else{
        assert.equal(v.origin,'百科动作')
        assert.ok(['summary','play'].includes(q.field))
        const text=q.field==='summary'?r.summary.slice(at,at+size):r.play[at]
        assert.equal(text.length,size)
        assert.equal(phrases[code].exec(text)?.[0],text)
        totals[q.field]++
      }
      assert.notEqual(assess(r,0,v,meta).decision,'veto')
    }
  }
  assert.deepEqual(totals,{records:expected.matched,options:expected.options,strong:expected.strong,...expected.bySource})
})
test('复核前后独立计数，已知歧义不可凭单个操作字眼放行',async()=>{
  const review=JSON.parse(await read('review.json'))
  assert.equal(review.pendingReleased,0)
  const cases=[['sort','Pack up your belongings'],['factory','Upgrade machines and hire nurses'],
    ['talent','Unlock new skills to expand your hobby']]
  for(const [code,s] of cases)assert.ok(exclusion([code,'store',0,s.length],{},s))
  assert.ok(exclusion(['detour','play',0,4],{play:['分支选路']},''))
  assert.equal(exclusion(['factory','store',0,14],{},'Upgrade machines to increase production'),null)
  assert.equal(exclusion(['talent','store',0,16],{},'Unlock new skills for your character'),null)
})
test('所有转化都指向可重开的当前运行时，公开输入回放达标',async()=>{
  const report=JSON.parse(await read('runtime.json'))
  assert.equal(report.won,63)
  assert.equal(report.data.length,Object.keys(transfers).length)
  for(const row of report.data){
    assert.equal(row.status,'won')
    assert.equal(row.change,transfers[row.key].change)
    assert.equal(row.scoreSteps.at(-1),3)
    assert.equal(row.scene,sha(await read('../../production/forge/'+row.key.split('.')[0]+'/index.mjs')))
  }
})
