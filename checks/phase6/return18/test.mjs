import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {file} from '../../../library/semantics/source.mjs'
import {records} from '../../../library/live-catalog.mjs'
import {stamp} from '../../../library/actions/binding.mjs'
import {spans} from '../../../library/decision-links18/spans.mjs'
import {linkedActions} from '../../../library/decision-links18/index.mjs'
import {linksIn} from '../../../library/decision-links18/extract.mjs'
import {readRecipe,plan,compact} from '../../../studio/forge/all.mjs'
import {proposeCopy} from '../../../studio/forge/return-draft.mjs'
import {makePortable,reopenPortable} from '../../../studio/highlights/portable/index.mjs'
import {returnConfig,decodeReturn,limitBytes} from '../../../studio/highlights/portable/return.mjs'
import {personalPaint,paintKey} from '../../../fusion/weave/custom-colors.mjs'

const rows=(ed,f='as-chosen')=>read(new URL('../../../docs/pm/evidence/round'+ed+'/'+f+'.jsonl',import.meta.url),'utf8').trim().split(/\r?\n/).map(s=>JSON.parse(s))
const old=rows(17),now=rows(18),sample=old[0]
const sha=x=>createHash('sha256').update(x).digest('hex')
const onDisk=x=>JSON.parse(JSON.stringify(x))
const base={engine:'traverse',seed:171,pattern:'sweep',difficulty:'normal',world:'alpine',feel:'flow',target:5}
test('8 bound excerpts match archived Chinese text, offsets and digest; mismatched identities receive no evidence',()=>{
  const hits=records.filter(r=>linkedActions(r).length)
  assert.equal(hits.length,8)
  assert.equal(hits.length,spans.size)
  for(const r of hits){
    const [appid,digest,rules]=spans.get(stamp(r))
    const raw=JSON.parse(read(file(appid,'schinese'),'utf8'))
    assert.equal(raw.id,r.steamId)
    assert.equal(raw.lang,'schinese')
    assert.equal(sha([raw.name,raw.summary,raw.description].join('\n')),digest)
    const text=raw.summary+'\n'+raw.description
    assert.deepEqual(linksIn(text),rules)
    for(const {at,size,words}of rules){
      const excerpt=text.slice(at,at+size)
      assert.ok(words.length>=3&&words.every(w=>excerpt.includes(w)))
    }
    for(const edited of [{...r,title:'其他标题'},{...r,steamId:appid+1},{...r,id:'replaced'}])assert.deepEqual(linkedActions(edited),[])
  }
})
test('passive, unrelated, unimplemented or denied actions cannot be borrowed',()=>{
  const action='使用伙伴的独特能力探索未知大陆'
  assert.ok(linksIn('你可以'+action+'。').some(x=>x.type==='companion'))
  for(const prefix of ['对手会','村民可以','助手将','旁白','你不能','此版本不支持','预告：','由系统代替玩家','你在过场中观看角色','未来版本可','尚未实装：']){
    assert.deepEqual(linksIn(prefix+action+'。'),[],prefix)
  }
  for(const s of ['球员的位置可以阻挡对手前进。','没有采用棋盘规则，放置球员的位置以阻挡对手前进。','可以使用伙伴的能力。另一个村庄可以探索。','待更新的棋盘游戏。预告：摆放球员位置，阻挡对手前进。'])assert.deepEqual(linksIn(s),[])
})
test('only the five declared first actions move; the two remaining references stay in order',()=>{
  const change=[]
  for(const [i,row]of now.entries()){
    assert.deepEqual(row.ids,old[i].ids)
    if(JSON.stringify(row.config)===JSON.stringify(old[i].config))continue
    assert.equal(row.roles[0].proof,'pass')
    assert.match(row.roles[0].rule,/^zh\.link\./)
    assert.deepEqual(row.roles.slice(1).map(r=>r.key),old[i].roles.slice(1).map(r=>r.key))
    change.push([row.n,row.roles[0].key])
  }
  assert.deepEqual(change,[[25,'story.switch'],[36,'settle.switch'],[47,'deduce.switch'],[84,'tactics.switch'],[93,'quest.switch']])
})
test('610 completed rows across two editions and four consent groups reproduce as files and as personal drafts',()=>{
  let count=0
  for(const ed of [17,18])for(const f of ['as-chosen','lock-a','all-roles','official'])for(const row of rows(ed,f)){
    if(!row.config)continue
    // JSON normalizes negative zero in the original palette calculation.
    assert.deepEqual(onDisk(readRecipe(row.recipe).config),row.config)
    const draft=proposeCopy(row.config,row.ids)
    assert.equal(draft.reuse,true)
    const local=readRecipe(draft.recipe)
    assert.deepEqual(local.ids,row.ids)
    assert.deepEqual(local.config,row.config)
    assert.ok(local.selections.every(s=>s.mode==='custom'&&s.confidence==='manual'))
    assert.ok(draft.recipe.options.picks.every(p=>p.startsWith('~')))
    count++
  }
  assert.equal(count,610)
})
test('144 seven-field Pocket settings survive JSON input, draft creation and re-export',()=>{
  const swift=read(new URL('../../../ios-lab/Pocket/Source/Recipe.swift',import.meta.url),'utf8')
  const examples=[...swift.matchAll(/case \("([a-z]+)", (\d+), "([a-z]+)", "([a-z]+)"\): return (\d+)/g)]
  assert.deepEqual(examples.map(m=>+m[5]).sort((a,b)=>a-b),[41,89,90,91])
  let count=0
  for(const [,engine,seed,pattern,difficulty] of examples)for(const world of ['ink','neon','dusk','alpine'])for(const feel of ['flow','snap','weight'])for(const target of [3,5,7]){
    const c={engine,seed:+seed,pattern,difficulty,world,feel,target}
    const result=decodeReturn(JSON.stringify(c))
    assert.deepEqual(result.config,c)
    const draft=proposeCopy(result.config)
    assert.equal(draft.reuse,false)
    const p=readRecipe(draft.recipe)
    assert.deepEqual(p.config,c)
    assert.deepEqual(readRecipe(compact(p)).config,c)
    count++
  }
  assert.equal(count,144)
})
test('personal colour is lossless and range checked, including signed shift',()=>{
  for(const delta of [-100,-1,0,1,100]){
    const grade=['#aFb501','#cc2211','#eeee00',100,0,1,delta]
    const q=personalPaint(paintKey({...base,look:'spectrum',grade}))
    assert.equal(q.mode,'custom')
    assert.deepEqual(q.grade,grade)
    assert.equal(personalPaint(q.key.slice(0,-2)+'ff'),null)
  }
})
test('reject unrecognized fields, forged choices, invalid comparisons and duplicate blocks',()=>{
  for(const patch of [{engine:'../other'},{engine:'constructor'},{pattern:'toString'},{world:'__proto__'},{seed:0},{seed:1.2},{target:4},{difficulty:'extreme'},{feel:['snap']},{look:'spectrum'},{look:'cosmos',grade:['#000000','#ffffff','#ffffff',1,1,1,101]},{composition:'station'},{script:'confirm'},{challenge:'external'}])assert.throws(()=>returnConfig({...base,...patch}))
  for(const bad of ['<html></html>','null','x'.repeat(limitBytes+1),JSON.stringify(base)+' '.repeat(5000)])assert.throws(()=>decodeReturn(bad))
  const block='<script type="application/json" id="zc-config">'+JSON.stringify(base)+'</script>'
  const doc='<!doctype html>'+block
  assert.throws(()=>decodeReturn(doc+block))
  const stale=doc+'<script type="application/json" id="zc-baton">{"count":123}</script><script type="application/json" id="zc-compare">2</script>'
  assert.equal(decodeReturn(stale).discarded,true)
  assert.equal(decodeReturn(stale).targetFrom,null)
})
test('rebuild only trusted markup, preserve original settings and no injected content',async()=>{
  const {html}=await makePortable(sample.recipe)
  const fake=html.replace('</head>','<script>window.zcUntrusted=1</script><img src="https://untrusted.invalid/a"></head>')
  const clean=await reopenPortable(fake)
  assert.deepEqual(clean.config,sample.config)
  assert.equal(clean.html.includes('zcUntrusted'),false)
  assert.equal(clean.html.includes('untrusted.invalid'),false)
  assert.deepEqual(decodeReturn(clean.html).config,sample.config)
  assert.equal(sha(clean.html),sha(html))
  assert.equal(sha((await reopenPortable(clean.html)).html),sha(html))
  const original=plan(sample.ids,sample.recipe.options)
  assert.deepEqual(onDisk(original.config),sample.config)
})

test('a resumed position is strictly page-local, bounded, and cannot be pinned by the next recipient',async()=>{
  const {batonKit}=await import('../../../studio/highlights/portable/baton.mjs')
  const {factory}=await import('../../phase5c/playback.mjs')
  const kit=batonKit()
  const {config,point}=decodeReturn(read(new URL('../recipient-review18/decide/zaochang-remix-roster-8bacbeae.html',import.meta.url),'utf8'))
  const create=await factory(config)
  const incoming=kit.open(create,config,point)
  assert.equal(incoming.s.score,1)
  const tracker=kit.track(incoming.scene,{inherited:true,temporary:incoming.point.runs})
  assert.deepEqual(tracker.localResume(create,config).point,point)
  for(const key of ['left','action'])for(let j=0;j<12;j++)tracker.scene.step(1/60,j===0?{[key]:true}:{})
  const now=tracker.localResume(create,config)
  assert.equal(now.score,2)
  assert.deepEqual(kit.open(create,config,now.point).s,tracker.scene.snapshot())
  assert.equal(tracker.pin(create,config),null)
  assert.equal(tracker.localResume(create,{...config,target:3}),null)
  const classic=kit.track(kit.open(create,config,point).scene,{inherited:true})
  assert.equal(classic.localResume(create,config),null)
  for(let i=0;i<3601;i++)tracker.scene.step(1/60,{})
  assert.equal(tracker.localResume(create,config),null)
  tracker.scene.reset()
  assert.equal(tracker.localResume(create,config),null)
  assert.equal(tracker.pin(create,config),null)
})
