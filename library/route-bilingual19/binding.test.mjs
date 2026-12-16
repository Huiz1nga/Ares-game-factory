import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalog,sha,verify} from './catalog.mjs'
import {records} from '../live-catalog.mjs'
import {candidates} from './index.mjs'
import {relations} from './relations.mjs'
import {spans} from './spans.mjs'
import {decide} from './extract.mjs'
import {games} from '../../fusion/weave/components.mjs'

const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
const report=read('coverage.json'),{stats,rows}=catalog(),byStamp=new Map(rows.map(row=>[row.stamp,row]))
test('identity rejects locale mismatch, wrong app, altered text, stale name and a bad bridge',()=>{
  const r={steamId:101,en:'Moon orchard',title:'方月谷',aliases:['月谷']}
  function make(name,lang){
    const summary='🐚',description='原始描述。'
    return {name,id:101,lang,summary,description,digest:sha([name,summary,description].join('\n'))}
  }
  const en=make(r.en,'english'),zh=make('未收录的译名','schinese'),alias=make(r.aliases[0],'schinese')
  assert.equal(verify(r,'english',en).digest,en.digest)
  assert.equal(verify(r,'schinese',zh,en).bridge,en.digest)
  assert.equal(verify(r,'schinese',alias).bridge,null)
  assert.equal(verify(r,'schinese',zh),null)
  assert.equal(verify(r,'schinese',zh,{...en,id:102}),null)
  assert.equal(verify(r,'schinese',zh,{...en,digest:'broken'}),null)
  assert.equal(verify(r,'english',make('Unrelated','english'),alias),null)
  assert.equal(verify(r,'english',alias,en),null)
  for(const doc of [en,alias]){
    for(const key of ['lang','digest','id','name','summary','description']){
      assert.equal(verify(r,doc.lang,{...doc,[key]:doc[key]+'x'},en),null,key)
    }
  }
})
test('complete catalogue and every emitted witness replay from exactly one original field',()=>{
  assert.deepEqual(stats,report.inputs)
  assert.equal(rows.length,report.verifiedProducts)
  assert.equal(stats.total,rows.length+stats.noApp+stats.neither)
  for(const lang of ['schinese','english']){
    const d=stats[lang]
    assert.equal(d.verified+d.missing+d.invalid+d.wrongName+stats.noApp,stats.total)
  }
  let total=0,changed=0
  const kept={english:0,schinese:0}
  for(const [stamp,[appid,pack]] of spans){
    const {r,docs}=byStamp.get(stamp)
    assert.equal(appid,r.steamId)
    assert.deepEqual(pack,decide(docs).selected)
    const fresh=candidates(r)
    assert.equal(fresh.length,pack.length)
    total+=fresh.length
    assert.equal(fresh.length,new Set(fresh.map(x=>x.engine)).size)
    assert.equal(fresh.length,new Set(fresh.map(x=>x.rule)).size)
    for(const [i,v] of fresh.entries()){
      const {locale,digest,at,size,type,words}=pack[i]
      const source=docs.find(d=>d.locale===locale)
      assert.ok(source&&source.digest===digest)
      const snippet=source.text.slice(at,at+size)
      assert.equal(snippet.length,size)
      assert.ok(at>=0&&(at+size<=source.split||at>source.split))
      let pos=0
      for(const word of words){
        const start=snippet.indexOf(word,pos)
        assert.ok(start>=pos&&word.trim())
        pos=start+word.length
      }
      const rule=(locale==='english'?'en':'zh')+'.move19.'+type
      assert.equal(v.rule,rule)
      assert.deepEqual(v.store,{appid,locale,digest,evidence:[{code:rule,at,size}]})
      assert.deepEqual(v.witness,{relation:type,words})
      assert.equal(v.source,'https://store.steampowered.com/app/'+appid+'/?l='+locale)
      assert.ok(Object.hasOwn(games[v.engine].variants,v.pattern))
      assert.equal(v.engine+'.'+v.pattern,relations[type][0])
      assert.ok(v.reason.includes(v.cues[0])&&v.limit&&v.extractor==='localized')
      for(const key of ['world','feel','tempo','look','touch','text','description','summary'])assert.ok(!(key in v))
      kept[locale]++
    }
    const before=candidates(r)
    fresh[0].witness.words[0]='自拟'
    fresh[0].store.evidence[0].at=-20
    assert.deepEqual(candidates(r),before)
    for(const patch of [{id:r.id+'x'},{steamId:appid+1},{title:r.title+'x'},{en:r.en+'x'},{play:['其他动作']},{summary:'中文说明被改动'},{aliases:['其他别名']}]){
      assert.deepEqual(candidates({...r,...patch}),[])
      changed++
    }
  }
  assert.equal(changed,spans.size*7)
  assert.equal(total,report.suggestions)
  assert.equal(total,records.reduce((sum,r)=>sum+candidates(r).length,0))
  assert.equal(report.records,spans.size)
  assert.deepEqual(kept,report.retained)
  assert.ok(total>0)
  for(const input of [{},{steamId:1},{steamId:'23'},undefined,null])assert.deepEqual(candidates(input),[])
})
test('catalogue controls are independently replayable without a matching engine',()=>{
  const controls=Object.values(read('controls.json'))
  assert.equal(controls.length,6)
  for(const {stamp,engine,locale,appid,at,size,digest} of controls){
    const row=byStamp.get(stamp)
    const doc=row.docs.find(x=>x.locale===locale)
    assert.equal(row.r.steamId,appid)
    assert.equal(doc.digest,digest)
    assert.equal(doc.text.slice(at,at+size).length,size)
    assert.ok(!candidates(row.r).some(c=>c.engine===engine))
    assert.ok(!decide(row.docs).selected.some(m=>relations[m.type][0].startsWith(engine+'.')))
  }
})
