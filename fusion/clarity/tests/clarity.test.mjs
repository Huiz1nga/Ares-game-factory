import test from 'node:test'
import assert from 'node:assert/strict'
import {explainQuestion as explain} from '../index.mjs'

const branch=(...pairs)=>({choices:pairs.map(([value,text])=>({value,text}))})
const team=branch(['quest.switch','挑队员'],['tactics.sweep','圈地盘'],['tactics.pulse','守住小路'])
const art=branch(['ink','山水'],['alpine','雪峰'])
const feel=branch(['flow','平稳'],['weight','厚重'])
function selection(extra={}){
  return {mode:'rule',origin:'百科动作',key:'tactics.sweep',engine:'tactics',pattern:'sweep',
    rule:'operation.tactics.sweep',extractor:'operation',confidence:'strong',cues:['团队占点'],
    archive:{code:'tactics.sweep',field:'play',at:0,size:4},
    proof:{decision:'confirm',issue:'group-not-solo'},...extra}
}
function row(v,slot=0,tags=['团队占点']){
  const available=[[],[],[]]
  if(v)available[slot]=[v]
  return {available,tags}
}
const why=(v,options=team,tags)=>explain(row(v,0,tags),0,options,v)

test('确有占点动作时只标出对应按钮，保留单人取舍，明确损失',()=>{
  const v=selection(),r=row(v),before=structuredClone([r,team,v])
  const a=explain(r,0,team,structuredClone(v))
  assert.equal(a.kind,'partial')
  assert.match(a.retains,/圈地盘/)
  assert.doesNotMatch(a.retains,/挑队员|守住小路/)
  assert.match(a.cost,/单人.*不能联机/)
  assert.deepEqual([r,team,v],before)
  assert.deepEqual(explain({...r,id:'other',title:'无关剧情',en:'other'},0,
    {...team,question:'改写后的问句',reason:'随意描述',choices:team.choices.toReversed()},v),a)
})
test('缺失与多人题材不提供正证据，仍能解释单人价值',()=>{
  const gap=explain(row(null,0,['团队分路竞技']),0,team,null)
  assert.equal(gap.kind,'unsupported')
  assert.match(gap.retains,/争地、配队|配队、争地/)
  assert.match(gap.cost,/选点.*不能组队推塔/)
  const social=selection({engine:'story',pattern:'switch',key:'story.switch',origin:'类型',cues:['社交推理'],confidence:'partial'})
  const result=why(social,branch(['story.switch','辨线索'],['story.sweep','决定帮谁']),['社交推理'])
  assert.equal(result.kind,'preference')
  assert.match(result.cost,/发言.*投票.*推断/)
  for(const [i,b] of [[1,art],[2,feel]])assert.equal(explain(row(null),i,b,null).kind,'unsupported')
})
test('只在题目里有同一具体玩法时可借，近邻和旧选择不能代替',()=>{
  const v=selection()
  const other=branch(['tactics.pulse','布灯'],['tactics.switch','移动拦截'])
  const a=why(v,other)
  assert.equal(a.kind,'unsupported')
  assert.match(a.cost,/可跳过/)
  for(const x of [null,{...v,key:'tactics.switch'},{...v,source:'another'},{...v,cues:['不会团队占点']},
    {...v,proof:{decision:'veto'}},{...v,confidence:'manual'}, {...v,key:'@tactics.sweep'}, {...v,key:'?tactics.sweep'}])
    assert.notEqual(explain(row(v),0,team,x).kind,'partial')
})
test('选的候选才参与比对，不能借用同行其他证据',()=>{
  const a=selection(),b=selection({key:'quest.switch',engine:'quest',pattern:'switch',cues:['角色扮演'],confidence:'partial'})
  const r=row(a)
  r.available[0].push(b)
  assert.equal(explain(r,0,team,b).kind,'preference')
  assert.equal(explain(r,0,team,a).kind,'partial')
  assert.equal(explain(r,0,team,null).kind,'preference')
})
test('否定、角色归属、支线、伪造证据和无来源都不提升',()=>{
  for(const c of ['敌方团队占点','不能团队占点','禁止团队占点','支线团队占点','系统自动替你团队占点','只看团队占点','团队占点小游戏','团队占点尚未提供']){
    assert.notEqual(why(selection({cues:[c]}),team,[c]).kind,'partial')
  }
  for(const patch of [{archive:null},{extractor:''},{archive:{code:'tactics.sweep',field:'play',at:1,size:4}},
      {rule:'operation.tactics.pulse'},{confidence:'partial'},{cues:[]},{proof:{decision:'veto'}},
      {proof:{decision:'confirm',issue:'side-activity'}},{proof:{decision:'confirm',issue:'progress-owner'}}])
    assert.notEqual(why(selection(patch)).kind,'partial')
  assert.notEqual(why(selection(),team,['团队争夺']).kind,'partial')
})
test('原作介绍须有同规则的有效位置，不能只凭题材或重叠按钮',()=>{
  const store={appid:1,digest:'a'.repeat(64),evidence:[{code:'compose',at:0,size:45}]}
  const v=selection({origin:'原作介绍',extractor:'mechanism',rule:'mechanism.compose',
    engine:'quest',pattern:'switch',key:'quest.switch',cues:['挑选成员组成出场队伍'],archive:null,
    proof:{decision:'confirm',issue:'indirect'},store})
  assert.equal(why(v).kind,'partial')
  for(const patch of [{appid:-1},{digest:'a'},{evidence:[{code:'other',at:2,size:5}]},{evidence:[]},
    {evidence:[{code:'compose',at:-1,size:10}]},{evidence:[{code:'compose',at:1,size:0}]}])
    assert.notEqual(why({...v,store:{...store,...patch}}).kind,'partial')
  assert.notEqual(why({...v,cues:['角色扮演']}).kind,'partial')
})
test('动作、探索、剧情、经营不能单凭题材推演具体操作',()=>{
  for(const [issue,key,cue,re] of [
    ['action-without-counter','duel.switch','动作',/闪避反击/],
    ['exploration-without-path','traverse.sweep','探索',/徒步找路/],
    ['story-without-choice','story.sweep','剧情',/改结局/],
    ['management-without-production','workshop.switch','经营',/生产或卖货/]
  ]){
    const [engine,pattern]=key.split('.')
    const v=selection({engine,pattern,key,origin:'类型',cues:[cue],proof:{decision:'confirm',issue}})
    const result=why(v,branch([key,'试一试'],['quest.switch','选队友']),[cue])
    assert.equal(result.kind,'preference')
    assert.match(result.cost,re)
  }
})
test('即使同场景同响应也必须说清会失去的处理、取色和节奏',()=>{
  for(const [i,b,v,pattern] of [
    [1,art,{key:'ink.pixel',world:'ink',look:'pixel',grade:['#abcdef']},/像素.*取色/],
    [2,feel,{key:'flow.watch',feel:'flow',tempo:'watch'},/不再指定.*观察/]
  ]){
    const a=explain(row(v,i),i,b,v)
    assert.equal(a.kind,'preference')
    assert.match(a.cost,pattern)
  }
})
test('无题、无效槽位、重复和跨槽按钮、插入文案均不回显',()=>{
  const v=selection()
  for(const b of [null,{},art,branch(['duel.switch','重复'],['duel.switch','重复']),
    branch(['tactics.sweep','官方保证'],['quest.switch','试用']),branch(['tactics.sweep','<img>'],['quest.switch','试用']),
    branch(['__proto__','危险'],['tactics.sweep','选地'])]){
    const a=why(v,b)
    assert.equal(a.kind,'unsupported')
    assert.doesNotMatch(a.retains+a.cost,/官方|img|危险/)
  }
  for(const i of [3,-1,'0',null])assert.equal(explain(row(v),i,team,v).kind,'unsupported')
})
test('缺少具体功能时不暗示回答能解锁，避免误套近邻类别',()=>{
  const v=selection({engine:'collect',key:'collect.sweep',confidence:'partial',proof:{decision:'confirm',issue:'building-without-arrangement'},cues:['角色穿搭']})
  const b=branch(['collect.sweep','配摆件'],['collect.switch','交换收纳'])
  const a=why(v,b,['设计服装'])
  assert.equal(a.kind,'unsupported')
  assert.match(a.retains,/不能给角色换装/)
  assert.doesNotMatch(a.cost,/建造/)
  assert.equal(explain(row(null,0,['自由绘图']),0,b,null).kind,'unsupported')
  assert.doesNotMatch(explain(row(null,0,['不支持自由绘图']),0,b,null).retains,/绘画/)
})
