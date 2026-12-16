import test from 'node:test'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {inspectReferences,revisionDelta,measureInput,comparisons} from '../index.mjs'
import {matrix,pick,factory} from './plans.mjs'
import {comparable} from '../../compare.mjs'
import {makeDemo} from '../../lens/index.mjs'
import {openingPrompt} from '../../first-prompt/index.mjs'
import {openingPrompt as relay} from '../../../../production/forge/relay/author/index.mjs'

test('25 × 3 and explicit relay × 3, using the published controls and real games',async()=>{
  const rows=[]
  const ps=matrix()
  assert.equal(ps.length,78)
  for(const p of ps){
    const c=p.config,key=c.engine+'.'+c.pattern
    const before=JSON.stringify(p),create=await factory(c)
    const scene=create(c),opening=scene.snapshot()
    const text=inspectReferences(p,{opening})
    assert.equal(text.length,3,key)
    assert.ok(text.every(s=>s.name&&s.proof.kind&&s.title))
    const prompt=(c.engine==='relay'?relay:openingPrompt)(c,opening)
    assert.equal(text[0].start,prompt?.check,key)
    assert.ok(text[0].controls&&text[0].cost&&text[0].alternative&&text[0].observe)
    assert.equal(text[2].seconds,Number((makeDemo(c).frames/60).toFixed(2)))
    assert.doesNotMatch(JSON.stringify(text),/undefined|NaN|暂无对照|请选择玩法|Infinity/)
    if(p.selections[0].mode==='custom')assert.equal(text[0].proof.kind,'manual')
    if(p.selections[0].proof?.decision==='confirm')assert.equal(text[0].proof.kind,'inspiration')
    assert.equal(text[1].proof.kind,'sample')
    const art=comparisons(c,1)
    assert.ok(art.length&&art.every(o=>comparable(c,o.config,1)))
    for(const o of art)assert.ok(o.config.look!=='spectrum'||!!o.config.grade)
    const takes=[]
    for(const {title,config} of comparisons(c,2)){
      assert.ok(comparable(c,config,2))
      const tape=measureInput(create,c,config)
      assert.equal(tape.frames,makeDemo(c).frames)
      assert.doesNotMatch(JSON.stringify(tape),/NaN|undefined|Infinity/)
      if(!tape.first)assert.doesNotMatch(tape.text,/首次不同/)
      takes.push({title,first:tape.first?.tick??null,end:tape.metrics,sameEnd:tape.sameEnd,observation:tape.text})
    }
    if(c.engine==='pulse'){
      assert.ok(!takes.find(x=>x.title==='恢复原速'))
      assert.match(text[2].clock,/拍速固定/)
    }
    assert.deepEqual(scene.snapshot(),opening)
    assert.equal(JSON.stringify(p),before)
    rows.push({key,evidence:text[0].proof.kind,opening:text[0].start,watch:text[0].observe,takes})
  }
  const manual=rows.filter(r=>r.evidence==='manual').length
  const takes=rows.flatMap(r=>r.takes)
  const same=takes.filter(t=>!t.first)
  const summary={games:rows.length,manual,takes:takes.length,noFirstDifference:same.length,
    comparisonsToStandard:takes.filter(r=>r.title==='恢复原速').length,
    sameToStandard:same.filter(r=>r.title==='恢复原速').length}
  console.log(summary)
  if(process.env.SAVE_AG==='1')await writeFile(new URL('../evidence/matrix.json',import.meta.url),JSON.stringify({summary,rows},null,2)+'\n',{flag:'wx'})
})

test('same palette family, dormant settings, manual overrides and blocked plans',()=>{
  assert.equal(inspectReferences({status:'blocked'}),null)
  const p=pick('quest','switch',{art:v=>v.world==='ink'&&v.grade,composition:'waterwheel'})
  assert.match(inspectReferences(p)[1].name,/水车/)
  const q=pick('quest','switch',{art:v=>v.world==='neon'&&v.grade,composition:'station'})
  assert.match(inspectReferences(q)[1].name,/高架站/)
  const v=pick('quest','switch',{art:v=>v.world==='ink'&&v.look===p.config.look&&v.grade&&!v.grade.every((x,i)=>x===p.config.grade[i]),composition:'waterwheel'})
  const diff=inspectReferences(p,{previous:v})[1].delta
  assert.ok(diff.isolated)
  assert.deepEqual(diff.changed,['grade'])
  assert.match(diff.text,/世界不变，只换了取色/)
  assert.deepEqual(revisionDelta({...p.config,look:'spectrum'},{...p.config,look:undefined,grade:undefined},1).changed,['grade'])
  const manual=pick('relay','switch',{art:'~ink.base',touch:'~snap.standard'})
  assert.ok(inspectReferences(manual).every(s=>s.proof.kind==='manual'))
  assert.deepEqual(inspectReferences(manual)[1].colors,[])
  const pulse=pick('pulse','pulse').config
  assert.deepEqual(revisionDelta(pulse,{...pulse,tempo:'quick'},2).changed,[])
  assert.deepEqual(revisionDelta({...p.config,tempo:'steady'},{...p.config,tempo:undefined},2).changed,[])
  assert.equal(measureInput(()=>{throw Error('A mixed change should not run')},q.config,{...p.config,feel:'snap'},2),null)
  assert.equal(revisionDelta(q.config,{...p.config,seed:1},1).isolated,false)
})
