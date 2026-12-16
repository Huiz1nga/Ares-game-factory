import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {records} from '../../live-catalog.mjs'
import {get,verified,sha} from '../../role-match/source.mjs'
import {deduceFor} from '../index.mjs'
import {extractText} from '../extract.mjs'

const totals=JSON.parse(readFileSync(new URL('../build.json',import.meta.url),'utf8'))
const entries=records.map(r=>[r,deduceFor(r)]).filter(([,hits])=>hits.length)
test('Every published claim resolves to its verified store, span, agent, inputs and outcome',()=>{
  assert.equal(records.length,totals.records)
  assert.equal(entries.length,totals.distinctRecords)
  const tally={strong:0,partial:0},routes={sweep:0,pulse:0,switch:0}
  for(const [r,hits] of entries){
    assert.equal(new Set(hits.map(h=>h.pattern)).size,hits.length)
    for(const hit of hits){
      const {store,pattern,witness,confidence}=hit
      assert.equal(hit.engine,'deduce')
      assert.equal(hit.rule,'deduce.'+pattern)
      assert.equal(hit.extractor,'mechanism')
      assert.equal(hit.origin,'原作介绍')
      assert.ok(hit.label&&hit.cues.length===1&&hit.reason&&hit.limit)
      assert.equal(store.appid,r.steamId)
      assert.equal(store.evidence.length,1)
      const p=get(r,store.lang)
      assert.ok(verified(r,p,store.lang))
      assert.equal(sha([p.name,p.summary,p.description].join('\n')),store.digest)
      const text=p.summary+'\n'+p.description
      const {at,size,code}=store.evidence[0]
      assert.equal(code,'deduce-'+pattern)
      const sentence=text.slice(at,at+size)
      assert.equal(sentence.length,size)
      const [match,...rest]=extractText(sentence)
      assert.deepEqual(rest,[])
      assert.equal(match.pattern,pattern)
      assert.equal(match.confidence,confidence)
      assert.equal(match.focus,witness.relation)
      assert.equal(match.agent,witness.agent)
      const offset=w=>({at:at+w.at,size:w.size})
      assert.deepEqual(offset(match.action),{at:witness.actionAt,size:witness.actionSize})
      assert.deepEqual(match.inputs.map(offset),witness.inputs)
      assert.equal(witness.grouped,match.inputs.length===1)
      assert.deepEqual(offset(match.result),witness.result)
      assert.ok(!JSON.stringify(hit).includes(sentence))
      tally[confidence]++
      routes[pattern]++
    }
  }
  assert.deepEqual(tally,totals.confidence)
  assert.deepEqual(routes,totals.routes)
  assert.equal(tally.strong+tally.partial,totals.candidates)
})
test('Fail closed on stale metadata, source drift, id mismatches and language swaps',()=>{
  for(const [r,hits] of entries){
    const {lang}=hits[0].store
    const p=get(r,lang)
    for(const delta of [{id:r.id+'_copy'},{title:r.title+'*'},{steamId:0},{steamId:r.steamId+1},
        {summary:(r.summary||'')+' '},{play:[...r.play,'多条证词']}])assert.deepEqual(deduceFor({...r,...delta}),[])
    assert.equal(verified(r,{...p,summary:p.summary+'!'},lang),false)
    assert.equal(verified(r,{...p,description:p.description+'!'},lang),false)
    assert.equal(verified(r,{...p,id:p.id+1},lang),false)
    assert.equal(verified(r,p,lang==='english'?'schinese':'english'),false)
    const name='not-the-same-product'
    assert.equal(verified(r,{...p,name,digest:sha([name,p.summary,p.description].join('\n'))},lang),false)
  }
  for(const r of [null,undefined,{},'侦探',{id:'no',steamId:1,genre:'推理'}])assert.deepEqual(deduceFor(r),[])
})
test('Mutable callers cannot modify later proofs or cues',()=>{
  for(const [r,hits] of entries){
    const [h]=deduceFor(r)
    h.store.evidence[0].size=0
    h.witness.inputs[0].at=-1
    h.witness.result.size=0
    h.cues[0]=''
    h.confidence='mutated'
    assert.deepEqual(deduceFor({...r}),hits)
  }
})
