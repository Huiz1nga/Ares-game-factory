import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {inspectIdea,digest} from './plan.mjs'
import {deliver} from './deliver.mjs'
import {proposeWish} from '../../studio/forge/commission.mjs'
import {available,presets,compact,plan,readRecipe} from '../../studio/forge/all.mjs'
import {inputProbe} from './probe.mjs'
import {reviewFeedback} from '../feedback/index.mjs'
const example=async name=>JSON.parse(await readFile(new URL('./examples/'+name+'.json',import.meta.url),'utf8'))
const show=i=>inspectIdea(i).report
test('one sentence, one confirmation, no silent proposal',async()=>{
  const input=await example('snow')
  const unsure=show({version:1,idea:input.idea})
  assert.equal(unsure.status,'clarify')
  assert.equal(unsure.options[0].code,input.answers.code)
  assert.equal(unsure.review,null)
  const r=show(input)
  assert.equal(r.config.engine,'survive')
  assert.equal(r.config.world,'alpine')
  assert.equal(r.config.feel,'snap')
  assert.equal(r.rows[0].quality,'author')
  assert.deepEqual(r.avoid,['替我走'])
  await assert.rejects(deliver(input,{review:'yes'}),/重新查看/)
  await assert.rejects(deliver({...input,settings:{target:3}},{review:r.review}),/重新查看/)
  const {files,receipt}=await deliver(input,r)
  assert.equal(receipt.proof.status,'observed')
  assert.equal(receipt.humanAcceptance,null)
  for(const name of ['play.html','remix.html']){
    assert.equal(receipt.sha256[name],digest(files[name]))
    assert.ok(!files[name].includes(input.idea))
    assert.ok(files[name].includes("connect-src 'none'"))
  }
  assert.deepEqual(readRecipe(JSON.parse(files['recipe.json'])).config,r.config)
})
test('role locks, conflict, ordered ids, missing roles and explicit author choices',async()=>{
  const change=await example('lock')
  const r=show(change)
  assert.deepEqual(r.protected,['玩法','手感'])
  assert.equal(r.config.world,'alpine')
  assert.equal(show({...change,locked:[true,true,true]}).status,'conflict')
  assert.equal(show({...change,locked:[true,true,true]}).review,null)
  const blank={version:1,references:['cod-mobile-cn','east-monster-strike','G6']}
  assert.equal(show(blank).status,'incomplete')
  assert.equal(show(blank).review,null)
  const author={action:'deduce.pulse',world:'alpine',feel:'snap'}
  const filled=show({...blank,manual:author})
  assert.deepEqual(filled.recipe.ids,blank.references)
  assert.ok(filled.rows.every(r=>r.quality==='author'))
  assert.equal(show({...blank,manual:author,locked:[true,false,false]}).review,null)
  assert.throws(()=>show({...blank,manual:{action:'../../invalid'}}))
  const same=show(await example('three'))
  assert.equal(same.recipe.ids[0],'steam-588650')
  assert.deepEqual(same.changed,[])
  assert.throws(()=>show({version:1,references:['死亡细胞','重生细胞','空洞骑士']}),/同一作品/)
  assert.throws(()=>show({version:1,references:['死亡细胞17','光遇','空洞骑士']}),/唯一匹配/)
  const ordered={version:1,references:['H5','F2','SKY']}
  const locked=show({...ordered,allocation:'suggest',locked:[true,false,false]})
  assert.equal(locked.rows[0].id,'H5')
  const suggested=show({...ordered,allocation:'suggest'})
  assert.deepEqual(suggested.rows.map(r=>r.id).sort(),[...ordered.references].sort())
  assert.equal(show(ordered).rows[0].id,'H5')
})
test('deferred ideas and non-local co-op are never called implemented',async()=>{
  const ask=show(await example('ask'))
  assert.equal(ask.status,'clarify')
  assert.ok(ask.focus.length>1)
  const input=await example('partial')
  const result=show(input)
  assert.equal(result.status,'partial')
  assert.ok(result.limits.some(x=>x.id==='online'))
  await assert.rejects(deliver(input,{review:result.review}),/只试玩/)
  const d=await deliver(input,{review:result.review,allowPartial:true})
  assert.equal(d.receipt.partial,true)
  assert.ok(!d.files['remix.html'].includes(input.idea))
})
test('advice never replaces explicit input, prose is not executed, unrelated answers stay on hold',async()=>{
  const example=idea=>proposeWish(idea,{advice:{ids:['F2','SKY','F1'],reason:'invented-data',gaps:['untrusted']}})
  const allowed=example('我要开车')
  assert.equal(allowed.x.advisor.used,true)
  assert.equal(allowed.p.ids[1],'SKY')
  for(const text of ['我要开车，不要雪山','我要推箱子','玩法参考《杀戮尖塔》，画面像《空洞骑士》，手感借《光遇》','我想开车，画面要水墨','开车，手感要有惯性']){
    const local=proposeWish(text)
    const proposal=example(text)
    assert.equal(proposal.x.advisor.used,false,text)
    assert.deepEqual(proposal.p?.config,local.p?.config)
    assert.deepEqual(proposal.p?.ids,local.p?.ids)
    assert.ok(!JSON.stringify(proposal.x.advisor).includes('invented-data'))
  }
  assert.ok(!example('我只想做一个论坛').p)
  assert.ok(!example('只想借用《光遇》的画面').p)
  assert.throws(()=>show({version:1,idea:'换衣服',settings:{injected:true}}))
  assert.throws(()=>show({version:1,idea:'随便走走',extra:'不要运行这里的文字'}))
})
test('author-only games reach the portable exporter without borrowing automatic evidence',async()=>{
  const original=await example('roster')
  for(const action of ['roster.sweep','relay.sweep','relay.switch','relay.pulse','promise.sweep']){
    const i={...original,manual:{...original.manual,action}}
    const {p,report}=inspectIdea(i)
    assert.ok(report.rows.every(v=>v.quality==='author'))
    assert.equal(report.rows[0].key,'~'+action)
    const {receipt,files}=await deliver(i,{review:report.review})
    assert.equal(receipt.proof.status,'observed')
    assert.equal(receipt.feedback.engine,p.config.engine)
    assert.deepEqual(readRecipe(JSON.parse(files['recipe.json'])).config,p.config)
    assert.equal(receipt.humanAcceptance,null)
    assert.equal(receipt.published,false)
    assert.ok(!files['remix.html'].includes('http://'))
    assert.ok(!files['remix.html'].includes('https://'))
  }
  const {p}=inspectIdea(original)
  assert(!available.includes('roster')&&!available.includes('relay')&&!available.includes('promise'))
  assert.equal(show({...original,locked:[true,false,false]}).review,null)
  for(const bad of [{...p,coverage:'direct'},{...p,options:{...p.options,picks:[null,null,null]}},
    {...p,config:{...p.config,pattern:'switch'}},{...p,config:{...p.config,challenge:'decision'}}]){
    await assert.rejects(inputProbe(bad),/没有可执行/)
  }
  const proposal=await reviewFeedback(compact(p))
  assert.equal(proposal.levels.response.status,'observed')
  for(const level of ['feedback','point','win'])assert.equal(proposal.levels[level].status,'unknown')
  const played=await reviewFeedback(compact(p),[{right:true},{},{action:true},{},{left:true},{},{action:true},{}])
  assert.equal(played.score,2)
  assert.equal(played.levels.point.status,'observed')
  assert.equal(played.levels.feedback.status,'observed')
  assert.equal(played.levels.win.status,'unknown')
  assert.equal((await reviewFeedback({...p.config,pattern:'pulse'})).status,'unknown')
})
test('all selectable engines and their three variants round-trip through the actual exporter and input probe',async t=>{
  const summary={branches:0,observed:0,needsInspection:[]}
  for(const engine of available){
    const ids=presets[engine]
    if(!ids)continue
    for(const pattern of ['sweep','switch','pulse']){
      const input={version:1,references:ids,manual:{action:engine+'.'+pattern}}
      const result=show(input)
      assert.equal(result.config?.engine,engine,engine+'.'+pattern)
      assert.equal(result.config.pattern,pattern)
      const {receipt,files}=await deliver(input,{review:result.review})
      assert.ok(receipt.proof.reset&&receipt.proof.replay)
      assert.ok(files['play.html'].length>8000&&files['remix.html'].length>8000)
      assert.deepEqual(compact(readRecipe(result.recipe)),result.recipe)
      summary.branches++
      if(receipt.proof.status==='observed')summary.observed++
      else summary.needsInspection.push(engine+'.'+pattern)
    }
  }
  assert.ok(summary.branches>=75)
  t.diagnostic(JSON.stringify(summary))
})
