import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {records} from '../live-catalog.mjs'
import {catalog,identity,sha,valid} from './catalog.mjs'
import {candidates} from './index.mjs'
import {extract} from './extract.mjs'
import {mappings} from './mapping.mjs'
import {spans} from './spans.mjs'
import {games} from '../../fusion/weave/components.mjs'

const json=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'))
const {rows,stats}=catalog()
const byStamp=new Map(rows.map(row=>[row.stamp,row]))

test('identity needs exact app, language, name match or valid same-app bridge, and original SHA',()=>{
  const record={steamId:123,title:'住在云层',en:'Cloud Orchard',aliases:['云层果园']}
  const sample=(name,lang,id=123)=>{
    const summary='篱笆旁。',description='你决定何时收获。'
    return {name,lang,id,summary,description,digest:sha([name,summary,description].join('\n'))}
  }
  const zh=sample('云上的苹果','schinese'),en=sample(record.en,'english')
  assert.equal(identity(record,zh,en),'english')
  assert.equal(identity(record,sample(record.aliases[0],'schinese')),'schinese')
  assert.equal(identity(record,zh,null),null)
  assert.equal(identity(record,zh,{...en,id:124}),null)
  assert.equal(identity(record,zh,{...en,name:'Altered'}),null)
  assert.equal(identity(record,zh,sample('Another Shop','english')),null)
  assert.equal(identity(record,{...zh,id:124},en),null)
  for(const k of ['name','summary','description','digest','lang']){
    const changed={...zh,[k]:zh[k]+'!'}
    assert.equal(valid(changed,123,'schinese'),false)
    assert.equal(identity(record,changed,en),null)
  }
})

test('full-catalogue replay and exact provenance of every published result',()=>{
  const coverage=json('coverage.json')
  assert.deepEqual(stats,coverage.catalog)
  assert.equal(records.length,stats.records)
  assert.equal(rows.length,coverage.verified)
  assert.equal(rows.length,stats.byChineseName+stats.byEnglishBridge)
  assert.equal(rows.length+stats.noSteam+stats.missing+stats.invalid+stats.unmatched,records.length)
  assert.equal(spans.size,coverage.records)
  const verified=new Set(rows.map(x=>x.r))
  let hits=0,total=0
  for(const r of records)if(!verified.has(r))assert.deepEqual(candidates(r),[])
  for(const {r,text,boundary,stamp,digest,mode,bridge} of rows){
    const result=candidates(r)
    const expected=extract(text)
    assert.equal(result.length,expected.length)
    if(!result.length)continue
    hits++;total+=result.length
    if(mode==='english')assert.ok(coverage.englishBridges.some(x=>x.appid===r.steamId&&x.digest===bridge))
    assert.deepEqual(spans.get(stamp),[r.steamId,digest,expected])
    assert.equal(result.length,new Set(result.map(x=>x.rule)).size)
    for(const [i,x] of result.entries()){
      const {type,at,size,words}=expected[i]
      assert.equal(x.rule,'zh.reserve.'+type)
      assert.equal(x.engine+'.'+x.pattern,mappings[type][0])
      assert.ok(Object.hasOwn(games[x.engine].variants,x.pattern))
      assert.ok(x.limit&&x.reason.includes(x.cues[0])&&x.extractor==='localized')
      assert.ok(x.origin==='原作中文介绍'&&x.source==='https://store.steampowered.com/app/'+r.steamId+'/?l=schinese')
      assert.ok(!('look' in x||'feel' in x||'world' in x||'tempo' in x))
      assert.deepEqual(x.witness,{relation:type,words})
      assert.deepEqual(x.store,{appid:r.steamId,locale:'schinese',digest,evidence:[{code:x.rule,at,size}]})
      assert.ok(at+size<=boundary||at>boundary)
      const clip=text.slice(at,at+size)
      assert.ok(words.every(word=>clip.includes(word)))
    }
    const before=candidates(r)
    result[0].witness.words[0]='模拟外部修改'
    result[0].store.evidence[0].at=-1
    assert.deepEqual(candidates(r),before)
    for(const changed of [{steamId:-1},{steamId:r.steamId+1},{id:r.id+'x'},{en:r.en+'x'},{title:r.title+'x'},{aliases:['别名已改动']},{genre:'非原类目'},{summary:'仅剩无来源的建议'},{play:['替换了原动作']}])
      assert.deepEqual(candidates({...r,...changed}),[])
  }
  assert.equal(hits,coverage.records)
  assert.equal(total,coverage.suggestions)
  assert.ok(hits>0&&total>=hits)
  for(const x of [null,{},undefined,{steamId:1},{steamId:'1'}])assert.deepEqual(candidates(x),[])
})

test('real exclusion windows remain outside the specified relation',()=>{
  const windows=Object.values(json('exclusions.json'))
  assert.equal(windows.length,4)
  for(const {stamp,appid,digest,at,size,variant} of windows){
    const row=byStamp.get(stamp)
    assert.equal(row.r.steamId,appid)
    assert.equal(row.digest,digest)
    assert.equal(row.text.slice(at,at+size).length,size)
    assert.ok(!candidates(row.r).some(x=>x.engine+'.'+x.pattern===variant))
  }
})
