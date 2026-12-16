import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,byId,plan,readRecipe,compact,changeRoles,drawAll,presets,parseIdea,available,offer,question} from '../../studio/forge/all.mjs'
import * as classic from '../../studio/forge/extended.mjs'
import {responseFor,shortlist} from '../../fusion/weave/evidence.mjs'
import {operations} from '../../fusion/weave/operations.mjs'
import {productionNote} from '../../studio/forge/production-note.mjs'
import {alternatives,paired,comparable} from '../../studio/forge/compare.mjs'
import {explainFeel} from '../../studio/forge/guidance.mjs'
import {samples} from '../../studio/highlights/tasting/launch.mjs'
import {feed} from '../../studio/highlights/model.mjs'
import {fromParams,toPath,changed} from '../../studio/highlights/share/index.mjs'
import {factory} from './playback.mjs'
import {representatives,artDifference} from './offline.mjs'
import {inventory} from './census.mjs'
import {rng} from '../phase5/common.mjs'
const names=s=>parseIdea(s).ids.map(id=>byId.get(id).title)
const pick=(ids,i,key)=>plan(ids,{picks:[0,1,2].map(k=>k===i?key:null)})
test('全库不放回，抽三次，不依赖支持与否',()=>{
  assert.equal(new Set(profiles.map(p=>p.id)).size,3341)
  let calls=0
  const zero=drawAll(()=>{calls++;return 0})
  assert.equal(calls,3)
  assert.deepEqual(zero,[profiles[0].id,profiles.at(-1).id,profiles.at(-2).id])
  const r=rng(7)
  let rejected=0
  for(let i=0;i<512;i++){
    const ids=drawAll(r)
    assert.equal(new Set(ids).size,3)
    const p=plan(ids)
    assert.deepEqual(p.ids,ids)
    assert.ok(p.selections.every(v=>v?.mode!=='custom'))
    if(p.status!=='ready'){rejected++;assert.ok(p.missing.length);assert.equal(p.config,null)}
    else assert.deepEqual(readRecipe(compact(p)).config,p.config)
  }
  assert.ok(rejected>0&&rejected<512)
  assert.throws(()=>drawAll(()=>1))
})
test('320 份编辑档案、原始预设与 115 条实机接力均可复现',()=>{
  const old=profiles.filter(p=>p.editorial)
  assert.equal(old.length,320)
  for(const p of old)for(const [i,key] of ['engine','world','feel'].entries()){
    const actual=classic.byId.get(p.id)[key]
    if(actual){
      assert.equal(p.available[i][0][key],actual)
      assert.equal(p.available[i][0].mode,'dossier')
    }
  }
  for(const ids of Object.values(classic.presets)){
    const p=plan(ids),prev=classic.plan(ids)
    assert.deepEqual(p.config,prev.config)
    assert.deepEqual(compact(p),classic.compact(prev))
  }
  assert.equal(feed.length,115)
  assert.deepEqual(feed.map(x=>x.id).sort((a,b)=>Number(a.slice(5))-Number(b.slice(5))),Array.from({length:feed.length},(_,i)=>'clip-'+String(i+1).padStart(2,'0')))
  for(const type of available)assert.ok(feed.filter(r=>r.config.engine===type).length>=2,type)
  for(const f of feed){
    const {recipe,postId}=fromParams(new URL(toPath(f.recipe,f.id),'https://internal.invalid').searchParams)
    assert.equal(postId,f.id)
    assert.deepEqual(readRecipe(recipe).config,f.config)
  }
  assert.equal(samples.size,18)
  for(const r of samples.values())assert.deepEqual(readRecipe(r).ids,r.ids)
})
test('不补抽、不静默换位、保留手选出处，函数不能从原型链拾取组件',()=>{
  const ids=['H5','A3','SKY']
  const p=plan(ids)
  assert.equal(p.status,'blocked')
  assert.ok(p.alternatives.length)
  assert.equal(p.config,null)
  const q=question(p.rows[0],0)
  assert.ok(q.choices.some(x=>x.value==='tactics.sweep'))
  for(const x of q.choices){
    const a=pick(ids,0,'?'+x.value)
    assert.equal(a.coverage,'custom')
    assert.equal(a.selections[0].mode,'custom')
    assert.deepEqual(a.ids,p.ids)
    assert.deepEqual(readRecipe(compact(a)).config,a.config)
  }
  for(const bad of ['?constructor','@__proto__','?illegal.pulse','@toString','@deck.invalid',222])
    assert.throws(()=>pick(ids,0,bad))
  assert.equal(plan(['H5','H5','SKY']).status,'blocked')
  assert.equal(plan(['A1','A3','SKY'],{seed:NaN}).status,'blocked')
  assert.throws(()=>plan(['A1','A3','SKY'],{challenge:'decision'}))
  assert.throws(()=>plan(presets.deck,{challenge:'not-real'}))
  assert.throws(()=>plan(['A1','A3','unknown']))
  assert.throws(()=>plan(new Array(3)))
})
test('全库逐槽核对。一项没有来源时至少还有可用的作者回答',()=>{
  const gaps=[0,0,0],answers=[0,0,0]
  for(const row of profiles)for(const [i,candidates] of row.available.entries()){
    assert.equal(new Set(candidates.map(v=>v.key)).size,candidates.length)
    assert.ok(candidates.every(x=>['confirm','pass'].includes(x.proof.decision)))
    assert.ok(candidates.every(v=>v.proof.decision!=='pass'||candidates[0].proof.decision==='pass'))
    const prompt=question(row,i)
    if(!candidates.length){
      gaps[i]++
      assert.ok(prompt?.choices.length>=2,row.id+' / '+i)
    }
    for(const c of prompt?.choices||[]){
      const option=offer(row,i,'?'+c.value)
      assert.equal(option?.mode,'custom')
      assert.equal(option.rule,'author-answer')
      answers[i]++
    }
  }
  assert.ok(gaps.every(v=>v>0));assert.ok(answers.every(v=>v>20))
  const inv=inventory()
  assert.deepEqual(inv.all.roles,gaps.map(n=>profiles.length-n))
  assert.ok(inv.all.fixedPercent>inv.old.fixedPercent)
  assert.ok(inv.checked.fixedPercent<=inv.all.fixedPercent)
})
test('玩法词、精确标题、别名和混排按角色定位，排除冲突保留为问题',()=>{
  const expected=['杀戮尖塔','空洞骑士','光遇']
  for(const text of ['画面像《空洞骑士》，手感借光遇，玩法用《杀戮尖塔》','《杀戮尖塔》的玩法空洞骑士的画面光遇的手感',
    '画面像《空洞骑士》玩法参考杀戮尖塔手感借光遇','玩法用杀戮尖塔，画面空洞骑士，操作感光遇'])
    assert.deepEqual(names(text),expected)
  for(const text of ['《不存在的候选…》的画面','玩法要《杀戮尖塔》，玩法还要《光遇》',
    '画面像《空洞骑士》，画风借《光遇》','不要《光遇》，我要《光遇》的玩法','来个滑雪游戏',
    '《极限竞速 地平线 5》《光遇》《杀戮尖塔》《空洞骑士》'])assert.equal(parseIdea(text).matched,false)
  for(const [text,pattern] of [['来个滑行解谜','logic.pulse'],['踢球','sport.sweep'],['想做一个三消','merge.sweep'],['建城市','settle.sweep']]){
    const idea=parseIdea(text),p=plan(idea.ids,{picks:idea.picks})
    assert.equal(p.config.engine+'.'+p.config.pattern,pattern)
    if(p.selections[0].key.startsWith('@'))assert.equal(p.coverage,'custom')
  }
})
test('指令需要具体主语和动作，排除自动、否定、预告及旁观',()=>{
  const play=summary=>operations({summary,play:[]}).play
  assert.ok(play('选择对话，决定相信谁。').some(x=>x.engine==='story'))
  for(const s of ['只能观看电脑自动选择对话。','敌人负责选择对话。','目前不能选择对话。','计划加入选择对话的情节。','过场动画中队友会选择答复。'])assert.equal(play(s).length,0,s)
  const record={genre:'卡牌',play:['构筑牌组'],summary:'选牌改变之后的牌库。'}
  const base={mode:'rule',key:'deck.switch',engine:'deck',pattern:'switch',cues:['组牌'],origin:'测试',extractor:'actions'}
  const all=shortlist(record,0,[{...base,confidence:'partial',rank:140},{...base,confidence:'strong',rank:90}])
  assert.equal(all.length,1)
  assert.equal(all[0].confidence,'strong')
})
test('每个预设的制作单都写清限制和实证来源，建议不修改成品',()=>{
  for(const e of available){
    const p=plan(presets[e]),before=JSON.stringify(p)
    const note=productionNote(p)
    assert.equal(JSON.stringify(p),before)
    assert.match(note,/尚未自动应用/)
    assert.match(note,/改版后再试/)
    assert.equal(note.match(/- 预期 ·/g).length,2)
    assert.match(note,/https:\/\/github\.com\/[^\s>]+\/blob\/[0-9a-f]{40}/i)
    assert.ok(!note.includes('undefined'))
    assert.ok(note.includes('取舍'))
    assert.ok(note.includes('目标'))
  }
})
test('对照只改一槽，手感必须是有效变化，画面变更不改变输入与分数',async()=>{
  for(const e of available){
    const p=plan(presets[e]),make=await factory(p.config)
    assert.equal(comparable(p.config,p.config,2),false)
    for(const i of [1,2]){
      const suggestions=alternatives(p,i)
      assert.ok(suggestions.length)
      const b=suggestions[0].plan
      const changedSlots=b.ids.flatMap((id,k)=>id===p.ids[k]?[]:[k])
      assert.deepEqual(changedSlots,[i])
      const pair=paired(make,p.config,b.config,i)
      while(pair.step()){}
      assert.equal(pair.tick,pair.demo.frames)
      if(i===1){assert.equal(pair.first,null);assert.equal(pair.sides[0].s.score,pair.sides[1].s.score)}
      else assert.ok(pair.first,e)
      assert.equal(alternatives(b,i,p)[0].prior,true)
      assert.equal(alternatives(b,i,p)[0].plan,p)
      const wrong={...b.config,seed:p.config.seed+1}
      assert.equal(comparable(p.config,wrong,i),false)
    }
    assert.equal(comparable({...p.config,tempo:undefined},{...p.config,tempo:'steady'},2),false)
  }
  const base=plan(presets.pulse).config
  assert.equal(comparable({...base,tempo:'quick'},{...base,tempo:'relaxed'},2),false)
  const pixels=Array(96*54*4).fill(20)
  assert.equal(artDifference(pixels,pixels).visible,false)
  assert.equal(artDifference(pixels,pixels.map(v=>v+2)).visible,false)
  assert.equal(artDifference(pixels,pixels.map(v=>v+30)).visible,true)
})
test('所有玩法三种规则的对照说明可读，包括手选变体、跨作品切换与拍点例外',()=>{
  const sample=representatives()
  assert.equal(sample.cases.length,available.length*3)
  assert.deepEqual(new Set(sample.cases.map(x=>x.key.split('.')[0])),new Set(available))
  for(const {key,recipe} of sample.cases){
    const p=readRecipe(recipe),c=p.config
    assert.equal(key,c.engine+'.'+c.pattern)
    const g=explainFeel(c)
    assert.ok(g.label&&g.how&&g.limit&&!g.label.includes('暂无'))
    assert.ok(responseFor(c))
    if(c.engine==='pulse')assert.match(responseFor(c),/保留乐曲拍速/)
    const changedIds=[...p.ids];changedIds[0]='H5'
    assert.ok(!changeRoles(changedIds,p.ids,p.options).picks?.[0])
    if(c.engine==='deck'){
      const q=plan(p.ids,{...p.options,challenge:'decision'})
      assert.deepEqual(changed(compact(p),compact(q)),['进阶'])
      assert.equal(readRecipe(compact(q)).config.challenge,'decision')
      const url=new URL(toPath(compact(q),'clip-01'),'http://local.invalid')
      assert.deepEqual(fromParams(url.searchParams).recipe,compact(q))
    }
  }
})
